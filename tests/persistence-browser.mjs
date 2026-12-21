import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { bundle, compile } from '../tools/compiler.mjs';
import { sampleWorld } from './world-sample.mjs';
import { openSample } from './browser-sample.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await openSample(page, bundle(compile(sampleWorld())));
  const [key, oldKey] = await page.evaluate(() => [SAVE_KEY, PREVIOUS_SAVE_KEY]);
  const write = (key, raw) => page.evaluate(([k,v]) => localStorage.setItem(k,v), [key, raw]);
  const read = k => page.evaluate(key => localStorage.getItem(key), k);
  const legacy = '{"schema":1,"name":"Original"}';
  await write(oldKey, legacy);
  await page.reload();
  assert.match(await page.innerText('#save-notice'), /untouched/);
  await page.fill('#name', 'Tester');
  await page.press('#name', 'Enter');
  await page.click('[data-speed="0"]');
  await page.click('[data-region="town"]');
  await page.click('[data-location="exampleAnnex"]');
  await page.click('[data-offering="annexLaps"]');
  assert.equal(await page.evaluate(() => {
    character.resources.Stamina = 1;
    character.recoveryThreshold = 25;
    advanceSimulation(character, 72.25);
    beginSleep(character, 120);
    advanceSleep(character, 23);
    return saveCharacter(true);
  }), true);
  const snapshot = JSON.parse(await read(key));
  assert.equal(snapshot.session.suspended.offeringId, 'annexLaps');
  await page.reload();
  assert.equal(await page.textContent('#content h1'), 'Practice Annex');
  assert.equal(await page.textContent('#action-name'), 'Sleeping');
  assert.equal(await page.evaluate(() => timeSpeed), 0);
  const restored = JSON.parse(await read(key));
  assert.deepEqual(restored.session, snapshot.session);
  assert.equal(restored.state.elapsedWorldTime, snapshot.state.elapsedWorldTime);
  assert.ok(restored.state.timeBank >= snapshot.state.timeBank);
  await page.evaluate(() => {
    advanceSleep(character, 97);
    saveCharacter(true);
  });
  await page.reload();
  assert.equal(await page.textContent('#action-name'), 'Rest');
  await page.evaluate(() => {
    advanceSimulation(character, 420);
    saveCharacter(true);
  });
  await page.reload();
  assert.equal(await page.textContent('#action-location'), 'Practice Annex');
  assert.equal(await page.evaluate(() => activeAction.offeringId), 'annexLaps');
  const good = await read(key);
  assert.equal(await read(oldKey), legacy);
  assert.equal(await page.evaluate(() => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = () => { throw new DOMException('Full', 'QuotaExceededError'); };
    try { return saveCharacter(); } finally { Storage.prototype.setItem = set; }
  }), false);
  assert.equal(await read(key), good);
  assert.match(await page.innerText('#save-status'), /Save failed/);

  // Simulate replacement by another tab. A stale pagehide must not overwrite this value.
  for (const invalid of ['{', '{"schema":999}', '{"schema":2,"state":{}}']) {
    await write(key, invalid);
    await page.reload();
    assert.equal(await read(key), invalid);
    assert.equal(await page.isVisible('#name-form'), false);
    assert.equal(await page.isVisible('#game'), false);
    assert.match(await page.innerText('#save-notice'), invalid.includes('999') ? /incompatible/ : /damaged/);
    page.once('dialog', d => d.dismiss());
    await page.click('#discard-save');
    assert.equal(await read(key), invalid);
  }
  page.once('dialog', d => d.accept());
  await Promise.all([page.waitForEvent('load'), page.click('#discard-save')]);
  assert.equal(await read(key), null);
  assert.equal(await read(oldKey), legacy);
  assert.ok(await page.isVisible('#name-form'));
  await write(key, good);
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => { throw new DOMException('Unavailable', 'SecurityError'); };
  });
  await page.reload();
  assert.match(await page.innerText('#save-notice'), /storage is unavailable/);
  assert.equal(await page.isVisible('#name-form'), false);
  assert.equal(await page.isVisible('#discard-save'), false);
  assert.deepEqual(errors, []);
  console.log('Browser persistence, interrupted recovery, version and storage failure checks passed.');
} finally {
  await browser.close();
}
