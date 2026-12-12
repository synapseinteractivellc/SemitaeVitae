// Optional browser smoke test. Set CHROME_PATH for a local Chrome installation.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { join } = require('node:path');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => { errors.push(error.message); console.error(error); });
    page.setDefaultTimeout(4000);
    await page.goto(pathToFileURL(join(__dirname, '..', 'game.html')).href);
    await page.fill('#name', 'Tester');
    await page.press('#name', 'Enter');
    await page.click('[data-tab="Skills"]');
    await page.click('#dev-toggle');
    await page.click('#dev-growth-tools summary');
    await page.click('#dev-acquire');
    await page.fill('#dev-level', '50');
    await page.click('#dev-set-level');
    await page.fill('#dev-effort', '599.75');
    await page.click('#dev-set-effort');
    await page.selectOption('#dev-skill', 'gathering');
    await page.click('#dev-acquire');
    const count = () => page.locator('details[data-skill][open]').count();
    assert.equal(await count(), 0);
    assert.equal(await page.locator('.skill-empty').count(), 8);
    assert.ok((await page.innerText('#skill-diagnostics')).includes('Budget'));
    await page.click('#dev-toggle');
    assert.ok(!await page.isVisible('#skill-diagnostics'));
    for (const id of ['basicSwordsmanship', 'gathering']) await page.click('[data-skill="' + id + '"] summary');
    const content = () => page.innerText('#content');
    assert.match(await content(), /Dedication · 599 \/ 600/);
    assert.equal(await page.evaluate(() => character.skills[0].breakthrough.effort), 599.75);
    assert.doesNotMatch(await content(), /Budget|natural \+2|permanent 20|Footwork level|Familiarity/);
    assert.equal(await page.locator('[data-refine]').count(), 0);
    await page.evaluate(() => {
      REFINEMENTS.basicSwordsmanship.push({ name: 'Secret', exceptional: true, rule: { type: 'skill', skillId: 'gathering' }, weights: { extra: 1 } });
      processGrowth(character, 'swordPractice', 60);
      devSetSkillLevel(character, character.skills[1], 50);
      devSetDedication(character.skills[1], 600);
      renderGrowthUI();
    });
    assert.equal(await count(), 2);
    assert.doesNotMatch(await content(), /Secret/);
    assert.match(await content(), /600 \/ 600/);
    await page.setViewportSize({ width: 375, height: 800 });
    assert.ok(await page.evaluate(() => [...document.querySelectorAll('.skill-acquired')].every(card =>
      card.scrollWidth <= card.clientWidth && card.getBoundingClientRect().right <= innerWidth)));
    await page.click('[data-choice="Quick Collection"]');
    assert.match(await content(), /3.7% action speed/);
    assert.equal(await count(), 2);
    await page.click('[data-skill="gathering"] summary');
    assert.equal(await count(), 1);
    await page.click('[data-choice="Balanced"]');
    await page.evaluate(() => {
      const skill = character.skills[0];
      devSetSkillLevel(character, skill, 99);
      skill.experience = skillXPRequired(99) - .01;
      processGrowth(character, 'swordPractice', 60);
      renderGrowthUI();
      saveCharacter(true);
    });
    assert.match(await content(), /Mastered/);
    await page.reload();
    await page.click('[data-tab="Journal"]');
    assert.equal((await content()).match(/Basic Swordsmanship Mastered/g)?.length, 1);
    await page.click('[data-tab="Skills"]');
    assert.equal(await count(), 0);
    await page.click('[data-skill="gathering"] summary');
    assert.match(await content(), /Quick Collection/);
    assert.deepEqual(errors, []);
    console.log('Browser checks passed');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
