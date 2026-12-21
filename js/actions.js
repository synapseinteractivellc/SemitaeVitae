'use strict';
const STAMINA_RECOVERY={strenuous:.1,light:.5,idle:1,resting:2.5,sleeping:4};
const GAME_UPDATE_INTERVAL=100,MAX_STAMINA=100,RESOURCE_EPSILON=.000001;
let activeAction=null, suspendedAction=null, actionStatus='';

function actionProfile(c, id, offeringId = id) {
  const action = WORLD.offering(offeringId);
  if (!action || action.id !== id) throw new Error('Invalid offering for ' + id + ': ' + offeringId);
  const benefits = contextualBenefits(c, id);
  return {
    ...action,
    successChance: action.successChance === undefined ? null :
      Math.max(0, Math.min(1, action.successChance + (benefits.success ?? 0))),
    duration: action.duration / (1 + benefits.speed),
    staminaCost: action.staminaCost / (1 + benefits.efficiency) * (1 - restedBonus(c)),
    recoveryRate: STAMINA_RECOVERY[action.exertion] * (1 + benefits.recovery),
    training: benefits.training, attributeTraining: benefits.attributeTraining ?? 0,
  };
}

function activityEffectiveness(c, action) {
  if (action.fatigueTag === 'resting') return 1;
  if (action.fatigueTag === 'meditation') return (1 + fatigueEffect(c)) / 2;
  return fatigueEffect(c);
}

function productionBlock(c, { inputs, output }) {
  for (const input of inputs ?? []) {
    if ((c.inventory[input.item] ?? 0) < input.quantity) {
      return 'Insufficient ' + SemitaeContent.get('item', input.item).name + '.';
    }
  }
  if (output && !Number.isSafeInteger((c.inventory[output.item] ?? 0) + output.quantity)) {
    return 'Item quantity exceeds safe storage precision.';
  }
  return '';
}

// No reservation at start. Both changes become visible together on completion.
function finishProduction(c, { id, inputs, output, successChance }, random) {
  if (!output) return;
  if (successChance !== null) {
    const stats = getActionStatistics(c, id);
    stats.lastSuccess = successChance === 1 || random() < successChance;
    stats.successes = (stats.successes ?? 0) + Number(stats.lastSuccess);
    if (!stats.lastSuccess) return;
  }
  const next = { ...c.inventory };
  for (const input of inputs ?? []) next[input.item] -= input.quantity;
  next[output.item] = (next[output.item] ?? 0) + output.quantity;
  c.inventory = next;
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

function canPerformAction(c, action) {
  return offeringAvailable(c, action) && !productionBlock(c, action) && c.resources.Stamina + RESOURCE_EPSILON >=
    actionProfile(c, action.id, action.offeringId).staminaCost;
}

function makeSession(c, id, offeringId = id) {
  return { id, offeringId, elapsed: 0, completedCycles: 0, profile: actionProfile(c, id, offeringId) };
}

function startAction(c, id, offeringId = id) {
  const action = WORLD.offering(offeringId);
  if (activeAction?.id === 'sleeping' || hasPendingDiscovery(c) || growthBlocked(c) || action?.id !== id) return false;
  if (activeAction?.offeringId === offeringId && !suspendedAction) return true;
  if (!canPerformAction(c, action)) return false;
  stopAction('Switched activity.', c);
  activeAction = makeSession(c, id, offeringId);
  if (action.selection) c.selections[action.selection.id] = id;
  actionStatus = learningNotice(c, action);
  addSystemLog(c, `Started: ${action.name}.`);
  if (actionStatus) addSystemLog(c, actionStatus);
  return true;
}

function stopAction(reason='',c=null){if(activeAction?.id==='sleeping'){if(c){finishSleep(c);return;}beforeSleep=null;}if(c&&activeAction){const s=suspendedAction||activeAction;addSystemLog(c,`${ACTIONS[s.id].name} ended. ${s.completedCycles} cycles completed. ${reason}`.trim());}activeAction=null;suspendedAction=null;actionStatus=reason;}

function beginRecovery(c) {
  const id = c.recoveryActivity === 'meditation' ? 'meditation' : 'resting';
  if (c.autoRecovery === false || ['resting', 'meditation'].includes(activeAction.id)
      || !canPerformAction(c, WORLD.offering(id))) return false;
  suspendedAction = activeAction;
  activeAction = makeSession(c, id);
  actionStatus = `Recovering before resuming ${ACTIONS[suspendedAction.id].name}.`;
  addSystemLog(c, actionStatus);
  return true;
}

function resumeAction(c) {
  activeAction = suspendedAction;
  suspendedAction = null;
  activeAction.profile = actionProfile(c, activeAction.id, activeAction.offeringId);
  actionStatus = '';
  addSystemLog(c, `Stamina restored. Resumed: ${activeAction.profile.name}.`);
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
      updateFatigue(c, 'idle', remaining);
      c.elapsedWorldTime += remaining;
      break;
    }
    const session = activeAction;
    const profile = session.profile;
    const dt = Math.min(remaining, profile.duration - session.elapsed);
    const netRate = profile.recoveryRate / 60 - profile.staminaCost / profile.duration;
    c.resources.Stamina = Math.max(0, Math.min(MAX_STAMINA, c.resources.Stamina + netRate * dt));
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
    finishProduction(c, profile, random);
    session.completedCycles++;
    session.elapsed = 0;
    recordActionCompletion(c, session.id);
    // Growth credits the nominal cycle before skill speed adjustments.
    const action = WORLD.offering(session.offeringId);
    const effect = activityEffectiveness(c, action);
    processGrowth(c, session.id, action.duration, (1 + profile.training) * effect - 1, action, (profile.attributeTraining ?? 0) * effect);
    processSkillDiscovery(c, session.id, action.duration * effect, action);
    const exhausted = productionBlock(c, action);
    if (exhausted) {
      stopAction(exhausted, c);
    } else if (suspendedAction && c.resources.Stamina >= Math.max(MAX_STAMINA * c.recoveryThreshold / 100,
        actionProfile(c, suspendedAction.id, suspendedAction.offeringId).staminaCost) - RESOURCE_EPSILON) {
      resumeAction(c);
    } else {
      session.profile = actionProfile(c, session.id, session.offeringId);
      if (!canPerformAction(c, action) && !beginRecovery(c)) stopAction('Insufficient stamina.', c);
    }
    if (hasPendingDiscovery(c) || growthBlocked(c)) break;
  }
  return c.elapsedWorldTime - start;
}
