import assert from 'node:assert/strict';
import { test } from 'node:test';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { bundle, compile, readSources } from '../tools/compiler.mjs';

const path = name => fileURLToPath(new URL('../' + name, import.meta.url));
const fixtures = readSources(path('tests/fixtures/content'));
const runtime = readFileSync(path('js/content/catalog.js'), 'utf8');

// Exercise production rules on an isolated copy. No fixture is ever written
// to the game's input directory or passed to the production build command.
function sample() {
  const files = new Map();
  const include = [];
  for (const [file, text] of fixtures) {
    const data = JSON.parse(text);
    data.purpose = 'game';
    for (const { id } of data.definitions) include.push({ type: data.type, id });
    files.set(file, JSON.stringify(data));
  }
  files.set('release.json', JSON.stringify({ schemaVersion: 1, include }));
  return files;
}
function edit(files, file, mutate) {
  const doc = JSON.parse(files.get(file));
  mutate(doc);
  files.set(file, JSON.stringify(doc));
}
function invalid(name, file, mutate, diagnostic) {
  test(name, () => {
    const files = sample();
    edit(files, file, mutate);
    assert.throws(() => compile(files), error => {
      assert.ok(error.message.startsWith(file + ' | '), error.message);
      assert.match(error.message, diagnostic);
      return true;
    });
  });
}
const skills = 'skills.json';
const activities = 'activities.json';
const places = 'world/places.json';

test('location → offering → activity → skill resolves through a read-only catalog', () => {
  const code = bundle(compile(sample()));
  const catalog = runInNewContext(runtime + '\n' + code + 'SemitaeContent');
  assert.equal(catalog.size, 7);
  const yard = catalog.get('location', 'exampleYard');
  const offering = yard.data.offerings[0];
  const activity = catalog.get(offering.activity.type, offering.activity.id);
  const contribution = activity.data.contributions[0];
  assert.equal(catalog.get(contribution.skill.type, contribution.skill.id).data.discoveryThreshold, 100);
  assert.equal(contribution.experience, 0);
  assert.equal(contribution.discovery, 2);
  assert.throws(() => { contribution.discovery = 999; }, TypeError);
  catalog.list('location').pop();
  assert.equal(catalog.list('location').length, 2);
  assert.equal(catalog.get('skill', 'exampleYard'), undefined);
});

test('source paths, traversal, property order, definition order and line endings never affect bytes', () => {
  const files = sample();
  const expected = bundle(compile(files));
  edit(files, places, doc => doc.definitions.reverse());
  edit(files, 'release.json', doc => doc.include.reverse());
  const moved = new Map();
  for (const [file, text] of [...files].reverse()) {
    const doc = JSON.parse(text);
    const reversed = JSON.stringify(doc, (_, obj) =>
      obj && typeof obj === 'object' && !Array.isArray(obj)
        ? Object.fromEntries(Object.entries(obj).reverse()) : obj, 2);
    moved.set(file === places ? 'other/renamed.json' : file, reversed.replaceAll('\n', '\r\n'));
  }
  assert.equal(bundle(compile(moved)), expected);
  assert.equal(bundle(compile(files)), expected);
});

test('data containing punctuation and script text remains literal', () => {
  const files = sample();
  const name = 'A "name" </script> 京都';
  edit(files, skills, doc => { doc.definitions[0].name = name; });
  const script = bundle(compile(files));
  assert.ok(!script.includes('</script>'));
  assert.equal(runInNewContext(runtime + '\n' + script + 'SemitaeContent.get("skill","exampleSkill").name'), name);
});

test('same ID in different domains is unambiguous', () => {
  const files = sample();
  edit(files, skills, doc => { doc.definitions[0].id = 'exampleTown'; });
  edit(files, activities, doc => { doc.definitions[0].data.contributions[0].skill.id = 'exampleTown'; });
  edit(files, 'release.json', doc => { doc.include.find(r => r.type === 'skill').id = 'exampleTown'; });
  assert.equal(compile(files).filter(r => r.id === 'exampleTown').length, 2);
});

test('syntax errors give a file, location and failure reason', () => {
  for (const text of ['', '{"type":', '{"a":1,}', '/*comment*/ {}', 'null null']) {
    const files = sample();
    files.set(skills, text);
    assert.throws(() => compile(files), /skills.json .* at line \d+, column \d+/);
  }
});

test('duplicate JSON keys cannot silently replace a balance value', () => {
  const files = sample();
  files.set(skills, files.get(skills).replace('"discoveryThreshold":100', '"discoveryThreshold":100,"discoveryThreshold":50'));
  assert.throws(() => compile(files), /skills.json .*exampleSkill .*data\/discoveryThreshold .*Duplicate property/);
});

test('missing JSON value locates the authored field and skill', () => {
  const files = sample();
  files.set(skills, files.get(skills).replace(':100', ': '));
  assert.throws(() => compile(files), /skills.json .*exampleSkill .*data\/discoveryThreshold .*Value Expected at line/);
});

invalid('unsupported module version', skills, m => { m.schemaVersion = 2; }, /module .*schemaVersion .*constant/);
invalid('missing readiness', skills, m => { delete m.definitions[0].status; }, /skill:exampleSkill .*\/status .*required/);
invalid('unknown domain', skills, m => { m.type = 'spells'; }, /module .*\/type .*allowed/);
invalid('invalid ID', skills, m => { m.definitions[0].id = 'Bad ID'; }, /skill:Bad ID .*\/id .*pattern/);
invalid('unknown property', skills, m => { m.definitions[0].data.typo = 1; }, /skill:exampleSkill .*data\/typo .*additional/);
invalid('numeric strings are never coerced', skills, m => { m.definitions[0].data.discoveryThreshold = '5'; },
  /skill:exampleSkill .*discoveryThreshold .*number/);
invalid('zero duration', activities, m => { m.definitions[0].data.durationSeconds = 0; },
  /activity:exampleActivity .*durationSeconds .*must be > 0/);
invalid('negative cost', activities, m => { m.definitions[0].data.staminaCost = -1; }, /staminaCost .*must be >= 0/);
invalid('no implicit XP from discovery', activities, m => { delete m.definitions[0].data.contributions[0].experience; },
  /activity:exampleActivity .*contributions\/0\/experience .*required/);
invalid('duplicate definition', skills, m => m.definitions.push(m.definitions[0]), /skill:exampleSkill .*1\/id .*Duplicate ID/);
invalid('unresolved skill', activities, m => { m.definitions[0].data.contributions[0].skill.id = 'missing'; },
  /activity:exampleActivity .*skill\/id .*Unknown reference skill:missing/);
invalid('wrong domain even for a valid target', places, m => {
  m.definitions[1].data.offerings[0].activity = { type: 'skill', id: 'exampleSkill' };
}, /location:exampleYard .*activity\/type .*Expected activity/);
invalid('duplicate contribution', activities, m => {
  const contributions = m.definitions[0].data.contributions;
  contributions.push(contributions[0]);
}, /contributions\/1\/skill\/id .*Duplicate contribution/);
invalid('duplicate offering ID', places, m => {
  m.definitions[0].data.offerings.push(m.definitions[1].data.offerings[0]);
}, /offerings\/0\/id .*Duplicate offering/);
invalid('broken parent', places, m => { m.definitions[1].data.parent.id = 'missing'; }, /parent\/id .*Unknown reference/);
invalid('containment cycle', places, m => {
  m.definitions[0].data.parent = { type: 'location', id: 'exampleYard' };
}, /parent\/id .*Containment cycle/);

for (const purpose of ['demonstration', 'synthetic']) {
  invalid(purpose + ' cannot ship even with active status and explicit inclusion', skills,
    m => { m.purpose = purpose; }, /purpose .*Excluded from production/);
}
for (const status of ['draft', 'approved']) {
  test(status + ' is excluded and cannot be promoted by the release list', () => {
    const files = sample();
    edit(files, places, m => { m.definitions[1].status = status; });
    assert.throws(() => compile(files), /release.json .*location:exampleYard .*Cannot publish/);
    edit(files, 'release.json', m => { m.include = m.include.filter(r => r.id !== 'exampleYard'); });
    assert.ok(!bundle(compile(files)).includes('exampleYard'));
    edit(files, skills, m => { m.definitions[0].status = status; });
    assert.throws(() => compile(files), /activities.json .*skill\/id .*expected active/);
  });
}
test('unlisted active record', () => {
  const files = sample();
  edit(files, 'release.json', m => { m.include = []; });
  assert.throws(() => compile(files), /activities.json .*activity:exampleActivity .*status .*missing from release/);
});
invalid('unknown release entry', 'release.json', m => { m.include[0].id = 'ghost'; }, /include\/0 .*Unknown release/);
invalid('duplicate release entry', 'release.json', m => m.include.push(m.include[0]), /Duplicate release/);
test('production bundle matches reviewed inputs and excludes fixture data', () => {
  const data = compile(readSources(path('content')));
  const code = readFileSync(path('js/generated/content.bundle.js'), 'utf8');
  assert.equal(code, bundle(data));
  assert.ok(data.length > 0);
  assert.equal(data.filter(r => r.type === 'skill').length, 53);
  assert.ok(!data.some(r => r.id.startsWith('example')));
  assert.equal(data.filter(r => r.type === 'activity').length, 141);
  assert.equal(data.filter(r => r.type === 'location').length, 29);
});

test('CLI rebuilds reproducibly, refuses stale bundles and preserves output on failure', t => {
  // Use the actual CLI with an ephemeral project root under tests so npm
  // dependencies resolve without allowing arbitrary production input paths.
  const root = mkdtempSync(path('tests/content-run-'));
  t.after(() => {
    if (dirname(root) === path('tests')) rmSync(root, { recursive: true, force: true });
  });
  for (const file of ['tools/compiler.mjs', 'tools/content.mjs', 'tools/registries.mjs', 'tools/stage-pages.mjs', 'schemas/content.schema.json']) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    copyFileSync(path(file), join(root, file));
  }
  for (const [file, text] of sample()) {
    const target = join(root, 'content', file);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, text);
  }
  const output = join(root, 'js/generated/content.bundle.js');
  function cli(mode, status = 0) {
    const args = mode === 'stage' ? ['tools/stage-pages.mjs'] : ['tools/content.mjs', mode];
    const result = spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8' });
    assert.equal(result.status, status, result.stderr);
    return result.stderr;
  }
  cli('validate');
  cli('build');
  const first = readFileSync(output);
  cli('build');
  assert.deepEqual(readFileSync(output), first);
  cli('check');
  writeFileSync(output, 'stale');
  assert.match(cli('check', 1), /differs from source/);
  assert.match(cli('stage', 1), /stale content bundle/);
  cli('build');
  writeFileSync(join(root, 'content', activities), sample().get(activities).replace('exampleSkill', 'missing'));
  assert.match(cli('build', 1), /activities.json .*activity:exampleActivity .*skill\/id .*Unknown reference/);
  assert.deepEqual(readFileSync(output), first);
  assert.match(cli('check', 1), /Unknown reference skill:missing/);
  assert.match(cli('stage', 1), /Unknown reference skill:missing/);
  assert.ok(!existsSync(join(root, '_site')));

  // Restore the activity but leave a dangling registry reference. The old
  // bundle still matches the last valid build and cannot authorise staging.
  writeFileSync(join(root, 'content', activities), sample().get(activities));
  writeFileSync(join(root, 'content', skills), sample().get(skills).replace('exampleClass', 'missingClass'));
  assert.match(cli('build', 1), /Unknown reference classification:missingClass/);
  assert.match(cli('stage', 1), /Unknown reference classification:missingClass/);
  assert.deepEqual(readFileSync(output), first);
  assert.ok(!existsSync(join(root, '_site')));

  writeFileSync(join(root, 'content', skills), sample().get(skills));
  mkdirSync(join(root, 'docs'));
  writeFileSync(join(root, 'index.html'), '<main>Test</main>');
  writeFileSync(join(root, 'docs/principles-of-ascension.html'), '<main>Test</main>');
  writeFileSync(join(root, 'game.html'), '<script src="js/generated/content.bundle.js" defer></script>');
  cli('stage');
  assert.deepEqual(readFileSync(join(root, '_site/js/generated/content.bundle.js')), first);
  assert.ok(!existsSync(join(root, '_site/content')));
});
