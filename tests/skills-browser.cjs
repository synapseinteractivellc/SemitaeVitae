// Optional browser smoke test. Set CHROME_PATH for a local Chrome installation.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { join } = require('node:path');
const gameUrl = pathToFileURL(join(__dirname, '..', 'game.html')).href;

async function checkVillageAndSave(browser) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(4000);
  await page.goto(gameUrl);
  await page.fill('#name', 'Baseline');
  await page.press('#name', 'Enter');
  await page.click('[data-speed="0"]');
  const locations = {
    'Village Square': [],
    'Training Yard': [],
    Woodlands: ['gatherBranches','collectDeadwood','gatherWildBerries','gatherMushrooms','gatherEdibleRoots'],
    'Logging Grounds': ['fellTree'], "Carpenter's Workshop": ['sawLogs','carveToolHandle'],
    Riverbank: ['fishRiver','swimLaps'], 'Woodland Trails': ['gatherMedicinalHerbs','exploreWoodlandTrails','silentMovement','listenSurroundings','localizeSounds'],
    'General Store': [],
    Farmlands: ['harvestWheat','tendFields','millWheat'],
    Tannery: ['skinAnimal','tanHide','craftLeatherGloves'],
    "Tailor's Workshop": ['spinThread','weaveCloth','sewClothShirt'],
    Tavern: ['butcherAnimal','bakeBread'],
    "Jeweler's Workshop": ['polishGemstone','craftCopperRing'],
    'Your Home': ['meditation', 'resting'],
    Library: ['readHistory','mentalRehearsal'],
    "Mage's Workshop": ['senseAmbientMana','senseInternalMana','manipulateMana','maintainManaFlow','infuseStone','manaRecovery','runeInscription'],
    Temple: ['meditation','introspection','contemplateSoul','examineSpiritualPhenomena','practiceRitualForms','prepareRitualSpace'],
    Blacksmith: ['smeltIronOre', 'forgeIronNails'],
    'Iron Mine': ['mineIronOre', 'breakStone', 'carryMaterials','mineCopperOre','searchGemstones'], Herbalist: ['prepareMedicinalHerbs','prepareMinorHealingSalve'], Outskirts: null,
  };
  assert.equal(await page.locator('[data-region]').count(), 5);
  assert.equal(Object.keys(locations).length,21);
  for (const [name, offerings] of Object.entries(locations)) {
    const key = ['Woodlands','Logging Grounds','Woodland Trails'].includes(name) ? 'woods' :
      ['Training Yard','Outskirts','Riverbank'].includes(name) ? 'outskirts' :
      name==='Iron Mine' ? 'mines' : name==='Farmlands' ? 'fields' : 'town';
    await page.click('[data-tab="Village"]');
    await page.click('[data-region="'+key+'"]');
    const tile = name==='Farmlands' ? page.locator('#content') : page.locator('.tiles .tile').filter({ has: page.getByRole('heading', { name, exact: true }) });
    const visit = tile.locator('[data-location]');
    assert.equal(await visit.isDisabled(), offerings === null, name);
    if (!offerings) continue;
    await visit.click();
    assert.equal(await page.innerText('#content h1'), name);
    assert.deepEqual(await page.locator('[data-action]').evaluateAll(nodes =>
      nodes.map(node => node.dataset.action)), offerings);
    await page.click('#back');
  }

  await page.evaluate(() => updateActionStatistics());
  assert.deepEqual(await page.evaluate(() => character.actionStatistics), {});
  // Freeze wall-clock simulation and drive the real action engine to the first offer.
  await page.evaluate(() => {
    startAction(character, 'swordPractice');
    advanceSimulation(character, 600);
    renderSkillNotification();
  });
  await page.reload();
  assert.ok(await page.isVisible('#system-notification'));
  assert.equal(await page.innerText('#discovered-skill-name'), 'Basic Swordsmanship');
  await page.click('#decline-skill');
  await page.click('[data-tab="Skills"]');
  assert.equal(await page.innerText('#declined-bank summary'),'Declined Skill Bank (1)');
  assert.equal(await page.isVisible('[data-rediscovery="basicSwordsmanship"]'),false);
  await page.click('#declined-bank summary');
  await page.uncheck('[data-rediscovery="basicSwordsmanship"]');
  await page.evaluate(() => {
    acquireSkill(character, 'running');
    const skill = character.skills[0];
    devSetSkillLevel(character, skill, 50);
    devSetDedication(skill, 599.75);
    acquireSkill(character, 'breathing');
    processGrowth(character, 'swordPractice', 60);
    allocateGrowthPoint(character, 'Strength');
    saveCharacter(true);
  });
  await page.reload();
  const state = await page.evaluate(() => ({
    paused: timeSpeed === 0 && character.manualPause,
    rediscovery: isRediscoveryEnabled(character, 'basicSwordsmanship'),
    cycles: character.actionStatistics.swordPractice.completedCycles,
    gate: character.skills[0].breakthrough.effort,
    familiarity: character.skills[1].familiarity.swordPractice,
    xp: character.skills[1].experience,
    strength: character.attributes.Strength,
    effort: character.attributeSources.Strength.effort,
    points: character.freePoints,
    session: [activeAction.id, activeAction.offeringId, activeAction.completedCycles, activeAction.elapsed],
  }));
  assert.deepEqual(state, {
    paused: true, rediscovery: false, cycles: 10, gate: 599.75, familiarity: 1,
    xp: 3, strength: 11, effort: 11, points: 1, session: ['swordPractice', 'swordPractice', 10, 0],
  });
  assert.deepEqual(errors, []);
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    await checkVillageAndSave(browser);
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => { errors.push(error.message); console.error(error); });
    page.setDefaultTimeout(4000);
    await page.goto(gameUrl);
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
    await page.selectOption('#dev-skill', 'scavenge');
    await page.click('#dev-acquire');
    const count = () => page.locator('details[data-skill][open]').count();
    assert.equal(await count(), 0);
    assert.equal(await page.locator('.skill-empty').count(), 8);
    assert.ok((await page.innerText('#skill-diagnostics')).includes('Budget'));
    await page.click('#dev-toggle');
    assert.ok(!await page.isVisible('#skill-diagnostics'));
    for (const id of ['basicSwordsmanship', 'scavenge']) await page.click('[data-skill="' + id + '"] summary');
    const content = () => page.innerText('#content');
    assert.match(await content(), /Dedication · 599 \/ 600/);
    assert.equal(await page.evaluate(() => character.skills[0].breakthrough.effort), 599.75);
    assert.doesNotMatch(await content(), /Budget|natural \+2|permanent 20|Footwork level|Familiarity/);
    assert.equal(await page.locator('[data-refine]').count(), 0);
    await page.evaluate(() => {
      REFINEMENTS.basicSwordsmanship.push({ name: 'Secret', exceptional: true, rule: { type: 'skill', skillId: 'scavenge' }, weights: { extra: 1 } });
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
    await page.click('[data-refine="scavenge"][data-choice="Balanced"]');
    assert.match(await content(), /0.6% action speed/);
    assert.equal(await count(), 2);
    await page.click('[data-skill="scavenge"] summary');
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
    await page.click('[data-skill="scavenge"] summary');
    assert.match(await content(), /Balanced/);
    assert.deepEqual(errors, []);
    console.log('Browser checks passed');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
