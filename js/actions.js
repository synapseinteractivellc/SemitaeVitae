'use strict';
const STAMINA_RECOVERY={strenuous:.1,light:.5,idle:1,resting:2.5,sleeping:4};
const GAME_UPDATE_INTERVAL=100,MAX_STAMINA=100,RESOURCE_EPSILON=.000001;
let activeAction=null, suspendedAction=null, actionStatus='';

function actionProfile(c, id, offeringId = id) {
  const action = WORLD.offering(offeringId);
  if (!action || action.id !== id) throw new Error('Invalid offering for ' + id + ': ' + offeringId);
  const benefits = contextualBenefits(c, id);
  const bonus = action.wildlife ? Math.min(.20, benefits.success ?? 0) : benefits.success ?? 0;
  return {
    ...action,
    successChance: action.successChance === undefined ? null :
      Math.max(0, Math.min(1, action.successChance + bonus)),
    duration: action.duration / (1 + benefits.speed),
    staminaCost: action.staminaCost / (1 + benefits.efficiency) * (1 - restedBonus(c)),
    manaCost: action.manaCost / (1 + (benefits.manaEfficiency ?? 0)),
    focusCost: action.focusCost / (1 + (benefits.focusEfficiency ?? 0)),
    focusRecovery: id === 'meditation' ? 1 + benefits.recovery : 1,
    recoveryRate: STAMINA_RECOVERY[action.exertion] * (1 + benefits.recovery),
    training: benefits.training, attributeTraining: benefits.attributeTraining ?? 0,
  };
}

function activityEffectiveness(c, action) {
  if (action.fatigueTag === 'resting') return 1;
  if (action.fatigueTag === 'meditation') return (1 + fatigueEffect(c)) / 2;
  return fatigueEffect(c);
}

// Full cycles affordable from the current ledger, independent of recoverable resources.
function materialLimit(c, inputs) {
  return Math.min(...inputs.map(({ item, quantity }) => Math.floor((c.inventory[item] ?? 0) / quantity)));
}

// A route is bidirectional. Browsing, rerendering and restoring a save never charge travel.
function travelSeconds(from, to) {
  for (const [id, other] of [[from, to], [to, from]]) {
    const route = WORLD.location(id)?.data.travel;
    if (route?.from === other) return route.seconds;
  }
  return 0;
}

function travelTo(c, id) {
  if (!locationAvailable(c, WORLD.location(id))) return false;
  const seconds = travelSeconds(c.locationId, id);
  if (seconds) {
    if (activeAction?.id === 'sleeping' || hasPendingDiscovery(c) || growthBlocked(c)) return false;
    // Work is paused while walking. Only the trip advances, with ordinary light exertion.
    c.elapsedWorldTime += seconds;
    updateFatigue(c, 'light', seconds);
    regenerateStamina(c, seconds, 'light');
    advanceMentalResources(c, seconds);
  }
  c.locationId = id;
  return true;
}

function productionBlock(c, { inputs, products }) {
  for (const input of inputs ?? []) {
    if ((c.inventory[input.item] ?? 0) < input.quantity) {
      return 'Insufficient ' + SemitaeContent.get('item', input.item).name + '.';
    }
  }
  if (products?.some(({item, quantity}) => !Number.isSafeInteger((c.inventory[item] ?? 0) + quantity))) {
    return 'Item quantity exceeds safe storage precision.';
  }
  return '';
}

// No reservation at start. Both changes become visible together on completion.
function finishProduction(c, { id, inputs, products, successChance }, random) {
  if (!products.length) return;
  if (successChance !== null) {
    const stats = getActionStatistics(c, id);
    stats.lastSuccess = successChance === 1 || random() < successChance;
    stats.successes = (stats.successes ?? 0) + Number(stats.lastSuccess);
    if (!stats.lastSuccess) return;
  }
  const next = { ...c.inventory };
  for (const input of inputs ?? []) next[input.item] -= input.quantity;
  for (const {item, quantity} of products) next[item] = (next[item] ?? 0) + quantity;
  c.inventory = next;
  // A batch shares an acquisition time. List its primary output first.
  c.recentItems = [...new Set([...products.map(p => p.item), ...(c.recentItems ?? [])])].slice(0, 10);
}

// Resolve each channel independently of availability, success and other skills.
function canLearn(c, action, id) {
  const rule = action?.learning?.[id];
  return !rule || evaluateRequirement(c, rule, c.skills.find(s => s?.id === id));
}

function learningNotice(c, action) {
  const missing = Object.keys(action.learning ?? {}).filter(id => !canLearn(c, action, id));
  if (!missing.length) return '';
  const names = missing.map(id => SKILLS[id].name).join(', ');
  const other = Object.keys({ ...action.experience, ...action.discovery }).some(id => !missing.includes(id));
  return 'You can practise, but cannot yet develop ' + names + ' through this exercise.' +
    (other ? ' Other skills can still develop.' : '');
}

// Costs and replacement recovery rates apply only to the time actually simulated.
function advanceMentalResources(c, seconds, profile, sleeping = false) {
  const mana = RESOURCE_DEFINITIONS.Mana, focus = RESOURCE_DEFINITIONS.Focus;
  const manaRate = sleeping ? mana.sleep : profile?.id === 'manaRecovery' ? mana.dedicated : mana.passive;
  const focusRate = sleeping ? focus.sleep : profile?.id === 'meditation' ?
    focus.dedicated * profile.focusRecovery : focus.passive;
  const fraction = profile ? seconds / profile.duration : 0;
  c.resources.Mana = Math.min(mana.maximum, Math.max(0, (c.resources.Mana ?? mana.maximum) +
    mana.maximum * manaRate * seconds / 60 - (profile?.manaCost ?? 0) * fraction));
  c.resources.Focus = Math.min(focus.maximum, Math.max(0, (c.resources.Focus ?? focus.maximum) +
    focus.maximum * focusRate * seconds / 60 - (profile?.focusCost ?? 0) * fraction));
}

const RECOVERY_ORDER = ['Stamina', 'Mana', 'Focus'];
const COST_FIELDS = { Stamina: 'staminaCost', Mana: 'manaCost', Focus: 'focusCost' };
const THRESHOLDS = { Stamina: 'recoveryThreshold', Mana: 'manaThreshold', Focus: 'focusThreshold' };
function shortages(c, profile) {
  return RECOVERY_ORDER.filter(key => c.resources[key] + RESOURCE_EPSILON < profile[COST_FIELDS[key]]);
}

// Keep only a bounded examination score. Facts stay in the item definition.
function finishExamination(c, itemId) {
  const { capability = 0, depth = 0 } = contextualBenefits(c, 'examineItem');
  const prior = c.examinations[itemId] ?? 0;
  const score = Math.min(2, Math.max(1, prior) + capability + depth);
  if (score !== prior) c.examinations = { ...c.examinations, [itemId]: score };
}

function canPerformAction(c, action) {
  return offeringAvailable(c, action) && !productionBlock(c, action) &&
    !shortages(c, actionProfile(c, action.id, action.offeringId)).length;
}

function makeSession(c, id, offeringId = id) {
  return { id, offeringId, elapsed: 0, completedCycles: 0, profile: actionProfile(c, id, offeringId) };
}

function startAction(c, id, offeringId = id, itemId) {
  if (id === 'examineItem' ? !SemitaeContent.get('item', itemId) || !(c.inventory[itemId] > 0) : itemId !== undefined) return false;
  const action = WORLD.offering(offeringId);
  if (activeAction?.id === 'sleeping' || hasPendingDiscovery(c) || growthBlocked(c) || action?.id !== id) return false;
  if (activeAction?.offeringId === offeringId && activeAction.itemId === itemId && !suspendedAction) return true;
  if (!canPerformAction(c, action)) return false;
  stopAction('Switched activity.', c);
  activeAction = makeSession(c, id, offeringId);
  if (itemId) activeAction.itemId = itemId;
  if (action.selection) c.selections[action.selection.id] = id;
  actionStatus = learningNotice(c, action);
  addSystemLog(c, `Started: ${action.name}.`);
  if (actionStatus) addSystemLog(c, actionStatus);
  return true;
}

function stopAction(reason='',c=null){if(activeAction?.id==='sleeping'){if(c){finishSleep(c);return;}beforeSleep=null;}if(c&&activeAction){const s=suspendedAction||activeAction;addSystemLog(c,`${ACTIONS[s.id].name} ended. ${s.completedCycles} cycles completed. ${reason}`.trim());}activeAction=null;suspendedAction=null;actionStatus=reason;}

// Keep the original session and all initially short pools through recovery.
function recoverNext(c) {
  const job = suspendedAction;
  const next = actionProfile(c, job.id, job.offeringId);
  const key = RECOVERY_ORDER.find(resource => {
    const threshold = job.recovering.includes(resource) ?
      RESOURCE_DEFINITIONS[resource].maximum * c[THRESHOLDS[resource]] / 100 : 0;
    return c.resources[resource] + RESOURCE_EPSILON < Math.max(threshold, next[COST_FIELDS[resource]]);
  });
  if (!key) {
    activeAction = job;
    suspendedAction = null;
    delete job.recovering;
    job.profile = next;
    actionStatus = '';
    addSystemLog(c, 'Recovery complete. Resumed: ' + job.profile.name + '.');
    return;
  }
  const id = key === 'Mana' ? 'manaRecovery' : key === 'Focus' || c.recoveryActivity === 'meditation' ?
    'meditation' : 'resting';
  if (activeAction.id === id) {
    activeAction.profile = actionProfile(c, id, activeAction.offeringId);
    return;
  }
  activeAction = makeSession(c, id);
  actionStatus = 'Recovering ' + key + ' before resuming ' + job.profile.name + '.';
  addSystemLog(c, actionStatus);
}

function regenerateStamina(c,seconds,exertion){c.resources.Stamina=Math.min(MAX_STAMINA,c.resources.Stamina+STAMINA_RECOVERY[exertion]*seconds/60);}
function getActionStatistics(c,id){c.actionStatistics??={};return c.actionStatistics[id]??={completedCycles:0,totalWorldSeconds:0};}
function recordActionCompletion(c, id) {
  getActionStatistics(c, id).completedCycles++;
  if (!c.firstSteps) {
    c.firstSteps = { age: c.age, worldTime: c.elapsedWorldTime, actionId: id };
    c.history.push({ type: 'firstSteps', ...c.firstSteps });
  }
}

function advanceSimulation(c, seconds, random = Math.random) {
  if (!c || seconds <= 0 || hasPendingDiscovery(c) || growthBlocked(c)) return 0;
  const start = c.elapsedWorldTime;
  let remaining = seconds;
  while (remaining > RESOURCE_EPSILON) {
    if (activeAction?.id === 'sleeping' || maybeAutoSleep(c)) break;
    if (!activeAction) {
      regenerateStamina(c, remaining, 'idle');
      advanceMentalResources(c, remaining);
      updateFatigue(c, 'idle', remaining);
      c.elapsedWorldTime += remaining;
      break;
    }
    const session = activeAction;
    const profile = session.profile;
    const dt = Math.min(remaining, profile.duration - session.elapsed);
    const netRate = profile.recoveryRate / 60 - profile.staminaCost / profile.duration;
    c.resources.Stamina = Math.max(0, Math.min(MAX_STAMINA, c.resources.Stamina + netRate * dt));
    advanceMentalResources(c, dt, profile);
    updateFatigue(c, profile.fatigueTag, dt);
    session.elapsed += dt;
    c.elapsedWorldTime += dt;
    remaining -= dt;
    getActionStatistics(c, session.id).totalWorldSeconds += dt;
    if (session.elapsed + RESOURCE_EPSILON < profile.duration) continue;

    const blocked = productionBlock(c, profile);
    if (blocked) {
      stopAction(blocked, c);
      break;
    }
    if (session.itemId) finishExamination(c, session.itemId);
    finishProduction(c, profile, random);
    session.completedCycles++;
    session.elapsed = 0;
    recordActionCompletion(c, session.id);
    if (profile.feedback) actionStatus = profile.feedback;
    // Growth credits the nominal cycle before skill speed adjustments.
    const action = WORLD.offering(session.offeringId);
    const effect = activityEffectiveness(c, action);
    processGrowth(c, session.id, action.duration, (1 + profile.training) * effect - 1, action, (profile.attributeTraining ?? 0) * effect);
    processSkillDiscovery(c, session.id, action.duration * effect, action);
    const exhausted = productionBlock(c, action);
    if (exhausted) {
      stopAction(exhausted, c);
    } else if (suspendedAction) {
      recoverNext(c);
    } else {
      session.profile = actionProfile(c, session.id, session.offeringId);
      const missing = shortages(c, session.profile);
      if (missing.length) {
        if (c.autoRecovery === false) {
          stopAction('Insufficient ' + missing.join(' and ') + '.', c);
        } else {
          suspendedAction = session;
          session.recovering = missing;
          recoverNext(c);
        }
      }
    }
    if (hasPendingDiscovery(c) || growthBlocked(c)) break;
  }
  return c.elapsedWorldTime - start;
}
