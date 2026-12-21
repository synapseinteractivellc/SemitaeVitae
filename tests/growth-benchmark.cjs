'use strict';
const assert = require('node:assert/strict');
const { performance } = require('node:perf_hooks');
const { runFoundations: run } = require('./growth-harness.cjs');

// Ten owned skills prevent discovery pauses. Simulate one minute of 100x
// play at Growth's 100 ms cadence including exhaustion and automatic rest.
const simulate = run(() => () => {
  stopAction();
  growthToasts.length = 0;
  const c = fixture(Object.keys(ref.skills));
  c.devView = true;
  c.timeBank = 86400;
  c.autoRecovery = true;
  assert.ok(startAction(c, 'running'));
  assert.ok(setTimeSpeed(c, 100));
  for (let frame = 0; frame < 600; frame++) tick(c, .1);
  return {
    worldSeconds: c.elapsedWorldTime,
    bank: c.timeBank,
    laps: c.actionStatistics.running.completedCycles,
    restCycles: c.actionStatistics.resting.completedCycles,
    runningLevel: c.skills.find(s => s.id === 'running').level,
  };
});

const expected = simulate();
assert.equal(expected.worldSeconds, 60000);
assert.ok(Math.abs(expected.bank - 80460) < 1e-6);
assert.equal(expected.laps, 286);
assert.equal(expected.restCycles, 428);
assert.equal(expected.runningLevel, 10);
const timings = [];
for (let i = 0; i < 11; i++) {
  const start = performance.now();
  const result = simulate();
  timings.push(performance.now() - start);
  assert.deepEqual(result, expected);
}
timings.sort((a,b) => a - b);
console.log(process.version, process.platform, process.arch, expected);
console.log('11 runs (ms), min / median / max:', [0, 5, 10].map(i => timings[i].toFixed(2)).join(' / '));
