import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { bundle } from '../tools/compiler.mjs';
import { gameSources, planReview } from '../tools/authoring.mjs';
import { inspectContent } from '../tools/diagnostics.mjs';
import { openSample } from './browser-sample.mjs';
import { exampleReview } from './authoring-sample.mjs';

async function verify(page) {
  await page.fill('#name', 'Tester');
  await page.press('#name', 'Enter');
  await page.click('[data-speed="0"]');
  await page.click('[data-region="town"]');
  await page.click('[data-location="exampleCourt"]');
  assert.equal(await page.innerText('#content h1'), 'Practice Court');
  assert.deepEqual(await page.locator('[data-action-cost]').allTextContents(), ['1.00 SP', '4.00 SP']);
  assert.deepEqual(await page.locator('[data-action-duration]').allTextContents(), ['6s', '12s']);
  await page.click('[data-offering="exampleShortDrill"]');
  // Drive the real simulation on a paused clock for reproducible cycle boundaries.
  assert.equal(await page.evaluate(() => {
    advanceSimulation(character, 60);
    return character.discoveryProgress.exampleCadence;
  }), 3);
  await page.evaluate(() => {
    advanceSimulation(character, 60);
    renderSkillNotification();
  });
  assert.equal(await page.innerText('#discovered-skill-name'), 'Practice Cadence');
  await page.click('#accept-skill');
  assert.equal(await page.evaluate(() => {
    advanceSimulation(character, 60);
    return character.skills[0].experience;
  }), 7);
  await page.click('#stop-action');
  await page.click('[data-tab="Skills"]');
  const card = page.locator('[data-skill="exampleCadence"]');
  await card.locator('summary').click();
  await page.evaluate(() => {
    devSetSkillLevel(character, character.skills[0], 50);
    renderGrowthUI();
  });
  assert.match(await card.innerText(), /Steady Steps/);
  assert.doesNotMatch(await card.textContent(), /Light Steps|Lighter steps/);
  await page.evaluate(() => {
    // Isolated discovery fact. No new discovery source is added to the game.
    character.discoveredRefinements.exampleCadence = ['lightSteps'];
    renderGrowthUI();
  });
  assert.match(await card.innerText(), /Lighter steps/);
  assert.doesNotMatch(await card.innerText(), /natural|Agility.*1/);
  const light = card.locator('[data-choice="Light Steps"]');
  assert.equal(await light.count(), 0);
  await page.evaluate(() => {
    devSetNatural(character, 'Agility', 1);
    renderGrowthUI();
  });
  assert.match(await light.innerText(), /1.875% action speed/);
  await light.click();
  await page.reload();
  assert.equal(await page.textContent('#content h1'), 'Practice Court');
  assert.deepEqual(await page.evaluate(() => [
    character.skillHistory.exampleCadence.refinements[0].refinementId,
    character.skills[0].breakthroughHistory[0].paths,
    contextualBenefits(character, 'exampleDrill').speed,
    WORLD.offering('exampleStandardDrill').experience.exampleCadence,
  ]), ['lightSteps', ['Rhythm'], 0.01875, 5]);
  await page.click('[data-tab="Skills"]');
  assert.match(await card.textContent(), /Lv. 50 · Light Steps/);
}

const [mode, ...selection] = process.argv.slice(2);
if (!['preview', 'verify'].includes(mode)) throw Error('Use content:preview or content:demo');
const interactive = mode === 'preview';
const example = !interactive || (selection.length === 1 && selection[0] === 'templates');
const review = example ? exampleReview() : planReview(gameSources(), selection);
const body = bundle(review.records);
if (example) {
  assert.equal(review.additions.length, 3);
  const report = inspectContent(review.files, 'offering', 'exampleShortDrill');
  assert.equal(report.offering.experience.exampleCadence, 7);
  assert.equal(report.offering.discovery.exampleCadence, 3);
  const skill = inspectContent(review.files, 'skill', 'exampleCadence');
  assert.equal(skill.conditions[0].passed, false);
  assert.equal(skill.conditions[0].branches[0].condition.min, 2);
  console.log('Validated and compiled templates. Confirmed local rates and initial unmet activity count.');
}
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, headless: !interactive });
try {
  const page = await browser.newPage({ viewport: interactive ? null : { width: 390, height: 844 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await openSample(page, body);
  if (interactive) {
    console.log('Isolated preview. Close this window to discard its local test character.');
    await page.waitForEvent('close', { timeout: 0 });
  } else {
    page.setDefaultTimeout(5000);
    await verify(page);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    console.log('Passed discovery, acceptance, XP, nested gate, hidden option, hint, selection and reload.');
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
