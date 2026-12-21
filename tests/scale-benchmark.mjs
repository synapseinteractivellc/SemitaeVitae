import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import os from 'node:os';
import { compile, bundle } from '../tools/compiler.mjs';
import { syntheticSources, workloads, inventory } from './scale-workloads.mjs';
import { openSample } from './browser-sample.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });

function median(rows) {
  return Object.fromEntries(Object.keys(rows[0]).map(key => {
    const sorted = rows.map(row => row[key]).sort((a, b) => a - b);
    return [key, sorted[Math.floor(rows.length / 2)]];
  }));
}

// Runs inside an isolated game page. Timed loops count completed work and
// force layout. The real game timer cannot interleave with this synchronous task.
function measureGame() {
  const now = performance.now.bind(performance);
  const bytes = text => new TextEncoder().encode(text).byteLength;
  const cat = SemitaeContent;
  const growth = cat.list('skill').filter(r => !r.id.startsWith('synthetic')).map(r => r.id);
  const activities = cat.list('activity').filter(r => r.id.startsWith('synthetic'));
  const rules = ['skill','activity','location'].flatMap(type => cat.list(type)).flatMap(record => [...contentRequirements(record)].map(q => q.rule));
  const metrics = {};
  for (const key of ['catalog', 'world', 'skills']) {
    metrics[key + 'Ms'] = performance.getEntriesByName(key, 'measure')[0].duration;
  }
  metrics.initMs = metrics.catalogMs + metrics.worldMs + metrics.skillsMs;
  let checksum = 0;
  function time(name, times, fn) {
    fn(0);
    const start = now();
    for (let i = 0; i < times; i++) checksum += fn(i);
    metrics[name] = (now() - start) / times;
  }
  function ready() {
    const c = createCharacter('Tester');
    initializeSkills(c);
    initializeGrowth(c);
    initializeTime(c);
    initializeBiology(c);
    // Keep ten filled slots including every running contributor to avoid discovery pauses.
    for (const id of ['basicSwordsmanship', 'unarmedCombat', 'footwork', 'running', 'exercise',
      'scavenge', 'observation', 'meditation', 'concentration', 'breathing']) {
      if (!acquireSkill(c, id)) throw Error('Benchmark skill unavailable: ' + id);
    }
    c.timeBank = 86400;
    return c;
  }
  const c = ready();
  const syntheticCount = cat.list('skill').length - growth.length;
  const lookup = Array.from({ length: activities.length }, (_, i) => {
    const local = WORLD.offeringsForActivity(activities[i].id)[0];
    return [activities[i].id, local.locationId, local.offeringId, 'syntheticSkill' + (i % syntheticCount)];
  });
  time('lookupBatchMs', 10, () => {
    let hits = 0;
    for (let i = 0; i < 10000; i++) {
      const [a, p, o, s] = lookup[i % lookup.length];
      hits += Number(!!cat.get('skill', s)) + cat.byPrimary('physical').length +
        cat.bySecondary('survival').length + cat.byTag('skill', 'movement').length +
        WORLD.activitiesAt(p).length + WORLD.skillsForActivity(a).length +
        WORLD.activitiesForSkill(s).length + WORLD.children('gwendon').length +
        WORLD.skillsForOffering(o).length + WORLD.offeringsForSkill(s).length;
    }
    return hits;
  });
  time('qualificationPassMs', 20, () => {
    let passed = 0;
    for (const rule of rules) passed += Number(evaluateRequirement(c, rule));
    return passed;
  });
  function simulate(speed) {
    applySession(null);
    growthToasts.length = 0;
    const actor = ready();
    actor.devView = true;
    let clock = 0;
    performance.now = () => clock;
    try {
      if (!startAction(actor, 'running') || !setTimeSpeed(actor, speed)) throw Error('Simulation setup failed');
      const start = now();
      for (let i = 0; i < 600; i++) {
        clock += 100;
        updateSimulation(actor);
      }
      const elapsed = now() - start;
      if (actor.elapsedWorldTime !== speed * 600 || actor.actionStatistics.running.completedCycles !== (speed === 1 ? 5 : 286) ||
          (speed === 100 && (actor.actionStatistics.resting.completedCycles !== 428 ||
            Math.abs(actor.timeBank - 80460) > 1e-6 || actor.skills.find(s => s.id === 'running').level !== 10))) {
        throw Error('Simulation differed from Growth');
      }
      return elapsed;
    } finally { delete performance.now; }
  }
  for (const speed of [1, 100]) {
    simulate(speed);
    metrics['simulation' + speed + 'Ms'] = Array.from({ length: 5 }, () => simulate(speed)).sort((a,b) => a-b)[2];
  }
  applySession(null);
  character = c;
  setTimeSpeed(c, 0);
  devSetSkillLevel(c, c.skills[0], 50);
  devSetDedication(c.skills[0], 600);
  document.getElementById('creation').hidden = true;
  document.getElementById('game').hidden = false;
  const height = () => document.getElementById('content').offsetHeight;
  time('skillRenderMs', 25, () => { renderTab('Skills'); return height(); });
  metrics.cards = document.querySelectorAll('details[data-skill]').length;
  time('siteRenderMs', 25, () => { renderLocation('syntheticPlace0'); return height(); });
  metrics.buttons = document.querySelectorAll('[data-offering]').length;
  metrics.saveBytes = bytes(encodeSave(c, 1700000000000));
  for (const place of cat.list('location')) {
    if (place.id.startsWith('synthetic')) renderLocation(place.id);
  }
  renderLocation('syntheticPlace0');
  metrics.browsedBytes = bytes(encodeSave(c, 1700000000000));
  if (metrics.saveBytes !== metrics.browsedBytes) throw Error('Browsing changed save size');
  for (const { id } of activities) {
    getActionStatistics(c, id).totalWorldSeconds = 1;
    c.elapsedWorldTime++;
    processSkillDiscovery(c, id, 1);
  }
  metrics.exploredBytes = bytes(encodeSave(c, 1700000000000));
  if (!checksum || !height() || metrics.cards !== 10 || !metrics.buttons) throw Error('Missing measured output');
  character = null;
  return { metrics, qualificationCount: rules.length };
}

async function runPage(body, counts) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  try {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const session = await page.context().newCDPSession(page);
    async function heap() {
      await session.send('HeapProfiler.collectGarbage');
      return (await session.send('Runtime.getHeapUsage')).usedSize;
    }
    const baseline = await heap();
    await openSample(page, body, true);
    const retainedBytes = await heap() - baseline;
    const { metrics, qualificationCount } = await page.evaluate(measureGame);
    assert.equal(qualificationCount, counts.qualifications);
    assert.deepEqual(errors, []);
    return { ...metrics, retainedBytes };
  } finally { await page.close(); }
}

try {
  console.log(JSON.stringify({ node: process.version, chrome: browser.version(), platform: os.platform(),
    release: os.release(), arch: process.arch, cpu: os.cpus()[0].model, logical: os.cpus().length,
    ramGiB: Math.round(os.totalmem() / 2 ** 30) }));
  for (const size of Object.keys(workloads)) {
    const files = syntheticSources(size);
    const first = compile(files);
    const counts = inventory(first);
    const body = bundle(first);
    const timings = [];
    for (let i = 0; i < 3; i++) {
      global.gc?.();
      const start = performance.now();
      const records = compile(files);
      const compiled = performance.now();
      const next = bundle(records);
      const end = performance.now();
      assert.equal(next, body);
      timings.push({ validationMs: compiled - start, emitMs: end - compiled, buildMs: end - start });
    }
    const pages = [];
    for (let i = 0; i < 3; i++) pages.push(await runPage(body, counts));
    console.log(JSON.stringify({ size, counts, bytes: Buffer.byteLength(body), ...median(timings), ...median(pages) }));
  }
} finally { await browser.close(); }
