import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { bundle, compile, readSources } from './compiler.mjs';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');

// Local inspection only. Source coordinates never enter the published bundle.
// Evaluate all branches for explanation, even if normal play can short circuit.
export function inspectContent(files, type, id, save) {
  const origins = new Map();
  const records = compile(files, origins);
  const scripts = [...read('game.html').matchAll(/script src="(js\/[^"]+)"/g)]
    .map(m => m[1]).filter(f => !['js/game.js', 'js/site.js', 'js/dev-tools.js'].includes(f))
    .map(f => f === 'js/generated/content.bundle.js' ? bundle(records) : read(f));
  const engine = runInNewContext(scripts.join('\n') + `
    const actor = raw === undefined ? createCharacter('Tester') : decodeSave(raw).character;
    if (raw === undefined) {
      initializeSkills(actor);
      initializeGrowth(actor);
      initializeTime(actor);
      initializeBiology(actor);
    }
    ;({ catalog: SemitaeContent, world: WORLD, actor, contentRequirements, evaluateRequirement, requirementValues })
  `, { raw: save, performance, structuredClone });
  const { catalog, world, actor } = engine;
  const offering = type === 'offering' ? world.offering(id) : undefined;
  const record = offering ? world.location(offering.locationId) : catalog.get(type, id);
  if (!record) throw new Error('Unknown active reference ' + type + ':' + id + '. Check the ID and release.json.');
  function describe(r) {
    const key = r.type + ':' + r.id;
    return { key, name: r.name, ...origins.get(key) };
  }
  const subject = describe(record);
  const skill = type === 'skill' ? actor.skills.find(item => item?.id === id) : undefined;
  function trace(rule, path, current = skill) {
    const { rules, ...condition } = rule;
    const passed = engine.evaluateRequirement(actor, rule, current);
    const readValue = engine.requirementValues.get(rule.type);
    return {
      path, condition, passed,
      ...(readValue ? { actual: readValue(actor, rule, current) ?? null } : {}),
      ...(rules ? { branches: rules.map((child, i) => trace(child, path + '/rules/' + i, current)) } : {}),
    };
  }
  function conditions(r) {
    return [...engine.contentRequirements(r)].map(({ rule, path }) => {
      const match = path.match(/\/(?:insights|requirements)\/(50|75)(?:\/|$)/);
      const current = match && skill?.breakthrough?.level !== Number(match[1]) ? null : skill;
      return trace(rule, describe(r).prefix + path, current);
    });
  }
  const report = {
    subject, character: save === undefined ? 'fresh Growth character' : 'provided local save',
    conditions: conditions(record),
    requiredBy: catalog.requiredBy(type, id).map(describe),
  };
  function local(o) {
    const place = world.location(o.locationId);
    const index = place.data.offerings.findIndex(item => item.id === o.offeringId);
    return { offeringId: o.offeringId, location: describe(place), activity: describe(catalog.get('activity', o.id)),
      path: describe(place).prefix + '/data/offerings/' + index,
      discovery: o.discovery, experience: o.experience, duration: o.duration, staminaCost: o.staminaCost };
  }
  if (offering) {
    report.offering = local(offering);
    report.activityConditions = conditions(catalog.get('activity', offering.id));
  }
  if (type === 'classification') {
    report.primary = catalog.byPrimary(id).map(describe);
    report.secondary = catalog.bySecondary(id).map(describe);
  }
  if (type === 'tag') {
    report.tagged = ['skill', 'activity', 'location'].flatMap(kind => catalog.byTag(kind, id).map(describe));
  }
  if (type === 'effect') report.skills = catalog.byEffect(id).map(describe);
  if (type === 'rarity') report.skills = catalog.byRarity(id).map(describe);
  if (type === 'location') {
    const parent = record.data.parent;
    report.parent = parent ? describe(world.location(parent.id)) : null;
    report.children = world.children(id).map(describe);
    report.offerings = world.offeringsAt(id).map(local);
  }
  if (type === 'skill') {
    report.classification = record.data.classification;
    report.tags = record.data.tags ?? [];
    report.effects = record.data.effects;
    report.activities = world.activitiesForSkill(id).map(describe);
    report.contexts = record.data.contexts;
    report.offerings = world.offeringsForSkill(id).map(local);
    const rarity = catalog.get('rarity', record.data.rarity);
    report.dedication = Object.entries(rarity.data.dedication ?? {}).map(([level, min]) => ({
      source: describe(rarity), level,
      ...trace({ type: 'dedication', min }, describe(rarity).prefix + '/data/dedication/' + level,
        skill?.breakthrough?.level === Number(level) ? skill : null),
    }));
  }
  if (type === 'activity') {
    report.skills = world.skillsForActivity(id).map(describe);
    report.contextualSkills = catalog.contextualSkills(id).map(describe);
    report.offerings = world.offeringsForActivity(id).map(local);
  }
  return report;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const [type, id, saveFile] = process.argv.slice(2);
    if (!id || process.argv.length > 5) throw new Error('Usage: node tools/diagnostics.mjs TYPE ID [local-save.json]');
    const files = readSources(fileURLToPath(new URL('content/', root)));
    const report = inspectContent(files, type, id, saveFile ? readFileSync(saveFile, 'utf8') : undefined);
    console.log(JSON.stringify(report, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
