// Local acceptance check. Requires full Git history, Node 22 and the existing
// Playwright setup. Only a temporary copy receives build and staging output.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, dirname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { bundle as generate, compile, readSources } from '../tools/compiler.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('../', import.meta.url));
const read = path => readFileSync(join(root, path), 'utf8');
const original = (revision, path) => execFileSync('git', ['show', revision + ':' + path], { cwd: root, encoding: 'utf8' });
const growth = path => original('9583000', path);
const label = 'v0.0.6.2.7 — Quality of Life';

function arithmetic(load) {
  const scripts = [...load('game.html').matchAll(/script src="(js\/[^"]+)"/g)]
    .map(m => m[1]).filter(path => !['js/game.js', 'js/site.js'].includes(path));
  const source = scripts.map(load).join('\n');
  const results = runInNewContext(source + `
    const effects = [], gates = [], curves = {};
    for (const id of Object.keys(SKILLS)) {
      const options = refinementDefinitions(id);
      const variants = [[], ...options.map(a => [a]), ...options.flatMap(a => options.map(b => [a,b]))];
      for (const level of [50, 75]) {
        gates.push([id, level, breakthroughPaths({ id, level }), options.map(o => [o.name, refinementRule(o, level)])]);
      }
      for (const variant of variants) {
        const refinements = variant.map((o,i) => ({ level:i ? 75 : 50, choice:o.name }));
        for (let level=1; level<=100; level++) {
          effects.push([id, level, calculateSkillEffects({ id, level, refinements })]);
        }
      }
    }
    for (const rarity of SKILL_RARITIES) {
      SKILLS.running.rarity = rarity;
      curves[rarity] = Array.from({length:100}, (_,i) => skillBudget({id:'running',level:i+1}));
    }
    JSON.stringify({effects,gates,curves,xp:Array.from({length:99},(_,i)=>skillXPRequired(i+1))});
  `, { performance, structuredClone });
  return JSON.parse(results);
}

function compareGrowth() {
  const expected = arithmetic(growth);
  const frozen = read('tests/fixtures/foundations.bundle.js');
  assert.equal(frozen.replaceAll('\r',''), original('84d4ed9', bundle).replaceAll('\r',''));
  const current = arithmetic(path => path === bundle ? frozen : read(path));
  assert.equal(current.effects.length, 14600);
  assert.equal(current.gates.length, 20);
  assert.equal(Object.keys(current.curves).length, 8);
  assert.deepEqual(current.gates, expected.gates);
  assert.deepEqual(current.curves, expected.curves);
  assert.deepEqual(current.xp, expected.xp);
  for (const [i, value] of expected.effects.entries()) assert.deepEqual(current.effects[i], value);
  console.log('Growth 9583000 matched 14,600 effects, 20 gates, 800 rarity budgets and 99 XP costs.');
}

const pages = ['index.html', 'game.html', 'docs/principles-of-ascension.html'];
const bundle = 'js/generated/content.bundle.js';
const approved = generate(compile(readSources(join(root, 'content'))));
function checkStage(dir) {
  const expected = new Set(pages);
  for (const page of pages) {
    const html = read(page);
    assert.ok(html.includes(label) && !html.includes('v0.0.5'));
    for (const [, url] of html.matchAll(/<(?:link rel="stylesheet" href|script src)="([^"]+)"/g)) {
      expected.add(new URL(url, 'https://stage.invalid/' + page).pathname.slice(1));
    }
  }
  const assets = readdirSync(dir, { recursive: true, withFileTypes: true }).filter(f => f.isFile())
    .map(f => join(f.parentPath, f.name).slice(dir.length + 1).split(sep).join('/'));
  assert.deepEqual(assets.sort(), [...expected].sort());
  assert.equal(assets.length, 26);
  for (const path of assets) {
    assert.ok(pages.includes(path) || /^(js|css)\//.test(path));
    const text = readFileSync(join(dir, path), 'utf8');
    assert.equal(text, read(path));
    if (path === bundle) assert.doesNotMatch(text, /exampleAnnex|syntheticSkill|exampleStride|exampleCadence/);
  }
  assert.equal(readFileSync(join(dir, bundle), 'utf8'), approved);
  console.log('Staged assets verified:', assets.join(', '));
  return new Set(assets);
}

async function play(dir, assets) {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    for (const width of [1280, 375, 390, 768, 1920, 2560]) {
      const page = await browser.newPage({ viewport: { width, height: width > 400 ? 900 : 800 }, hasTouch: width < 400 });
      const errors = [];
      page.setDefaultTimeout(5000);
      page.on('pageerror', err => errors.push(err.message));
      page.on('requestfailed', req => errors.push(req.url()));
      const base = 'https://stage.invalid/SemitaeVitae/';
      await page.route('**/*', route => {
        const url = route.request().url();
        const path = url.slice(base.length);
        if (!url.startsWith(base) || !assets.has(path)) return route.abort();
        return route.fulfill({ path: join(dir, path) });
      });
      const layout = async title => {
        const size = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
        assert.ok(size[0] <= size[1], title + ' overflow ' + size);
      };
      await page.goto(base + 'index.html');
      assert.ok((await page.title()).includes(label));
      assert.ok((await page.textContent('.version')).includes(label));
      await layout('landing');
      await page.click('a[href="docs/principles-of-ascension.html"]');
      assert.ok((await page.textContent('.version')).includes(label));
      await layout('principles');
      await page.click('a[href="../index.html"]');
      const legacy = '{"schema":1,"name":"Original"}';
      await page.evaluate(value => localStorage.setItem('semitae-vitae.growth.v1', value), legacy);
      await page.click('.journey');
      assert.ok((await page.title()).includes(label));
      assert.equal(await page.innerText('.game-version'), label);
      assert.ok((await page.textContent('footer')).includes(label));
      assert.match(await page.innerText('#save-notice'), /untouched/);
      await layout('creation');
      await page.fill('#name', 'Tester');
      await page.press('#name', 'Enter');
      await page.click('[data-speed="0"]');
      assert.equal(await page.innerText('#content h1'), 'Gwendon');
      const region = async key => {
        await page.click('[data-tab="Village"]');
        await page.click('[data-region="'+key+'"]');
      };
      const visit = async id => {
        const group = ['trainingYard','riverbank'].includes(id) ? 'outskirts' :
          ['woodlands','woodlandTrails','huntingGrounds','woodlandMeadows'].includes(id) ? 'woods' :
          id==='ironMine' ? 'mines' : id==='farmlands' ? 'fields' : 'town';
        await region(group);
        await page.click('[data-location="'+id+'"]');
      };
      assert.equal(await page.locator('[data-region]').count(), 5);
      await region('outskirts');
      assert.ok(await page.isDisabled('[data-location="outskirts"]'));
      await page.click('[data-browse="gwendon"]');
      await layout('village');
      await visit('trainingYard');
      assert.equal(await page.locator('.tiles [data-location]:enabled').count(), 4);
      await page.click('[data-location="martialYard"]');
      assert.equal(await page.locator('[data-practice="subject"] option').count(), 8);
      await layout('martial yard');
      await page.click('[data-offering="swordPractice"]');
      await page.evaluate(() => { advanceSimulation(character, 600); renderSkillNotification(); });
      assert.equal(await page.innerText('#discovered-skill-name'), 'Basic Swordsmanship');
      await page.click('#accept-skill');
      await page.evaluate(() => { advanceSimulation(character, 15); });
      await page.selectOption('[data-practice="subject"]',{label:'Spear'});
      await page.selectOption('[data-practice="focus"]',{label:'Thrusting Drills'});
      assert.match(await page.innerText('[data-learning]'), /level 10.*unmet/);
      assert.equal(await page.innerText('[data-action-cost="thrustingDrills"]'),'6.00 SP');
      await page.click('#save');
      await page.reload();
      assert.equal(await page.innerText('#content h1'), 'Martial Yard');
      assert.equal(await page.inputValue('[data-practice="focus"]'),'thrustingDrills');
      assert.deepEqual(await page.evaluate(() => [
        localStorage.getItem('semitae-vitae.growth.v1'),
        JSON.parse(localStorage.getItem('semitae-vitae.foundations.v2')).schema,
        activeAction.offeringId, activeAction.completedCycles, activeAction.elapsed, timeSpeed,
      ]), [legacy, 2, 'swordPractice', 10, 15, 0]);
      await page.click('[data-tab="Skills"]');
      await page.click('[data-skill="basicSwordsmanship"] summary');
      await layout('skill details');
      await page.click('[data-tab="Village"]');
      await visit('blacksmith');
      const smelt = '[data-offering="smeltIronOre"]';
      assert.ok(await page.isDisabled(smelt));
      assert.match(await page.innerText('#content'), /2 × Iron Ore.*1 × Iron Ingot/);
      await layout('forge');
      await page.click('#back');
      await visit('ironMine');
      await page.click('[data-offering="mineIronOre"]');
      await layout('mine');
      await page.evaluate(() => advanceSimulation(character,600));
      await page.click('#back');
      await visit('blacksmith');
      await page.click(smelt);
      await page.evaluate(() => advanceSimulation(character,300));
      await page.click('#save');
      await page.reload();
      assert.deepEqual(await page.evaluate(() => [activeAction.elapsed,character.inventory]), [300,{ironOre:2}]);
      await page.evaluate(() => advanceSimulation(character,300));
      await page.click('[data-offering="forgeIronNails"]');
      await page.click('[data-tab="Inventory"]');
      await page.evaluate(() => advanceSimulation(character,300));
      assert.equal(await page.innerText('[data-item="ironNails"]'), '10');
      assert.equal(await page.innerText('#discovered-skill-name'), 'Smithing');
      await page.click('#accept-skill');
      await layout('inventory');
      await page.click('#save');
      await page.reload();
      assert.deepEqual(await page.evaluate(() => [activeAction,character.inventory]),
        [null,{ironOre:0,ironIngot:0,ironNails:10}]);
      await page.click('[data-tab="Village"]');
      await visit('riverbank');
      assert.match(await page.innerText('[data-outcome]'), /50% chance/);
      await page.click('[data-offering="fishRiver"]');
      await page.evaluate(() => advanceSimulation(character, 600, () => .9));
      await page.waitForFunction(() => document.querySelector('[data-outcome]').textContent.includes('Unsuccessful'));
      await layout('fishing');
      await page.evaluate(() => advanceSimulation(character, 600, () => .1));
      await page.waitForSelector('#system-notification[open]');
      assert.equal(await page.innerText('#discovered-skill-name'), 'Fishing');
      await page.click('#accept-skill');
      await page.click('#save');
      await page.reload();
      assert.match(await page.innerText('[data-outcome]'), /1 of 2 successful.*Success/);
      assert.equal(await page.evaluate(() => character.inventory.freshwaterFish), 1);
      await page.click('#back');
      await visit('blacksmith');
      await page.selectOption('.action-tile:has([data-action="forgeIronNails"]) select','forgeIronSword');
      assert.match(await page.innerText('#content'), /3 × Iron Ingot.*1 × Tool Handle.*Iron Sword/);
      await layout('multi-input recipe');
      await page.click('#back');
      await visit('carpentersWorkshop');
      await layout('carpentry');
      await page.click('#back');
      await visit('woodlands');
      await layout('woodlands');
      await page.click('#back');
      await visit('trainingYard');
      await page.click('[data-location="martialYard"]');
      await page.click('[data-offering="thrustingDrills"]');
      assert.match(await page.innerText('#action-status'), /Basic Spearmanship/);
      await page.selectOption('[data-practice="subject"]',{label:'Sword and Shield'});
      assert.equal(await page.inputValue('[data-practice="focus"]'),'combinedWeaponDrill');
      assert.equal(await page.locator('[data-practice="focus"] option').count(),1);
      await layout('combined drill');
      await page.click('#back');
      await page.click('[data-location="archeryRange"]');
      await page.selectOption('[data-practice="focus"]',{label:'Precision Shooting'});
      await page.click('#save');
      await page.reload();
      assert.equal(await page.inputValue('[data-practice="focus"]'),'precisionShooting');
      assert.equal(await page.evaluate(()=>activeAction.id),'thrustingDrills');
      await page.selectOption('[data-practice="subject"]',{label:'Throwing Weapons'});
      assert.equal(await page.locator('[data-practice="focus"] option').count(),1);
      await layout('archery');
      await page.click('#back');
      await page.click('[data-location="exerciseYard"]');
      assert.equal(await page.locator('[data-action]').count(),6);
      await page.click('#back');
      await page.click('[data-location="obstacleCourse"]');
      assert.equal(await page.locator('[data-action]').count(),4);
      await layout('course');
      await page.click('#back');
      await page.click('#back');
      await visit('library');
      await page.selectOption('[data-practice="subject"]',{label:'Magical Theory'});
      await page.selectOption('[data-practice="focus"]',{label:'Visualize'});
      await page.click('[data-action="visualizeMagicalTheory"]');
      await layout('Library');
      await page.click('#back');
      await visit('magesWorkshop');
      await page.selectOption('[data-practice="subject"]',{label:'Iron'});
      await page.click('[data-action="infuseIron"]');
      assert.match(await page.innerText('[data-action-cost="infuseIron"]'),/15.00 Mana.*3.00 Focus/);
      await page.click('summary:text-is("Recovery Settings")');
      await page.focus('#mana-threshold');
      await page.keyboard.press('Home');
      await page.focus('#focus-threshold');
      await page.keyboard.press('ArrowLeft');
      await layout('workshop');
      await page.click('#back');
      await visit('temple');
      await page.click('[data-offering="templeMeditation"]');
      await layout('Temple');
      await page.click('[data-tab="Inventory"]');
      await page.click('[data-examine="ironNails"]');
      await page.evaluate(()=>{advanceSimulation(character,120);saveCharacter(true)});
      await page.reload();
      assert.equal(await page.evaluate(()=>activeAction.itemId),'ironNails');
      await page.click('[data-tab="Inventory"]');
      assert.equal(await page.innerText('[data-item="ironNails"]'),'10');
      assert.match(await page.innerText('[data-properties="ironNails"]'),/Fasteners/);
      assert.equal(await page.inputValue('#mana-threshold'),'25');
      assert.equal(await page.inputValue('#focus-threshold'),'95');
      assert.match(await page.innerText('#resource-Focus-value'),/Focus .*100/);
      await layout('examination');
      await page.click('[data-tab="Village"]');
      await visit('tavern');
      const recipe = '.action-tile:has(option[value="cookFish"]) select';
      await page.selectOption(recipe,'cookFish');
      assert.match(await page.innerText('#content'),/1 × Freshwater Fish \(owned 1\).*Maximum from materials: 1 unit/);
      await page.click('[data-offering="cookFish"]');
      await page.evaluate(()=>advanceSimulation(character,300));
      await page.selectOption(recipe,'cookHeartyStew');
      assert.match(await page.innerText('#content'),/2 × Raw Meat.*2 × Vegetables.*1 × Mushroom.*Maximum from materials: 0/);
      await layout('stew');
      await page.click('#save');
      await page.reload();
      assert.equal(await page.inputValue(recipe),'cookHeartyStew');
      assert.deepEqual(await page.evaluate(()=>[activeAction.id,activeAction.elapsed]),['cookFish',300]);
      await page.evaluate(()=>advanceSimulation(character,300));
      assert.deepEqual(await page.evaluate(()=>[activeAction,character.inventory.cookedFish,character.inventory.freshwaterFish]),[null,1,0]);
      await page.click('[data-tab="Inventory"]');
      await page.click('[data-examine="cookedFish"]');
      await page.evaluate(()=>advanceSimulation(character,120));
      await page.waitForFunction(()=>document.querySelector('[data-properties="cookedFish"]').textContent.includes('Fish dish'));
      assert.match(await page.innerText('#content'), /Food · Common/);
      await layout('examined dish');
      await page.click('[data-tab="Village"]');
      assert.equal(await page.innerText('#content h1'),'Gwendon');
      assert.equal(await page.evaluate(()=>character.locationId),'tavern');
      for (const id of ['farmlands','tannery','tailorsWorkshop','jewelersWorkshop','herbalist','magesWorkshop']) {
        await visit(id);
        if (id==='magesWorkshop') {
          await page.selectOption('.action-tile:has([data-action="runeInscription"]) select','gemstoneEnchantment');
          assert.match(await page.innerText('[data-action-cost="gemstoneEnchantment"]'),/20.00 Mana.*5.00 Focus/);
        }
        await layout(id);
        await page.click('#back');
      }
      await visit('woodlandTrails');
      await page.click('[data-region="woods"]');
      assert.ok(await page.isDisabled('[data-location="deepWoodlands"]'));
      await visit('huntingGrounds');
      const hunt = '.action-tile:has(option[value="huntDeer"])';
      await page.selectOption(hunt+' select','huntDeer');
      assert.match(await page.innerText(hunt+' [data-outcome]'),/25% chance/);
      await page.click('[data-offering="huntDeer"]');
      await layout('hunt');
      await page.click('#back');
      await visit('woodlandMeadows');
      assert.equal(await page.locator('option[value="huntDeer"]').count(),0);
      assert.equal(await page.locator('#content select option').count(),4);
      await page.selectOption('.action-tile:has([data-action="trapWildRabbit"]) select',{ label:'Pheasant' });
      await page.click('[data-action="trapPheasant"]');
      await page.click('#save');
      await page.reload();
      assert.equal(await page.evaluate(()=>activeAction.offeringId),'meadowTrapPheasant');
      await layout('meadow');
      await page.click('#back');
      await page.click('#back');
      await visit('tannery');
      await page.selectOption('.action-tile:has([data-action="skinAnimal"]) select','skinDeer');
      assert.match(await page.innerText('#content'),/1 × Deer Carcass.*4 × Raw Hide.*1 × Skinned Deer Carcass/);
      await layout('skinning');
      assert.deepEqual(errors, []);
      console.log('Staged play and save checks passed at width', width);
      await page.close();
    }
  } finally { await browser.close(); }
}

compareGrowth();
const records = compile(readSources(join(root, 'content')));
assert.deepEqual(['skill','activity','location','item'].map(type => records.filter(r => r.type === type).length), [53,141,29,62]);
assert.equal(records.length, 568);
assert.equal(read(bundle), approved);
assert.equal(read('tests/growth-baseline.json').replaceAll('\r',''), original('b8b4b5b','tests/growth-baseline.json').replaceAll('\r',''));
const parent = join(root, 'tests');
const temp = mkdtempSync(join(parent, 'acceptance-'));
try {
  for (const path of [...pages, 'content','schemas','tools','js','css','authoring']) {
    cpSync(join(root, path), join(temp, path), { recursive: true });
  }
  function cli(script, args = [], failure) {
    const result = spawnSync(process.execPath, ['tools/' + script + '.mjs', ...args], { cwd: temp, encoding: 'utf8' });
    assert.equal(result.status, failure ? 1 : 0, result.stderr);
    if (failure) assert.match(result.stderr, failure);
  }
  cli('content', ['validate']);
  for (let i = 0; i < 2; i++) {
    cli('content', ['build']);
    assert.equal(readFileSync(join(temp, bundle), 'utf8'), approved);
  }
  const dir = join(temp, '_site');
  const source = join(temp, 'content/skills/running.json');
  const originalText = readFileSync(source, 'utf8');
  for (const purpose of ['demonstration','synthetic']) {
    const module = JSON.parse(originalText);
    module.purpose = purpose;
    writeFileSync(source, JSON.stringify(module));
    cli('stage-pages', [], /Excluded from production/);
  }
  writeFileSync(source, originalText);
  writeFileSync(join(temp, bundle), 'stale');
  cli('stage-pages', [], /stale content bundle/);
  cli('content', ['build']);
  cli('stage-pages');
  await play(dir, checkStage(dir));
} finally {
  if (dirname(temp) === parent && basename(temp).startsWith('acceptance-')) rmSync(temp, {recursive:true, force:true});
}
