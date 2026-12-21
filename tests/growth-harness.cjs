'use strict';

const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const assert = require('node:assert/strict');
const baseline = require('./growth-baseline.json');

const read = name => readFileSync(join(__dirname, '..', name), 'utf8');
const scripts = [...read('game.html').matchAll(/script src="(js\/[^"]+)"/g)]
  .map(match => match[1]).filter(name => !['js/game.js', 'js/site.js'].includes(name));

// A fresh VM isolates session globals and the simulated clock for each case.
// Install the visibility stub after loading the non-DOM game scripts.
const setup = `
globalThis.document = { hidden: false };
function fixture(ids = []) {
  const c = createCharacter('Tester');
  initializeTime(c);
  initializeSkills(c);
  initializeGrowth(c);
  initializeBiology(c);
  for (const id of ids) assert.ok(acquireSkill(c, id), id);
  return c;
}
function tick(c, realSeconds) {
  clock.ms += realSeconds * 1000;
  updateSimulation(c);
}
`;

function close(actual, expected, label = '') {
  assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) <= 1e-9,
    `${label}: expected ${expected}, got ${actual}`);
}

function run(scenario, input, testBundle) {
  const source = scripts.map(name => name === 'js/generated/content.bundle.js' && testBundle
    ? testBundle : read(name)).join('\n') + setup;
  const clock = { ms: 0 };
  return runInNewContext(source + '\n(' + scenario.toString() + ')(input)', {
    clock, performance: { now: () => clock.ms }, assert, close, structuredClone,
    ref: structuredClone(baseline), input,
  });
}
// Freeze the original numerical oracle while exercising today's engine.
const foundations = read('tests/fixtures/foundations.bundle.js');
const runFoundations = (scenario, input) => run(scenario, input, foundations);
module.exports = { baseline, run, runFoundations };
