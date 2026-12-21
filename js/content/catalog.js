'use strict';

// Append during construction, then expose only a lookup over frozen buckets.
function groupIndex() {
  const groups = new Map();
  const empty = Object.freeze([]);
  return {
    add(key, value) {
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(value);
    },
    finish() {
      for (const group of groups.values()) Object.freeze(group);
      return key => groups.get(key) ?? empty;
    },
  };
}

// Classic deferred scripts also work when game.html is opened directly.
// Keep the index private and expose immutable definition objects.
function createContentCatalog(version, records) {
  if (version !== 1) throw new Error('Unsupported content schema ' + version);
  const index = new Map();
  const primary = groupIndex(), secondary = groupIndex(), tags = groupIndex();
  const effects = groupIndex(), rarities = groupIndex(), contexts = groupIndex();
  const dependents = groupIndex();
  function freeze(value) {
    if (value && typeof value === 'object') {
      for (const child of Object.values(value)) freeze(child);
      Object.freeze(value);
    }
  }
  freeze(records);
  for (const record of records) {
    if (!index.has(record.type)) index.set(record.type, new Map());
    const group = index.get(record.type);
    if (group.has(record.id)) throw new Error('Duplicate content ID ' + record.id);
    group.set(record.id, record);
    const { type, data } = record;
    for (const tag of data.tags ?? []) tags.add(type + ':' + tag, record);
    if (type === 'skill') {
      primary.add(data.classification.primary, record);
      for (const id of data.classification.secondary ?? []) secondary.add(id, record);
      for (const id of data.effects) effects.add(id, record);
      rarities.add(data.rarity, record);
      for (const id of new Set(data.contexts.map(link => link.activityId))) contexts.add(id, record);
    }
    const dependencies = new Set();
    for (const { rule } of contentRequirements(record)) {
      collect(rule);
    }
    function collect(rule) {
      dependencies.add('qualification:' + rule.type);
      if (rule.attribute) dependencies.add('attribute:' + rule.attribute);
      if (rule.activityId) dependencies.add('activity:' + rule.activityId);
      for (const key of ['skillId', 'inputId', 'resultId']) {
        if (rule[key]) dependencies.add('skill:' + rule[key]);
      }
      rule.rules?.forEach(collect);
    }
    for (const key of dependencies) dependents.add(key, record);
  }
  const tagged = tags.finish(), requiring = dependents.finish();
  return Object.freeze({
    schemaVersion: version,
    size: records.length,
    get(type, id) { return index.get(type)?.get(id); },
    list(type) { return Array.from(index.get(type)?.values() ?? []); },
    byPrimary: primary.finish(),
    bySecondary: secondary.finish(),
    byTag: (type, tag) => tagged(type + ':' + tag),
    byEffect: effects.finish(),
    byRarity: rarities.finish(),
    contextualSkills: contexts.finish(),
    requiredBy: (type, id) => requiring(type + ':' + id),
  });
}

// Paths are relative to the definition. Source file positions stay build-side.
function* contentRequirements({ data }) {
  function* learningRules(entries, path) {
    for (const [i, entry] of (entries ?? []).entries()) {
      if (entry.learning) yield { path: path + '/' + i + '/learning', rule: entry.learning };
    }
  }
  yield* learningRules(data.contributions, '/data/contributions');
  for (const [i, o] of (data.offerings ?? []).entries()) {
    yield* learningRules(o.overrides?.contributions, '/data/offerings/' + i + '/overrides/contributions');
  }
  if (data.requirement) yield { path: '/data/requirement', rule: data.requirement };
  for (const [level, paths] of Object.entries(data.insights ?? {})) {
    for (const [i, insight] of paths.entries()) {
      const path = '/data/insights/' + level + '/' + i;
      yield { path: path + '/rule', rule: insight.rule };
      if (insight.hintRule) yield { path: path + '/hintRule', rule: insight.hintRule };
    }
  }
  for (const [i, option] of (data.refinements ?? []).entries()) {
    for (const [level, rule] of Object.entries(option.requirements ?? {})) {
      yield { path: '/data/refinements/' + i + '/requirements/' + level, rule };
    }
  }
}
