import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { bundle, compile } from '../tools/compiler.mjs';
import { openSample } from './browser-sample.mjs';
import { sampleWorld } from './world-sample.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
try {
  for (const moved of [false, true]) {
    const files = sampleWorld(place => {
      if (moved) {
        place.data.parent.id = 'trainingYard';
        place.name = 'New <Annex> & Field';
      }
    });
    const body = bundle(compile(files));
    const page = await browser.newPage();
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await openSample(page, body);
    await page.fill('#name', 'Traveler');
    await page.press('#name', 'Enter');
    await page.click('[data-speed="0"]');
    const heading = () => page.textContent('#content h1');
    assert.equal(await heading(), 'Gwendon');
    assert.equal(await page.textContent('[data-tab="Village"]'), 'Gwendon');
    await page.click('[data-region="town"]');
    const annex = '[data-location="exampleAnnex"]';
    assert.equal(await page.locator(annex).count(), moved ? 0 : 1);
    await page.click('[data-tab="Village"]');
    await page.click('[data-region="outskirts"]');
    await page.click('[data-location="trainingYard"]');
    await page.click('[data-location="exerciseYard"]');
    assert.equal(await page.textContent('[data-action-cost="running"]'), '4.00 SP');
    await page.click('#back');
    if (!moved) {
      await page.click('#back');
      await page.click('[data-region="town"]');
    }
    await page.click(annex);
    assert.equal(await heading(), moved ? 'New <Annex> & Field' : 'Practice Annex');
    assert.deepEqual(await page.locator('[data-action-cost]').allTextContents(), ['1.00 SP', '4.00 SP']);
    assert.deepEqual(await page.locator('[data-action-duration]').allTextContents(), ['6s', '12s']);
    await page.click('[data-offering="annexDefault"]');
    await page.click('[data-offering="annexLaps"]');
    assert.equal(await page.isEnabled('[data-offering="annexDefault"]'), true);
    const result = await page.evaluate(() => {
      character.resources.Stamina = 1;
      character.autoRecovery = true;
      character.recoveryThreshold = 2;
      // The current cycle already has its untrained profile.
      acquireSkill(character, 'running');
      advanceSimulation(character, 60);
      const xp = character.skills.find(skill => skill?.id === 'running').experience;
      const recovery = activeAction.id;
      advanceSimulation(character, 60);
      const resumed = activeAction.offeringId;
      const slept = beginSleep(character, 60);
      advanceSleep(character, 60);
      return [xp, character.discoveryProgress.footwork, character.discoveryProgress.running || 0,
        recovery, resumed, slept, activeAction.offeringId, activeAction.profile.duration * (1 + contextualBenefits(character, 'running').speed),
        character.actionStatistics.running.completedCycles, WORLD.offering('running').staminaCost];
    });
    assert.deepEqual(result, [7, 3, 0, 'resting', 'annexLaps', true, 'annexLaps', 60, 1, 4]);
    await page.click('#back');
    assert.equal(await heading(), moved ? 'Training Yard' : 'Gwendon');
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log('World browser checks passed before and after relocation.');
} finally {
  await browser.close();
}
