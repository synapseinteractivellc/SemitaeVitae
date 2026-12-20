import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { compile, bundle, readSources } from '../tools/compiler.mjs';
import { gameSources, planReview } from '../tools/authoring.mjs';
import { inspectContent } from '../tools/diagnostics.mjs';
import { reference } from '../tools/reference.mjs';
import { template } from '../tools/template.mjs';
import { exampleDrafts, exampleReview } from './authoring-sample.mjs';
import { projectFile } from './world-sample.mjs';

const read = name => readFileSync(projectFile(name), 'utf8');
const production = read('js/generated/content.bundle.js');
const path = type => 'authoring/templates/' + type + '.json';
function edit(files, type, change) {
  const file = path(type);
  const module = JSON.parse(files.get(file));
  change(module.definitions[0]);
  files.set(file, JSON.stringify(module));
}

test('all seven reusable templates are the actual linked, validated example', () => {
  const modules = readSources(projectFile('authoring/templates'));
  for (const [name, text] of modules) {
    const module = JSON.parse(text);
    assert.deepEqual(template(module.type), module);
    assert.equal(module.purpose, 'demonstration');
    const files = gameSources();
    files.set(name, text);
    assert.throws(() => compile(files), /purpose.*Excluded from production: demonstration/);
  }
  const skill = template('skill').definitions[0].data;
  assert.deepEqual(template('ordinary'), skill.refinements[0]);
  assert.deepEqual(template('exceptional'), skill.refinements[1]);
  assert.deepEqual(template('qualification'), skill.insights[50][0].rule);
  assert.deepEqual(template('offering'), template('location').definitions[0].data.offerings[0]);
  assert.throws(() => template('unknown'), /Choose skill/);
  const { files } = exampleDrafts();
  assert.equal(bundle(compile(files)), production);
});

test('a proposal checks dependencies, diagnoses errors and cannot grant publication', () => {
  const { files, selection } = exampleDrafts();
  const before = new Map(files);
  assert.equal(planReview(files, []).pending.filter(p => selection.includes(p.key)).length, 3);
  assert.throws(() => planReview(files, ['skill:missing']), /Unknown review selection skill:missing/);
  assert.throws(() => planReview(files, selection.concat(selection[0])), /Duplicate review/);
  assert.throws(() => planReview(files, ['location:exampleCourt']),
    /location.json.*location:exampleCourt.*offerings\/0\/activity\/id.*activity:exampleDrill.*expected active/);
  const review = planReview(files, selection);
  assert.deepEqual(files, before);
  assert.equal(review.additions.length, 3);
  assert.equal(bundle(review.records), bundle(planReview(new Map([...files].reverse()), [...selection].reverse()).records));
  const report = inspectContent(review.files, 'skill', 'exampleCadence');
  assert.equal(report.subject.file, path('skill'));
  assert.equal(report.conditions[0].passed, false);
  assert.equal(report.conditions[0].branches[1].passed, true);
  assert.equal(report.offerings.length, 2);
  const proposed = JSON.parse(review.files.get('release.json'));
  for (const status of ['draft', 'approved']) {
    const copy = new Map(files);
    for (const type of ['skill', 'activity', 'location']) edit(copy, type, d => { d.status = status; });
    assert.equal(bundle(compile(copy)), production);
    copy.set('release.json', JSON.stringify(proposed));
    assert.throws(() => compile(copy), new RegExp('Cannot publish ' + status));
    for (const type of ['skill', 'activity', 'location']) edit(copy, type, d => { d.status = 'active'; });
    assert.equal(bundle(compile(copy)), bundle(review.records));
  }
  assert.equal(read('js/generated/content.bundle.js'), production);
  assert.equal(bundle(compile(gameSources())), production);
});

test('editing JSON alone updates the trial bundle, local rates, diagnostics and derived reference', () => {
  const { files, selection } = exampleDrafts();
  const old = exampleReview();
  edit(files, 'activity', d => { d.name = 'Repeat Steps'; d.data.contributions[0].experience = 9; });
  edit(files, 'location', d => { d.data.offerings[0].overrides.durationSeconds = 45; });
  const review = planReview(files, selection);
  assert.notEqual(bundle(review.records), bundle(old.records));
  const report = inspectContent(review.files, 'activity', 'exampleDrill');
  assert.equal(report.subject.name, 'Repeat Steps');
  assert.deepEqual(Array.from(report.offerings, o => [o.duration, o.experience.exampleCadence]), [[45, 7], [120, 9]]);
  assert.match(reference(review.files), /Repeat Steps/);
  assert.doesNotMatch(reference(files), /Repeat Steps/);
});

test('generated reference is complete, deterministic and contains compiler-derived fields', () => {
  const files = gameSources();
  const text = reference(files);
  assert.equal(text, read('docs/content-reference.md'));
  assert.equal(text, reference(new Map([...files].reverse())));
  const origins = new Map();
  for (const record of compile(files, origins)) {
    const { file } = origins.get(record.type + ':' + record.id);
    assert.ok(text.includes('[`' + record.id + '`](../content/' + file + ')'), record.type + ':' + record.id);
  }
  assert.match(text, /practiceFocus.*growth.*training/);
  assert.match(text, /historicalRefinement.*skillId.*choice.*level/);
  assert.doesNotMatch(text, /exampleCadence|exampleDrill|exampleCourt/);
});

for (const [name, type, change, reason] of [
  ['unknown effect', 'skill', d => d.effects.push('missingEffect'), /effects\/2.*effect:missingEffect/],
  ['unqualified exceptional', 'skill', d => delete d.refinements[1].requirements, /refinements\/1\/requirements.*requires/],
  ['nested typo', 'skill', d => d.insights[50][0].rule.rules[1].rules[0].attribute = 'NotReal', /rules\/1\/rules\/0\/attribute.*NotReal/],
  ['omitted XP', 'activity', d => delete d.contributions[0].experience, /contributions\/0\/experience.*required/],
  ['bad parent', 'location', d => d.parent.id = 'nowhere', /parent\/id.*location:nowhere/],
  ['invalid local duration', 'location', d => d.offerings[0].overrides.durationSeconds = 0, /overrides\/durationSeconds.*> 0/],
]) {
  test('trial reports source, ID and property for ' + name, () => {
    const { files, selection } = exampleDrafts();
    edit(files, type, d => change(d.data));
    assert.throws(() => planReview(files, selection), error => {
      assert.ok(error.message.startsWith(path(type) + ' | ' + type + ':example'), error.message);
      assert.match(error.message, reason);
      return true;
    });
  });
}
