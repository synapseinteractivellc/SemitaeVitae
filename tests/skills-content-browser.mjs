import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { bundle, compile } from '../tools/compiler.mjs';
import { sampleSkills } from './skill-sample.mjs';
import { openSample } from './browser-sample.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(4000);
  await openSample(page, bundle(compile(sampleSkills())));
  await page.fill('#name', 'Tester');
  await page.press('#name', 'Enter');
  await page.click('[data-speed="0"]');
  await page.click('[data-region="outskirts"]');
  await page.click('[data-location="trainingYard"]');
  await page.click('[data-location="exerciseYard"]');
  await page.click('[data-offering="running"]');
  await page.evaluate(() => {
    advanceSimulation(character, 120);
    renderSkillNotification();
  });
  assert.equal(await page.textContent('#discovered-skill-name'), 'Test Stride');
  await page.click('#accept-skill');
  await page.click('[data-tab="Skills"]');
  const card = page.locator('[data-skill="exampleStride"]');
  await card.locator('summary').click();
  assert.match(await card.innerText(), /Test Stride/);
  await page.evaluate(() => {
    const s = character.skills[0];
    devSetSkillLevel(character, s, 50);
    devSetDedication(s, 600);
    acquireSkill(character, 'running');
    devSetNatural(character, 'Agility', 1);
    renderGrowthUI();
  });
  assert.match(await card.innerText(), /An experienced runner knows the way/);
  assert.match(await card.innerText(), /Steady Pace/);
  assert.doesNotMatch(await card.textContent(), /Swift Pace|swifter pace/);
  await page.click('#dev-toggle');
  const diagnostics = await page.innerText('#skill-diagnostics');
  assert.match(diagnostics, /exampleStride \/ steady qualified/);
  assert.doesNotMatch(diagnostics, /exampleStride \/ swift|Swift Pace|swifter pace/);
  await page.click('#dev-toggle');
  await page.evaluate(() => {
    devSetNatural(character, 'Agility', 0);
    character.discoveredRefinements.exampleStride = ['swift'];
    renderGrowthUI();
  });
  assert.equal(await card.locator('[data-choice="Swift Pace"]').count(), 0);
  assert.match(await card.innerText(), /swifter pace/);
  await page.evaluate(() => {
    devSetNatural(character, 'Agility', 1);
    renderGrowthUI();
  });
  const swift = card.locator('[data-choice="Swift Pace"]');
  assert.match(await swift.innerText(), /1.875% action speed/);
  await swift.click();
  await page.reload();
  await page.click('[data-tab="Skills"]');
  await card.locator('summary').click();
  assert.match(await card.innerText(), /Lv. 50 · Swift Pace/);
  assert.equal(await page.evaluate(() => character.skillHistory.exampleStride.refinements[0].refinementId), 'swift');
  assert.deepEqual(errors, []);
  console.log('Authored skill browser checks passed through discovery, refinement and reload.');
} finally {
  await browser.close();
}
