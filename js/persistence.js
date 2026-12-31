'use strict';

// The storage slot and schema are independent of the public game version.
const SAVE_KEY = 'semitae-vitae.foundations.v2';
const SAVE_SCHEMA = 2;
const PREVIOUS_SAVE_KEY = 'semitae-vitae.growth.v1';
const CHARACTER_FIELDS = [
  'examinations', 'manaThreshold', 'focusThreshold', 'selections', 'inventory', 'name', 'age', 'race', 'raceTier', 'raceLevel', 'class', 'locationId',
  'attributes', 'attributeSources', 'resources', 'freePoints', 'skills',
  'discoveryProgress', 'declinedSkills', 'pendingDiscoveries', 'pendingRefinements',
  'discoveredRefinements', 'elapsedWorldTime', 'timeBank', 'manualPause', 'devView',
  'fatigue', 'wellRested', 'sleepHistory', 'autoRecovery', 'recoveryThreshold',
  'recoveryActivity', 'autoSleep', 'sleepThreshold', 'sleepMode',
];

function validName(name) {
  return typeof name === 'string' && name.length >= 1 && name.length <= 32
    && /^[\p{L}\p{M}][\p{L}\p{M} '\-]*$/u.test(name);
}

// Freeze only the numbers agreed at cycle start. A bonus can expire, or a
// discovery can change the character's skills, before the cycle finishes.
function captureCycle(session) {
  if (!session) return null;
  const { id, offeringId, elapsed, completedCycles, profile } = session;
  const { duration, staminaCost, recoveryRate, training } = profile;
  return { id, offeringId, elapsed, completedCycles, duration, staminaCost, recoveryRate, training,
    manaCost: profile.manaCost, focusCost: profile.focusCost, focusRecovery: profile.focusRecovery,
    itemId: session.itemId ?? null, recovering: session.recovering ?? null,
    attributeTraining: profile.attributeTraining ?? 0, successChance: profile.successChance };
}

function captureSession() {
  const sleeping = activeAction?.id === 'sleeping';
  return {
    active: captureCycle(sleeping ? beforeSleep.active : activeAction),
    suspended: captureCycle(sleeping ? beforeSleep.suspended : suspendedAction),
    sleep: sleeping ? { elapsed: activeAction.elapsed, duration: activeAction.profile.duration } : null,
    status: actionStatus,
  };
}

function encodeSave(c, savedAt) {
  requireSave(saveObject(c.inventory), 'inventory');
  const { lastSavedAt, skillHistory, actionStatistics, firstSteps = null, skillEvents,
    history, systemLog, skillOrder, recentItems, ...state } = c;
  const snapshot = {
    schema: SAVE_SCHEMA, savedAt, state,
    accomplishments: { skillHistory, actionStatistics, firstSteps, skillEvents },
    presentation: { journal: history, systemLog, skillOrder: orderedSkillIds(c), recentItems },
    session: captureSession(),
  };
  const raw = JSON.stringify(snapshot, function (key, value) {
    if (key === 'choice' && this.refinementId) return undefined;
    if (typeof value === 'number' && !Number.isFinite(value)) throw new Error('Invalid number in ' + key);
    return value;
  });
  // The same checks guard writes and reads. Never replace a good save with
  // a partial character, an unresolved reference or an invalid session.
  decodeSave(raw);
  return raw;
}

function requireSave(ok, field) {
  if (!ok) throw new Error('Invalid save field: ' + field);
}
function saveObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
function exactFields(value, keys, label) {
  requireSave(saveObject(value) && Object.keys(value).length === keys.length &&
    keys.every(key => Object.hasOwn(value, key)), label);
}
function saveNumber(value, max = Number.MAX_SAFE_INTEGER) {
  return Number.isFinite(value) && value >= 0 && value <= max;
}
function saveCount(value, max) {
  return Number.isSafeInteger(value) && saveNumber(value, max);
}
function uniqueList(list) {
  return Array.isArray(list) && new Set(list).size === list.length;
}
function saveMap(map, field, check) {
  requireSave(saveObject(map), field);
  for (const [id, value] of Object.entries(map)) requireSave(check(id, value), field + '.' + id);
}
function knownSkill(id) {
  return typeof id === 'string' && Object.hasOwn(SKILLS, id);
}
function knownActivity(id) {
  return typeof id === 'string' && Object.hasOwn(ACTIONS, id);
}

function restoreCycle(data) {
  if (data === null) return null;
  // Working Village cycles predate random gathering. They were all guaranteed.
  if (saveObject(data) && !Object.hasOwn(data, 'successChance')) data.successChance = null;
  exactFields(data, ['id', 'offeringId', 'elapsed', 'completedCycles', 'duration',
    'staminaCost', 'recoveryRate', 'training', 'attributeTraining', 'successChance',
    'manaCost', 'focusCost', 'focusRecovery', 'itemId', 'recovering'], 'cycle');
  const { id, offeringId, elapsed, completedCycles, duration, staminaCost, recoveryRate, training } = data;
  const offering = WORLD.offering(offeringId);
  requireSave(offering && offering.id === id, 'cycle.offeringId');
  const { manaCost, focusCost, focusRecovery, itemId, recovering } = data;
  requireSave(saveNumber(manaCost, offering.manaCost) && (!offering.manaCost || manaCost > 0) &&
    saveNumber(focusCost, offering.focusCost) && (!offering.focusCost || focusCost > 0) &&
    saveNumber(focusRecovery) && focusRecovery >= 1, 'cycle.resources');
  requireSave(id === 'examineItem' ? !!SemitaeContent.get('item', itemId) : itemId === null, 'cycle.itemId');
  requireSave(recovering === null || (uniqueList(recovering) && recovering.length &&
    recovering.every(k => RECOVERY_ORDER.includes(k))), 'cycle.recovering');
  requireSave(offering.successChance === undefined ? data.successChance === null :
    saveNumber(data.successChance, 1) && data.successChance >= offering.successChance, 'cycle.successChance');
  requireSave(saveNumber(duration, offering.duration) && duration > RESOURCE_EPSILON &&
    saveNumber(elapsed) && elapsed < duration && saveCount(completedCycles) &&
    saveNumber(staminaCost, offering.staminaCost) && saveNumber(recoveryRate) && recoveryRate > 0 &&
    saveNumber(training) && saveNumber(data.attributeTraining), 'cycle');
  return { id, offeringId, elapsed, completedCycles,
    ...(itemId ? { itemId } : {}), ...(recovering ? { recovering } : {}),
    profile: { ...offering, manaCost, focusCost, focusRecovery, successChance: data.successChance, duration, staminaCost, recoveryRate, training, attributeTraining: data.attributeTraining } };
}

function decodeSession(session, c) {
  exactFields(session, ['active', 'suspended', 'sleep', 'status'], 'session');
  requireSave(typeof session.status === 'string', 'session.status');
  const job = session.suspended ?? session.active;
  const oldForge = job && !Object.hasOwn(job, 'successChance') &&
    ['forgeIronDagger', 'forgeIronSword'].includes(job.id);
  let active = restoreCycle(session.active);
  let suspended = restoreCycle(session.suspended);
  requireSave(!active?.recovering, 'session.active.recovering');
  if (suspended) {
    const recoveryIds = ['resting', 'meditation', 'manaRecovery'];
    requireSave(recoveryIds.includes(active?.id) && !recoveryIds.includes(suspended.id) &&
      suspended.recovering && suspended.elapsed === 0, 'session.suspended');
  }
  const { sleep } = session;
  let status = session.status;
  // A pre-update weapon order cannot spend a handle the player never owned.
  if (oldForge && !c.inventory.toolHandle) {
    const order = suspended ?? active;
    requireSave(!productionBlock(c, { inputs: order.profile.inputs.filter(i => i.item !== 'toolHandle') }),
      'cycle.inventory');
    status = order.profile.name + ' stopped. A Tool Handle is now required. No ingots were spent.';
    addSystemLog(c, status);
    if (suspended) suspended = null;
    else active = null;
  }
  for (const cycle of [active, suspended]) {
    if (cycle?.itemId) requireSave(c.inventory[cycle.itemId] > 0, 'cycle.itemId');
    if (cycle) requireSave(!productionBlock(c, cycle.profile), 'cycle.inventory');
  }
  if (sleep === null) return { active, suspended, before: null, status };
  exactFields(sleep, ['duration', 'elapsed'], 'session.sleep');
  requireSave(saveObject(sleep) && saveNumber(sleep.duration, sleepCap(c)) &&
    saveNumber(sleep.elapsed, c.elapsedWorldTime) && sleep.elapsed < sleep.duration, 'session.sleep');
  return { active: sleepSession(sleep.duration, sleep.elapsed), suspended: null,
    before: { active, suspended }, status };
}

function applySession(session) {
  activeAction = session?.active ?? null;
  suspendedAction = session?.suspended ?? null;
  beforeSleep = session?.before ?? null;
  actionStatus = session?.status ?? '';
}

function validateDevelopment(c, archive) {
  const time = value => saveNumber(value, c.elapsedWorldTime);
  const level = n => saveCount(n, 100) && n > 0;
  function refinements(id, records, historical = false) {
    requireSave(Array.isArray(records), id + '.refinements');
    const seen = new Set();
    for (const item of records) {
      requireSave(saveObject(item) && [50, 75].includes(item.level), id + '.gate');
      const option = refinementDefinitions(id).find(o => o.id === item.refinementId);
      const key = historical ? item.level + '/' + item.refinementId : item.level;
      requireSave(option && !seen.has(key), id + '.refinementId');
      seen.add(key);
      item.choice = option.name;
    }
  }
  function ancestry(items) {
    return Array.isArray(items) && items.every(item => saveObject(item) && knownSkill(item.id));
  }
  function gate(g) {
    return saveObject(g) && [50, 75].includes(g.level) && time(g.reachedAt) &&
      saveNumber(g.effort) && typeof g.announced === 'boolean';
  }
  saveMap(archive.skillHistory, 'skillHistory', (id, entry) => {
    if (!knownSkill(id) || !saveObject(entry) || !level(entry.highestLevel)) return false;
    refinements(id, entry.refinements, true);
    if (!entry.refinements.every(r => time(r.worldTime) && r.level <= entry.highestLevel)) return false;
    if (entry.highestLevel < 100) return !Object.hasOwn(entry, 'mastery');
    const m = entry.mastery;
    if (!saveObject(m) || m.skillId !== id || !RARITY_PROFILES.has(m.rarity) ||
        !time(m.worldTime) || !saveCount(m.age) || !ancestry(m.ancestry)) return false;
    refinements(id, m.refinements);
    return m.refinements.every(r => saveNumber(r.worldTime, m.worldTime) &&
      matchesRefinement(entry.refinements, { choice: r.refinementId, level: r.level }));
  });

  requireSave(Array.isArray(c.skills) && c.skills.length === 10, 'slots');
  const owned = new Set();
  for (const skill of c.skills) {
    if (skill === null) continue;
    requireSave(saveObject(skill) && knownSkill(skill.id) && !owned.has(skill.id), 'skill.id');
    requireSave(Object.keys(skill).every(key => ['id', 'level', 'experience', 'acquiredAt', 'ancestry',
      'familiarity', 'refinements', 'breakthrough', 'breakthroughHistory'].includes(key)), 'skill fields');
    const { id, breakthrough } = skill;
    owned.add(id);
    const record = archive.skillHistory[id];
    requireSave(record && level(skill.level) && skill.level <= record.highestLevel &&
      time(skill.acquiredAt) && ancestry(skill.ancestry) && saveNumber(skill.experience) &&
      skill.experience < skillXPRequired(skill.level) && (skill.level < 100 || skill.experience === 0), id);
    saveMap(skill.familiarity, id + '.familiarity', (key, value) => knownActivity(key) && saveNumber(value));
    refinements(id, skill.refinements);
    for (const r of skill.refinements) {
      requireSave(r.level <= skill.level && time(r.worldTime) &&
        matchesRefinement(record.refinements, { choice: r.refinementId, level: r.level }), id + '.refinements');
    }
    const pending = [50, 75].includes(skill.level) && !skill.refinements.some(r => r.level === skill.level);
    requireSave(pending ? gate(breakthrough) && breakthrough.level === skill.level && skill.experience === 0
      : breakthrough === undefined, id + '.breakthrough');
    if (skill.breakthroughHistory !== undefined || skill.refinements.length) {
      refinements(id, skill.breakthroughHistory);
      requireSave(skill.breakthroughHistory.length === skill.refinements.length, id + '.breakthroughHistory');
      for (const g of skill.breakthroughHistory) {
        requireSave(gate(g) && time(g.resolvedAt) && g.resolvedAt >= g.reachedAt &&
          uniqueList(g.paths) && g.paths.length && g.paths.every(p => typeof p === 'string') &&
          skill.refinements.some(r => r.level === g.level && r.worldTime === g.resolvedAt &&
            r.refinementId === g.refinementId), id + '.breakthroughHistory');
      }
    }
  }
  const unowned = id => knownSkill(id) && !owned.has(id);
  requireSave(uniqueList(c.pendingDiscoveries) && c.pendingDiscoveries.every(unowned), 'pendingDiscoveries');
  requireSave(uniqueList(c.pendingRefinements) && c.pendingRefinements.every(id => owned.has(id)), 'pendingRefinements');
  saveMap(c.discoveryProgress, 'discoveryProgress', (id, n) => unowned(id) && saveNumber(n));
  saveMap(c.declinedSkills, 'declinedSkills', (id, d) => unowned(id) && saveObject(d) &&
    saveCount(d.timesDeclined) && d.timesDeclined > 0 && time(d.lastDeclinedAt) &&
    saveNumber(d.firstDeclinedAt, d.lastDeclinedAt) && typeof d.rediscoveryEnabled === 'boolean');
  saveMap(c.discoveredRefinements, 'discoveredRefinements', (id, ids) => knownSkill(id) && uniqueList(ids) &&
    ids.every(key => REFINEMENTS[id].some(option => option.exceptional && option.id === key)));
}

function validateCharacter(c) {
  exactFields(c, CHARACTER_FIELDS, 'state');
  saveMap(c.examinations, 'examinations', (id, score) =>
    !!SemitaeContent.get('item', id) && saveNumber(score, 2) && score >= 1);
  for (const key of ['manaThreshold', 'focusThreshold']) {
    requireSave(saveNumber(c[key], 100) && c[key] > 0, key);
  }
  saveMap(c.selections, 'selections', (group, id) => knownActivity(id) && ACTIONS[id].selection?.id === group);
  saveMap(c.inventory, 'inventory', (id, quantity) => !!SemitaeContent.get('item', id) && saveCount(quantity));
  requireSave(saveObject(c) && validName(c.name) && c.race === 'Human' && c.class === null &&
    c.raceTier === 'Red' && c.raceLevel === 1 && c.age === 16, 'identity');
  requireSave(saveNumber(c.elapsedWorldTime) && saveNumber(c.timeBank, TIME_BANK_CAPACITY), 'clock');
  for (const key of ['autoRecovery', 'autoSleep', 'manualPause', 'devView']) {
    requireSave(typeof c[key] === 'boolean', key);
  }
  requireSave(['resting', 'meditation'].includes(c.recoveryActivity) &&
    saveNumber(c.recoveryThreshold, 100) && c.recoveryThreshold > 0 &&
    [90, 80, 70, 60, 50, 25, 10].includes(c.sleepThreshold) &&
    ['full', 'fatigue'].includes(c.sleepMode) && saveNumber(c.fatigue, 36), 'recovery');
  requireSave(Array.isArray(c.sleepHistory), 'sleepHistory');
  let end = 0;
  for (const sleep of c.sleepHistory) {
    requireSave(saveObject(sleep) && saveNumber(sleep.start) && sleep.start >= end &&
      saveNumber(sleep.end, c.elapsedWorldTime) && sleep.end > sleep.start, 'sleepHistory.interval');
    end = sleep.end;
  }
  const bonus = c.wellRested;
  requireSave(bonus === null || (saveObject(bonus) && saveNumber(bonus.start, c.elapsedWorldTime) &&
    saveNumber(bonus.duration) && bonus.duration > 0 && saveNumber(bonus.strength, 0.2)), 'wellRested');
  exactFields(c.resources, Object.keys(RESOURCE_DEFINITIONS), 'resources');
  requireSave(Object.entries(RESOURCE_DEFINITIONS)
    .every(([key, resource]) => saveNumber(c.resources[key], resource.maximum)), 'resources');
  requireSave(saveCount(c.freePoints) && saveObject(c.attributes) && saveObject(c.attributeSources), 'attributes');
  const attributes = Object.values(ATTRIBUTE_GROUPS).flat();
  exactFields(c.attributes, attributes, 'attributes');
  exactFields(c.attributeSources, attributes, 'attributeSources');
  for (const id of attributes) {
    const a = c.attributeSources[id];
    requireSave(saveObject(a) && saveCount(a.natural, NATURAL_THRESHOLDS.length) &&
      saveCount(a.innate) && saveCount(a.racial) && saveCount(a.class) && saveNumber(a.effort) &&
      (a.maxedAt === undefined || saveNumber(a.maxedAt, c.elapsedWorldTime)) &&
      c.attributes[id] === a.innate + a.natural + a.racial + a.class, 'attributes.' + id);
  }
}

// Upgrade only the pre-ledger shape of schema 2, before strict validation.
// Removed specializations retain their gate credits as Balanced.
function upgradeFoundations({ state, accomplishments, presentation, session }) {
  state.inventory = {};
  const rename = id => id === 'conditioning' ? 'exercise' : id === 'gathering' ? 'scavenge' : id;
  function updateSkill(skill) {
    if (!skill) return;
    if (skill.id) skill.id = rename(skill.id);
    if (skill.skillId) skill.skillId = rename(skill.skillId);
    for (const ancestor of skill.ancestry ?? []) ancestor.id = rename(ancestor.id);
  }
  function gates(id, records) {
    const removed = id === 'conditioning' ? ['martialEndurance', 'distanceEndurance']
      : id === 'gathering' ? ['quickCollection', 'economyOfMotion'] : [];
    for (const r of records ?? []) {
      if (removed.includes(r.refinementId)) r.refinementId = 'balanced';
    }
  }
  for (const s of state.skills) {
    if (!s) continue;
    gates(s.id, s.refinements);
    gates(s.id, s.breakthroughHistory);
    updateSkill(s);
  }
  for (const [id, entry] of Object.entries(accomplishments.skillHistory)) {
    gates(id, entry.refinements);
    gates(id, entry.mastery?.refinements);
    updateSkill(entry.mastery);
  }
  for (const map of [state.discoveryProgress, state.declinedSkills, state.discoveredRefinements,
    accomplishments.skillHistory]) {
    for (const old of ['conditioning', 'gathering']) {
      if (!Object.hasOwn(map, old)) continue;
      requireSave(!Object.hasOwn(map, rename(old)), 'duplicate migrated skill');
      map[rename(old)] = map[old];
      delete map[old];
    }
  }
  state.pendingDiscoveries = state.pendingDiscoveries.map(rename);
  state.pendingRefinements = state.pendingRefinements.map(rename);
  for (const event of presentation.journal) {
    if (event.type === 'skillAcquired') event.skillId = rename(event.skillId);
  }
  for (const cycle of [session.active, session.suspended]) {
    if (!cycle) continue;
    cycle.attributeTraining = 0;
    // Preserve fractional progress on the former 30-second branch cycle.
    if (cycle.id === 'gatherBranches') {
      cycle.duration *= 4;
      cycle.elapsed *= 4;
      cycle.staminaCost *= 4;
    }
  }
}

function decodeSave(raw) {
  const doc = JSON.parse(raw, (key, value) => {
    requireSave(!['__proto__', 'constructor', 'prototype'].includes(key) &&
      (typeof value !== 'number' || Number.isFinite(value)), 'property');
    return value;
  });
  requireSave(saveObject(doc), 'document');
  if (doc.schema !== SAVE_SCHEMA) throw new Error('Incompatible save version');
  exactFields(doc, ['schema', 'savedAt', 'state', 'accomplishments', 'presentation', 'session'], 'document');
  const { state, savedAt, accomplishments, presentation } = doc;
  exactFields(accomplishments, ['actionStatistics', 'skillHistory', 'skillEvents', 'firstSteps'], 'accomplishments');
  requireSave(saveObject(presentation), 'presentation');
  presentation.recentItems ??= [];
  presentation.skillOrder ??= [];
  exactFields(presentation, ['journal', 'systemLog', 'recentItems', 'skillOrder'], 'presentation');
  requireSave(saveCount(savedAt) && saveObject(accomplishments) && saveObject(presentation), 'sections');
  if (saveObject(state) && !Object.hasOwn(state, 'inventory')) upgradeFoundations(doc);
  // Characters created before selectable activities have no preferences.
  if (saveObject(state) && !Object.hasOwn(state, 'selections')) state.selections = {};
  // Pre-Mind schema 2 had only Stamina recovery and no Focus resource.
  if (saveObject(state?.resources) && !Object.hasOwn(state.resources, 'Focus') &&
      !Object.hasOwn(state, 'examinations') && !Object.hasOwn(state, 'manaThreshold') &&
      !Object.hasOwn(state, 'focusThreshold')) {
    state.resources.Focus = RESOURCE_DEFINITIONS.Focus.maximum;
    Object.assign(state, { examinations: {}, manaThreshold: 100, focusThreshold: 100 });
    for (const cycle of [doc.session.active, doc.session.suspended]) {
      if (!cycle) continue;
      Object.assign(cycle, { manaCost: 0, focusCost: 0, focusRecovery: 1, itemId: null,
        recovering: cycle === doc.session.suspended ? ['Stamina'] : null });
    }
  }
  validateCharacter(state);
  validateDevelopment(state, accomplishments);
  const { actionStatistics, skillHistory, skillEvents, firstSteps } = accomplishments;
  saveMap(actionStatistics, 'actionStatistics', (id, stats) => {
    if (!knownActivity(id) || !saveObject(stats) || !saveCount(stats.completedCycles) ||
        !saveNumber(stats.totalWorldSeconds)) return false;
    if (!stats.completedCycles || ACTIONS[id].successChance === undefined) {
      return stats.successes === undefined && stats.lastSuccess === undefined;
    }
    return saveCount(stats.successes, stats.completedCycles) && typeof stats.lastSuccess === 'boolean' &&
      (stats.lastSuccess ? stats.successes > 0 : stats.successes < stats.completedCycles);
  });
  requireSave(firstSteps === null ? !Object.values(actionStatistics).some(s => s.completedCycles) :
    (saveObject(firstSteps) && knownActivity(firstSteps.actionId) &&
    actionStatistics[firstSteps.actionId]?.completedCycles > 0 && saveCount(firstSteps.age) &&
    saveNumber(firstSteps.worldTime, state.elapsedWorldTime)), 'firstSteps');
  // Growth has no producers for future skill events.
  requireSave(Array.isArray(skillEvents) && !skillEvents.length, 'skillEvents');
  const { journal, systemLog } = presentation;
  const timed = e => saveObject(e) && saveNumber(e.worldTime, state.elapsedWorldTime);
  requireSave(Array.isArray(journal) && journal.every(e => timed(e) && saveCount(e.age) &&
    (e.type === 'awakening' || (e.type === 'firstSteps' && knownActivity(e.actionId)) ||
      (e.type === 'skillAcquired' && knownSkill(e.skillId)) ||
      (e.type === 'growth' && typeof e.title === 'string' && typeof e.description === 'string'))), 'journal');
  requireSave(Array.isArray(systemLog) && systemLog.length <= SYSTEM_LOG_LIMIT &&
    systemLog.every(e => timed(e) && typeof e.message === 'string' && typeof e.type === 'string'), 'systemLog');
  const c = { ...state, lastSavedAt: savedAt, skillHistory, actionStatistics, skillEvents, firstSteps,
    history: journal, systemLog };
  c.skillOrder = orderedSkillIds({ skills: c.skills, skillOrder: presentation.skillOrder });
  const recent = Array.isArray(presentation.recentItems) ? presentation.recentItems : [];
  c.recentItems = [...new Set(recent.filter(id => typeof id === 'string' &&
    Object.hasOwn(c.inventory, id) && SemitaeContent.get('item', id)))].slice(0, 10);
  requireSave(locationAvailable(c, WORLD.location(c.locationId)), 'locationId');
  return { character: c, session: decodeSession(doc.session, c) };
}
