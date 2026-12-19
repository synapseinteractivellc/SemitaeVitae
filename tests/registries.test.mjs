import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { compile, readSources, bundle } from '../tools/compiler.mjs';
import harness from './growth-harness.cjs';

const sources = readSources(fileURLToPath(new URL('../content', import.meta.url)));
const examples = readSources(fileURLToPath(new URL('fixtures/content', import.meta.url)));
const skillFile = 'skills.json';
const effectsFile = 'registries/effects.json';
const qualificationsFile = 'registries/qualifications.json';

function edit(files, file, mutate) {
  const doc = JSON.parse(files.get(file));
  mutate(doc.definitions, doc);
  files.set(file, JSON.stringify(doc));
}

// Isolated examples reuse real registry IDs without shipping gameplay content.
function sample() {
  const files = new Map(sources);
  const release = JSON.parse(files.get('release.json'));
  for (const [file, text] of examples) {
    const module = JSON.parse(text);
    module.purpose = 'game';
    for (const { id } of module.definitions) release.include.push({ type: module.type, id });
    files.set(file, JSON.stringify(module));
  }
  files.set('release.json', JSON.stringify(release));
  edit(files, skillFile, ([skill]) => {
    skill.id = 'running';
    Object.assign(skill.data, {
      classification: { primary: 'physical', secondary: ['survival'] },
      tags: ['mobility', 'speed'], rarity: 'common',
      attributeInfluence: { primary: ['Endurance'], secondary: ['Agility'], tertiary: [] },
      effects: ['efficiency', 'accuracy'],
      contexts: [{ effectId: 'efficiency', activityId: 'exampleActivity' }],
      refinementChoices: ['Sprint', 'Distance', 'Balanced'],
    });
  });
  edit(files, 'activities.json', ([activity]) => {
    activity.data.contributions[0].skill.id = 'running';
    activity.data.requirement = {
      type: 'all', rules: [
        { type: 'any', rules: [
          { type: 'skillLevel', skillId: 'running', min: 50 },
          { type: 'all', rules: [
            { type: 'highestSkillLevel', skillId: 'running', min: 100 },
            { type: 'mastery', skillId: 'running' },
            { type: 'historicalRefinement', skillId: 'running', choice: 'Sprint', level: 50 },
          ] },
        ] },
        { type: 'attribute', attribute: 'Strength', min: 12 },
        { type: 'natural', attribute: 'Strength', min: 1 },
      ],
    };
  });
  edit(files, 'release.json', (_, doc) => { doc.include.find(r => r.type === 'skill').id = 'running'; });
  return files;
}

test('registry metadata covers Growth without adding playable content or handlers', () => {
  harness.run(() => {
    assert.deepEqual(SemitaeContent.list('skill'), []);
    assert.deepEqual(SemitaeContent.list('activity'), []);
    assert.deepEqual(SemitaeContent.list('location'), []);
    const registered = SemitaeContent.list('qualification').map(q => q.id).sort();
    assert.deepEqual(registered, ['any', 'all', ...requirementHandlers.keys()].sort());
    for (const [id, skill] of Object.entries(SKILLS)) {
      for (const tag of skill.tags) assert.ok(SemitaeContent.get('tag', tag), tag);
      const profile = SKILL_EFFECTS[id];
      for (const component of [profile.inherent, profile.original, ...refinementDefinitions(id).map(r => r.weights)]) {
        for (const effect of Object.keys(component)) {
          const metadata = SemitaeContent.get('effect', effect).data;
          const binding = profile.bindings[effect];
          assert.equal(metadata.implementation, binding ? 'growth' : 'inactive', effect);
          assert.equal(metadata.handler, binding?.stat, effect);
        }
      }
    }
    for (const name of Object.keys(fixture().attributes)) assert.ok(SemitaeContent.get('attribute', name));
    assert.ok(Object.isFrozen(SemitaeContent.get('effect', 'accuracy').data));
  });
});

test('all eight Growth rarity curves match the engine at levels 1 through 100', () => {
  harness.run(() => {
    const rarities = SemitaeContent.list('rarity').sort((a,b) => a.data.rank - b.data.rank);
    assert.deepEqual(rarities.map(r => r.name), SKILL_RARITIES);
    for (const { name, data } of rarities) {
      SKILLS.running.rarity = name;
      for (let level = 1; level <= 100; level++) {
        close(data.baseBudget + data.perLevel * level, skillBudget({ id: 'running', level }), name + level);
      }
    }
  });
});

test('nested rules distinguish current, archived, natural and permanent development', () => {
  const rule = compile(sample()).find(r => r.type === 'activity').data.requirement;
  harness.run(rule => {
    const c = fixture(['running']);
    const skill = c.skills[0];
    devSetSkillLevel(c, skill, 50);
    devSetDedication(skill, 600);
    assert.ok(resolveRefinement(c, 'running', 'Sprint'));
    c.attributes.Strength += 90;
    c.equipmentBonuses = { Strength: 90 };
    devSetNatural(c, 'Strength', 1);
    assert.equal(evaluateRequirement(c, rule), false);
    allocateGrowthPoint(c, 'Strength');
    assert.equal(evaluateRequirement(c, rule), true);
    c.skills[0] = null;
    assert.equal(evaluateRequirement(c, rule), false);
    c.skills[0] = skill;
    devSetSkillLevel(c, skill, 100);
    c.skills[0] = null;
    assert.equal(evaluateRequirement(c, rule), true);
    assert.equal(evaluateRequirement(c, { type: 'refinement', skillId: 'running', choice: 'Sprint' }), false);
    devSetNatural(c, 'Strength', 0);
    devSetPermanent(c, 'Strength', 30);
    assert.equal(evaluateRequirement(c, rule), false);
  }, rule);
});

test('tags neither bind an effect nor substitute for a skill or qualification', () => {
  const files = sample();
  const data = compile(files).find(r => r.type === 'skill').data;
  assert.deepEqual(data.effects, ['efficiency', 'accuracy']);
  assert.equal(data.contexts.length, 1);
  assert.ok(data.tags.includes('speed'));
  harness.run(() => {
    const c = fixture(['footwork']);
    const before = contextualBenefits(c, 'running');
    SKILLS.footwork.tags = ['speed', 'running', 'training', 'efficiency'];
    assert.deepEqual(contextualBenefits(c, 'running'), before);
    assert.equal(evaluateRequirement(c, { type: 'skill', skillId: 'running' }), false);
    assert.equal(evaluateRequirement(c, { type: 'speed' }), false);
  });
});

test('inactive future effect compiles without adding a calculation or gameplay binding', () => {
  const files = sample();
  edit(files, effectsFile, defs => defs.push({
    id: 'futureExample', status: 'active', name: 'Future Example', data: { implementation: 'inactive' },
  }));
  edit(files, 'release.json', (_, doc) => doc.include.push({ type: 'effect', id: 'futureExample' }));
  edit(files, skillFile, ([s]) => s.data.effects.push('futureExample'));
  const records = compile(files);
  assert.deepEqual(records.find(r => r.id === 'futureExample').data, { implementation: 'inactive' });
  assert.equal(bundle(records), bundle(compile(new Map([...files].reverse()))));
});

function reject(name, file, change, definition, property, reason) {
  test(name, () => {
    const files = sample();
    edit(files, file, change);
    assert.throws(() => compile(files), error => {
      const [source, label, path, detail] = error.message.split(' | ');
      assert.equal(source, file, error.message);
      assert.equal(label, definition, error.message);
      assert.ok(path.endsWith(property), error.message);
      assert.match(detail, reason);
      return true;
    });
  });
}
function badSkill(name, change, property, reason) {
  reject(name, skillFile, ([skill]) => change(skill.data), 'skill:running', property, reason);
}
badSkill('missing primary', d => delete d.classification.primary, '/classification/primary', /required/);
badSkill('unknown primary', d => { d.classification.primary = 'speed'; }, '/primary', /classification:speed/);
badSkill('unknown secondary', d => d.classification.secondary.push('ghost'), '/secondary/1', /classification:ghost/);
badSkill('primary repeated as secondary', d => d.classification.secondary.push('physical'), '/secondary/1', /Primary/);
badSkill('duplicate secondary', d => d.classification.secondary.push('survival'), '/secondary', /duplicate/);
badSkill('unknown tag', d => d.tags.push('typo'), '/tags/2', /tag:typo/);
badSkill('duplicate tag', d => d.tags.push('speed'), '/tags', /duplicate/);
badSkill('unknown rarity', d => { d.rarity = 'unknown'; }, '/rarity', /rarity:unknown/);
badSkill('unknown attribute', d => d.attributeInfluence.primary.push('Power'), '/primary/1', /attribute:Power/);
badSkill('attribute repeated across influence groups', d => d.attributeInfluence.secondary.push('Endurance'),
  '/secondary/1', /Repeated/);
badSkill('unknown effect', d => d.effects.push('mobility'), '/effects/2', /effect:mobility/);
badSkill('unknown activity context', d => { d.contexts[0].activityId = 'missing'; }, '/activityId', /activity:missing/);
badSkill('effect requires explicit membership regardless of tag', d => { d.contexts[0].effectId = 'speed'; },
  '/effectId', /listed/);
badSkill('inactive binding', d => { d.contexts[0].effectId = 'accuracy'; }, '/effectId', /Inactive/);

reject('tag cannot carry a bonus', 'registries/tags.json', defs => {
  defs.find(r => r.id === 'speed').data.bonus = 12;
}, 'tag:speed', '/bonus', /additional/);
reject('duplicate classification ID', 'registries/classifications.json', defs => defs.push(defs[0]),
  'classification:martial', '/id', /Duplicate ID/);
reject('duplicate attribute abbreviation', 'registries/attributes.json', defs => { defs[1].data.abbreviation = 'VIT'; },
  'attribute:Endurance', '/abbreviation', /Duplicate/);
reject('duplicate rarity rank', 'registries/rarities.json', defs => { defs[1].data.rank = 1; },
  'rarity:uncommon', '/rank', /Duplicate/);
reject('duplicate tier rank', 'registries/tiers.json', defs => { defs[1].data.rank = 1; },
  'tier:orange', '/rank', /Duplicate/);
reject('no implicit rarity coefficients', 'registries/rarities.json', defs => { delete defs[0].data.perLevel; },
  'rarity:common', '/perLevel', /required/);
reject('no subdivision budgets', 'registries/rarities.json', defs => { defs[3].data.low = 12; },
  'rarity:rare', '/low', /additional/);
reject('wrong registered handler', effectsFile, defs => { defs[0].data.handler = 'speed'; },
  'effect:training', '/handler', /Expected Growth/);
reject('inactive effect cannot supply code', effectsFile, defs => {
  defs.find(r => r.id === 'accuracy').data.handler = 'speed';
}, 'effect:accuracy', '/handler', /Inactive/);
reject('unsupported active handler', effectsFile, defs => {
  defs.find(r => r.id === 'accuracy').data = { implementation: 'growth', handler: 'speed' };
}, 'effect:accuracy', '/implementation', /No Growth binding/);
reject('incorrect qualification basis', qualificationsFile, defs => {
  defs.find(r => r.id === 'natural').data.basis = 'permanent';
}, 'qualification:natural', '/basis', /requires basis natural/);
reject('unregistered evaluator', qualificationsFile, defs => defs.push({ ...defs[0], id: 'invented' }),
  'qualification:invented', '/id', /No supported/);

function badRule(name, rule, field, reason) {
  reject(name, 'activities.json', ([a]) => { a.data.requirement.rules[0].rules[1].rules[2] = rule; },
    'activity:exampleActivity', '/requirement/rules/0/rules/1/rules/2/' + field, reason);
}
badRule('unknown nested qualifier', { type: 'speed' }, 'type', /qualification:speed/);
badRule('empty alternatives', { type: 'any', rules: [] }, 'rules', /fewer/);
badRule('missing level', { type: 'skillLevel', skillId: 'running' }, 'min', /requires min/);
badRule('level outside Growth range', { type: 'highestSkillLevel', skillId: 'running', min: 101 }, 'min', /integer/);
badRule('unknown skill', { type: 'mastery', skillId: 'ghost' }, 'skillId', /skill:ghost/);
badRule('unknown historical refinement', { type: 'historicalRefinement', skillId: 'running', choice: 'Ghost' },
  'choice', /Unknown refinement/);
badRule('unknown permanent attribute', { type: 'attribute', attribute: 'Power', min: 20 }, 'attribute', /attribute:Power/);
badRule('incompatible rule arguments', { type: 'skill', skillId: 'running', min: 1 }, 'min', /incompatible/);
badRule('fractional completed cycles', { type: 'activityCount', activityId: 'exampleActivity', min: .1 }, 'min', /integer/);
