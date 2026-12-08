'use strict';

// Keep the existing save key so earlier characters remain available.
const SAVE_KEY = 'semitae-vitae.growth.v1';
const LOCK_ICON = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align: middle;"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`;
const getElement = (id) => document.getElementById(id);
const ATTRIBUTE_GROUPS = {
  Physical: ['Vitality', 'Endurance', 'Strength', 'Agility', 'Perception', 'Reaction'],
  Mental: ['Resistance', 'Willpower', 'Intelligence', 'Wisdom', 'Control', 'Focus'],
};
const RESOURCE_DEFINITIONS = {
  Health: { maximum: 110, color: '#d87575' },
  Stamina: { maximum: MAX_STAMINA, color: '#82bc91' },
  Mana: { maximum: 80, color: '#7ca9df' },
};
let character = null;
let lastHistoryLength = 0;
let lastRenderedLog = '';
let lastGrowthView = '';

function validName(name) {
  return typeof name === 'string' && name.length >= 1 && name.length <= 32
    && /^[\p{L}\p{M}][\p{L}\p{M} '\-]*$/u.test(name);
}

function saveCharacter(silent = false) {
  if (!character) return false;
  try {
    character.lastSavedAt = Date.now();
    localStorage.setItem(SAVE_KEY, JSON.stringify(character));
    if (!silent) getElement('save-status').textContent = 'Character saved locally.';
    return true;
  } catch {
    getElement('save-status').textContent = 'Local saving unavailable. Keep this page open.';
    return false;
  }
}

function loadCharacter() {
  try {
    const data = JSON.parse(localStorage.getItem(SAVE_KEY));
    return data?.schema === 1 && validName(data.name) ? data : null;
  } catch { return null; }
}

function createCharacter(name) {
  const attributeNames = Object.values(ATTRIBUTE_GROUPS).flat();
  return {
    schema: 1, name, age: 16, race: 'Human', raceTier: 'Red', raceLevel: 1, class: null,
    attributes: Object.fromEntries(attributeNames.map((name) => [name, 10])),
    skills: Array(10).fill(null), discoveryProgress: {}, declinedSkills: {}, pendingDiscoveries: [],
    resources: { Health: 110, Stamina: 100, Mana: 80 },
    elapsedWorldTime: 0, timeBank: 0, manualPause: false, lastSavedAt: Date.now(),
    actionStatistics: {}, systemLog: [], history: [{ type: 'awakening', age: 16, worldTime: 0 }],
  };
}

// Entries after index 4 are locked for now.
const LOCATIONS = [
  ['Village Square', 'Meet the villagers and learn about the System.'],
  ['Training Yard', 'Practice and martial training.'],
  ['Woodlands', 'Gathering and exploration.'],
  ['General Store', 'Tools and supplies.'],
  ['Your Home', 'Rest and reflection.'],
  ['Library', 'Study and knowledge.'],
  ['Blacksmith', 'Metalworking and repairs.'],
  ['Herbalist', 'Herbs and remedies.'],
  ['Outskirts', 'Adventure beyond the village.'],
];

// Full-width skill cards leave room for future effects and experience bars.
function renderSkills() {
  const occupied = getOccupiedSkillSlots(character);
  const capacity = character.skills.length;
  return `
    <h1>Skills</h1>
    <p>${occupied} / ${capacity} occupied · Class formation not yet available</p>
    <div class="track" role="progressbar" aria-label="Occupied skill slots" aria-valuemin="0" aria-valuemax="${capacity}" aria-valuenow="${occupied}">
      <div class="fill" style="--bar:#B8D0DF;width:${occupied / capacity * 100}%"></div>
    </div>
    <div class="skill-list">
      ${character.skills.map((skill, index) => {
        const slotNumber = String(index + 1).padStart(2, '0');
        if (!skill) return `<article class="tile skill-empty"><span>Slot ${slotNumber}</span><span class="muted">Awaiting discovery</span></article>`;
        const definition = SKILLS[skill.id];
        return `<article class="tile skill-acquired">
          <p class="eyebrow">SLOT ${slotNumber}</p>
          <div class="skill-heading"><h3>${definition.name}</h3><span class="skill-rarity">${definition.rarity} · Level ${skill.level}</span></div>
          <p>${definition.description}</p><p>XP: <span data-growth-xp="${skill.id}"></span> · Effectiveness budget: <span data-growth-budget="${skill.id}"></span></p><p>${(skill.refinements || []).map(r => `Lv. ${r.level}: ${r.choice}`).join(" · ")}</p>
          <div data-breakthrough="${skill.id}"></div>
        </article>`;
      }).join('')}
    </div>
    <h2>Declined Skill Bank</h2>
    <p class="muted">Further relevant activity may allow you to rediscover previously declined skills.</p>
    <div class="declined-skills">
      ${Object.entries(character.declinedSkills).map(([skillId, record]) => {
        const enabled = isRediscoveryEnabled(character, skillId);
        return `<article class="tile">
          <div class="skill-heading"><h3>${SKILLS[skillId].name}</h3><span class="skill-rarity">${SKILLS[skillId].rarity}</span></div>
          <p class="muted">Declined ${record.timesDeclined} ${record.timesDeclined === 1 ? 'time' : 'times'}</p>
          <label class="rediscovery-control"><input type="checkbox" data-rediscovery="${skillId}" ${enabled ? 'checked' : ''}> Allow rediscovery</label>
          <p class="muted" data-rediscovery-status="${skillId}">${rediscoveryStatus(enabled)}</p>
        </article>`;
      }).join('') || '<p>No declined skills.</p>'}
    </div>`;
}

function rediscoveryStatus(enabled) {
  return enabled ? 'Relevant activities can lead to rediscovery.' : 'Rediscovery suspended. This skill will not interrupt activities.';
}

function renderTab(tab) {
  document.querySelectorAll('[data-tab]').forEach((button) => {
    button.setAttribute('aria-current', String(button.dataset.tab === tab));
  });
  let html = '';
  switch (tab) {
    case 'Village':
      html = `<p class="eyebrow">YOUR JOURNEY BEGINS</p><h1>Starting Village</h1>
        <p>The village is familiar, yet today you see it through new eyes.</p>
        <div class="tiles">${LOCATIONS.map(([name, description], index) => `
          <article class="tile"><h3>${name}</h3><p>${description}</p>
            <button data-location="${index}" ${index >= 5 ? 'disabled title="Not yet available" aria-label="Not yet available"' : ''}>${index >= 5 ? LOCK_ICON : 'Visit'}</button>
          </article>`).join('')}</div>`;
      break;
    case 'Character':
      html = `<h1>Attributes</h1><p class="muted">Free attribute points: ${character.freePoints}</p>
        <div class="attributes">${Object.entries(ATTRIBUTE_GROUPS).map(([groupName, attributes]) => `
          <section><h2>${groupName}</h2>${attributes.map((name) => `<div class="stat"><span>${name}</span><strong>${character.attributes[name]}</strong><button data-allocate="${name}" ${character.freePoints ? "" : "disabled"}>+1</button><small>Natural ${character.attributeSources[name].natural}/3 · Racial ${character.attributeSources[name].racial}</small></div>`).join('')}</section>`).join('')}</div>`;
      break;
    case 'Skills':
      html = renderSkills();
      break;
    case 'Inventory':
      html = '<h1>Inventory</h1><p>Your inventory is empty.</p>';
      break;
    case 'Journal':
      // Reverse a copy so saved history remains chronological.
      html = `<h1>Journal</h1><p class="muted">The story of your journey, written through your choices.</p>
        <div class="journal-entries">${[...character.history].reverse().map((entry) => {
          let milestone = JOURNAL_MILESTONES[entry.type];
          if (entry.type === 'skillAcquired') {
            const definition = SKILLS[entry.skillId];
            if (!definition) return '';
            milestone = { title: `Skill Acquired: ${definition.name}`, description: 'The System recognized your development and you accepted a new skill.' };
          }
          if (entry.type === 'growth') milestone = entry;
          if (!milestone) return '';
          return `<article class="tile journal-entry"><p class="eyebrow">AGE ${entry.age} · ${formatWorldTime(entry.worldTime ?? 0)}</p><h3>${milestone.title}</h3><p>${milestone.description}</p></article>`;
        }).join('')}</div>`;
      break;
  }
  getElement('content').innerHTML = html;
}

function renderResources() {
  getElement('resources').innerHTML = Object.entries(RESOURCE_DEFINITIONS).map(([name, definition]) => `
    <div class="resource"><span id="resource-${name}-value"></span><div class="track"><div id="resource-${name}-bar" class="fill" style="--bar:${definition.color}"></div></div></div>`).join('');
  updateResources();
}

function updateResources() {
  if (!character) return;
  Object.entries(RESOURCE_DEFINITIONS).forEach(([name, definition]) => {
    const current = character.resources[name];
    const maximum = definition.maximum;
    const percentage = Math.max(0, Math.min(100, current / maximum * 100));
    getElement(`resource-${name}-value`).textContent = `${name} · ${current.toFixed(1)} / ${maximum}`;
    getElement(`resource-${name}-bar`).style.width = `${percentage}%`;
  });
}

function updateActiveAction() {
  getElement('action-status').textContent = timeSpeed === 0 ? 'Simulation paused.' : actionStatus;
  if (!activeAction) {
    getElement('action-name').textContent = 'Idle';
    getElement('action-location').textContent = 'No active action.';
    getElement('action-progress').style.width = '0%';
    getElement('action-time').textContent = '0.0 / 0.0s';
    getElement('action-percent').textContent = '0%';
    getElement('action-cycles').textContent = 'Completed cycles: 0';
    getElement('stop-action').disabled = true;
    return;
  }
  const action = activeAction.profile;
  const percentage = activeAction.elapsed / action.duration * 100;
  const elapsedSeconds = activeAction.elapsed / WORLD_TIME_SCALE / (activeAction.id==="sleeping"?SLEEP_SPEED:getDisplayTimeSpeed());
  const durationSeconds = action.duration / WORLD_TIME_SCALE / (activeAction.id==="sleeping"?SLEEP_SPEED:getDisplayTimeSpeed());
  getElement('action-name').textContent = action.name;
  getElement('action-location').textContent = action.location;
  getElement('action-progress').style.width = `${percentage}%`;
  getElement('action-time').textContent = `${elapsedSeconds.toFixed(1)} / ${durationSeconds.toFixed(1)}s`;
  getElement('action-percent').textContent = `${Math.floor(percentage)}%`;
  getElement('action-cycles').textContent = `Completed cycles: ${activeAction.completedCycles}${suspendedAction ? ` · Original activity: ${suspendedAction.completedCycles}` : ""}`;
  getElement('stop-action').disabled = false;
}

function updateActionButtons() {
  document.querySelectorAll('[data-action]').forEach((button) => {
    const actionId = button.dataset.action;
    const isActive = activeAction?.id === actionId;
    const canPerform = activeAction?.id!=="sleeping" && canPerformAction(character, ACTIONS[actionId]);
    button.textContent = isActive ? 'Active' : 'Begin';
    button.disabled = isActive || !canPerform;
    button.title = !canPerform && !isActive ? 'Insufficient stamina' : '';
  });
}

function updateActionStatistics() {
  document.querySelectorAll('[data-action-count]').forEach((element) => {
    const statistics = getActionStatistics(character, element.dataset.actionCount);
    const count = statistics.completedCycles.toLocaleString();
    if (element.textContent !== count) element.textContent = count;
  });
}

function updateActionDurations() {
  document.querySelectorAll("[data-action-cost]").forEach(el=>{const id=el.dataset.actionCost;el.textContent=(activeAction?.id===id?activeAction.profile:actionProfile(character,id)).staminaCost.toFixed(2)+" SP";});
  document.querySelectorAll("[data-action-benefits]").forEach(el=>{const b=contextualBenefits(character,el.dataset.actionBenefits);el.textContent=Object.entries(b).filter(([,v])=>v>0).map(([k,v])=>`${k}: +${(v*100).toFixed(2)}%`).join(" · ");});
  document.querySelectorAll('[data-action-duration]').forEach((element) => {
    const action = activeAction?.id === element.dataset.actionDuration ? activeAction.profile : actionProfile(character, element.dataset.actionDuration);
    const duration = action.duration / WORLD_TIME_SCALE / getDisplayTimeSpeed();
    element.textContent = `${Number(duration.toFixed(2))}s`;
  });
}

function renderSystemLog() {
  const currentLog = JSON.stringify(character.systemLog);
  if (currentLog === lastRenderedLog) return;
  lastRenderedLog = currentLog;
  const container = getElement('system-log');
  container.replaceChildren();
  [...character.systemLog].reverse().forEach((entry) => {
    const item = document.createElement('div');
    item.className = 'log-entry';
    const timestamp = document.createElement('span');
    timestamp.className = 'log-time';
    timestamp.textContent = formatWorldTime(entry.worldTime);
    const message = document.createElement('p');
    message.textContent = entry.message;
    item.append(timestamp, message);
    container.append(item);
  });
}

function updateTimeDisplay() {
  if (!character) return;
  const clock = getWorldClock(character.elapsedWorldTime);
  getElement('world-clock-time').textContent = clock.time;
  getElement('world-clock-day').textContent = `Day ${clock.day}`;
  getElement('time-bank-value').textContent = formatDuration(character.timeBank);
  getElement('time-status').textContent = timeSpeed === 0 ? 'Simulation paused' : `Running at ${timeSpeed}×`;
  document.querySelectorAll('[data-speed]').forEach((button) => {
    const speed = Number(button.dataset.speed);
    button.setAttribute('aria-pressed', String(speed === timeSpeed));
    if (speed === 100) button.hidden = !character.devView;
    button.disabled = (speed === 100 && !character.devView) || (speed > 1 && character.timeBank <= 0);
  });
  updateActionDurations();
}

function restoreOfflineTime() {
  const offlineSeconds = Math.max(0, (Date.now() - character.lastSavedAt) / 1000);
  const bankedSeconds = accumulateOfflineTime(character, offlineSeconds);
  if (bankedSeconds >= 1) addSystemLog(character, `Time Bank increased by ${formatDuration(bankedSeconds)}.`);
}

function renderSkillNotification() {
  const dialog = getElement('system-notification');
  if (!character || !hasPendingDiscovery(character)) {
    if (dialog.open) dialog.close();
    return;
  }
  const skillId = getPendingDiscovery(character);
  const definition = SKILLS[skillId];
  const availableSlots = getAvailableSkillSlots(character);
  getElement('notification-title').textContent = character.declinedSkills[skillId] ? 'Skill Rediscovered' : 'Skill Discovered';
  getElement('discovered-skill-name').textContent = definition.name;
  getElement('discovered-skill-rarity').textContent = `${definition.rarity} · Level 1`;
  getElement('discovered-skill-description').textContent = definition.description;
  getElement('discovered-skill-slots').textContent = `Available skill slots: ${availableSlots} / ${character.skills.length}`;
  getElement('accept-skill').disabled = availableSlots === 0;
  if (!dialog.open) {
    saveCharacter(true);
    dialog.showModal();
  }
}

function resolveSkillNotification(accept) {
  if (!character || !hasPendingDiscovery(character)) return;
  const resolved = accept ? acceptSkillDiscovery(character) : declineSkillDiscovery(character);
  if (!resolved) return;
  saveCharacter(true);
  resetSimulationClock();
  if (document.querySelector('[data-tab="Skills"]')?.getAttribute('aria-current') === 'true') renderTab('Skills');
  renderSystemLog();
  renderSkillNotification();
}

function enterGame() {
  character.actionStatistics ??= {};
  character.systemLog ??= [];
  initializeTime(character);
  initializeSkills(character);
  initializeGrowth(character);
  initializeBiology(character);
  syncBiologyControls();
  character.autoRecovery ??= true;
  getElement("auto-recovery").checked = character.autoRecovery;
  getElement('creation').hidden = true;
  getElement('game').hidden = false;
  getElement('world-clock').hidden = false;
  getElement('time-controls').hidden = false;
  getElement('character-name').textContent = character.name;
  if (character.systemLog.length === 0) {
    addSystemLog(character, 'System integration complete.');
    addSystemLog(character, `${character.skills.length} skill slots available.`);
    addSystemLog(character, 'Your potential remains undefined.');
  }
  restoreOfflineTime();
  lastRenderedLog = '';
  lastHistoryLength = character.history.length;
  stopAction();
  resetSimulationClock();
  renderResources();
  updateActiveAction();
  updateTimeDisplay();
  renderSystemLog();
  renderTab('Village');
  saveCharacter(true);
  renderSkillNotification();
}

getElement('name-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const name = getElement('name').value.trim();
  if (!validName(name)) {
    getElement('error').textContent = 'Use 1–32 letters, spaces, apostrophes or hyphens, beginning with a letter.';
    return;
  }
  character = createCharacter(name);
  enterGame();
  saveCharacter();
});

getElement('nav').addEventListener('click', (event) => {
  if (event.target.dataset.tab) renderTab(event.target.dataset.tab);
});

function renderLocation(locationIndex) {
  const [name, description] = LOCATIONS[locationIndex];
  const availableActions = getLocationActions(name);
  getElement('content').innerHTML = `<p class="eyebrow">STARTING VILLAGE</p><h1>${name}</h1><p>${description}</p>
    <div class="action-list">${availableActions.length ? availableActions.map(([actionId, action]) => `
      <article class="tile action-tile"><div class="action-heading"><h3>${action.name}</h3>
        <div class="action-statistics"><strong data-action-count="${actionId}">${getActionStatistics(character, actionId).completedCycles.toLocaleString()}</strong><span class="muted">Completed</span></div></div>
        <p>${action.description}</p><div class="action-details"><span class="muted" data-action-duration="${actionId}">${(action.duration / WORLD_TIME_SCALE / getDisplayTimeSpeed()).toFixed(1)}s</span><span class="stamina-cost" data-action-cost="${actionId}">${actionProfile(character,actionId).staminaCost.toFixed(2)} SP</span><span class="muted" data-action-benefits="${actionId}"></span><button data-action="${actionId}">Begin</button></div></article>`).join('') : '<p class="muted">Actions will unlock in a future release.</p>'}</div>
    <button id="back">Return to village</button>`;
  getElement('back').onclick = () => renderTab('Village');
  updateActionButtons();
}

// Flush elapsed simulation before changing gameplay state. If that creates
// a discovery, the System must be answered before the requested change.
function settleSimulation() {
  updateSimulation(character);
  if (hasPendingDiscovery(character) || growthBlocked(character)) {
    renderSkillNotification();
    renderGrowthUI();
    return false;
  }
  return true;
}

getElement('content').addEventListener('click', (event) => {
  const refinement = event.target.closest('[data-refine]');
  if(refinement){if(settleSimulation() && resolveRefinement(character,refinement.dataset.refine,refinement.dataset.choice)){renderTab('Skills');saveCharacter(true);}return;}
  const allocation = event.target.closest('[data-allocate]');
  if (allocation && settleSimulation() && allocateGrowthPoint(character, allocation.dataset.allocate)) { renderTab('Character'); saveCharacter(true); return; }
  const actionButton = event.target.closest('[data-action]');
  if (actionButton && !actionButton.disabled) {
    if (!settleSimulation()) return;
    startAction(character, actionButton.dataset.action);
    updateActiveAction();
    updateActionButtons();
    return;
  }
  const locationButton = event.target.closest('[data-location]');
  if (locationButton && !locationButton.disabled) renderLocation(Number(locationButton.dataset.location));
});

// Delegation keeps the checkbox functional after the Skills tab is rerendered.
getElement('content').addEventListener('change', (event) => {
  const checkbox = event.target.closest('[data-rediscovery]');
  if (!character || !checkbox) return;
  const skillId = checkbox.dataset.rediscovery;
  const enabled = checkbox.checked;
  if (!settleSimulation() || !setRediscoveryEnabled(character, skillId, enabled)) {
    checkbox.checked = isRediscoveryEnabled(character, skillId);
    return;
  }
  const status = getElement('content').querySelector(`[data-rediscovery-status="${skillId}"]`);
  status.textContent = rediscoveryStatus(enabled);
  saveCharacter(true);
});

getElement('stop-action').addEventListener('click', () => {
  if (!settleSimulation()) return;
  stopAction('Action stopped.', character);
  updateActiveAction();
  updateActionButtons();
});

getElement('time-controls').addEventListener('click', (event) => {
  const button = event.target.closest('[data-speed]');
  if (!character || !button || button.disabled || !settleSimulation()) return;
  setTimeSpeed(character, Number(button.dataset.speed));
  updateTimeDisplay();
  updateResources();
  updateActiveAction();
  updateActionStatistics();
  updateActionButtons();
  saveCharacter(true);
});

getElement('save').onclick = () => {
  updateSimulation(character);
  saveCharacter();
  renderSkillNotification();
};

getElement('reset').onclick = () => {
  if (!confirm('Permanently delete this local character?')) return;
  try { localStorage.removeItem(SAVE_KEY); }
  catch { getElement('save-status').textContent = 'Unable to delete local save.'; return; }
  stopAction();
  resetSimulationClock();
  character = null;
  timeSpeed = 1;
  offlineStartedAt = null;
  getElement('world-clock').hidden = true;
  getElement('time-controls').hidden = true;
  getElement('save-status').textContent = '';
  getElement('game').hidden = true;
  getElement('dev-toggle').hidden = true;
  getElement('creation').hidden = false;
  getElement('name').value = '';
  getElement('error').textContent = '';
  getElement('name').focus();
};

getElement('accept-skill').addEventListener('click', () => resolveSkillNotification(true));
getElement('decline-skill').addEventListener('click', () => resolveSkillNotification(false));
getElement('system-notification').addEventListener('cancel', (event) => event.preventDefault());

getElement('auto-recovery').addEventListener('change',()=>{const desired=getElement('auto-recovery').checked;if(!character||!settleSimulation()){getElement('auto-recovery').checked=character?.autoRecovery!==false;return;}character.autoRecovery=desired;if(!desired&&suspendedAction)stopAction('Automatic recovery disabled.',character);saveCharacter(true);updateActiveAction();});
// Recovery controls are initialized before loading the saved character.
// Read-only diagnostics use the same inputs as the current growth engine.
function updateProgressionDiagnostics(c){
  const panel=getElement('dev-panel');
  let diagnostics=getElement('progression-diagnostics');
  if(!diagnostics){
    diagnostics=document.createElement('section');diagnostics.id='progression-diagnostics';
    diagnostics.style.cssText='font-size:.85rem;overflow-wrap:anywhere';
    for(const [id,title] of [['skill-diagnostics','Skill progression'],['attribute-diagnostics','Natural attribute progression']]){
      const details=document.createElement('details');details.open=true;
      const summary=document.createElement('summary');summary.textContent=title;
      const body=document.createElement('div');body.id=id;details.append(summary,body);diagnostics.append(details);
    }
    panel.after(diagnostics);
  }
  diagnostics.hidden=!c.devView;if(!c.devView)return;
  const session=activeAction?.id==='sleeping'?null:activeAction;
  const id=session?.id, action=ACTIONS[id];
  const effect=id==='resting'?1:id==='meditation'?(1+fatigueEffect(c))/2:fatigueEffect(c);
  const training=session?.profile.training??0;
  const minutes=action?action.duration/60:0;
  const fmt=(n,d=4)=>Number(n).toFixed(d);
  const render=(target,lines)=>{const el=getElement(target);const value=lines.join('\n');if(el.textContent!==value){el.style.whiteSpace='pre-line';el.textContent=value;}};
  const skills=[`Current activity: ${action?.name??'None'}`, 'Projected next-cycle gains (current modifiers)'];
  for(const skill of c.skills.filter(Boolean)){
    const rate=ACTION_DISCOVERY_RATES[id]?.[skill.id]??0;
    const familiar=skill.familiarity?.[id]??0;
    const multiplier=familiarityMultiplier(id,familiar);
    const base=rate*minutes, xp=growthSkillXP(id,skill.id,minutes,familiar,(1+training)*effect);
    const required=skillXPRequired(skill.level), blocked=skillBlocked(skill);
    skills.push('',`${SKILLS[skill.id].name} · Lv. ${skill.level}`,skill.level>=100?'Mastered':`XP: ${fmt(skill.experience,2)} / ${required}`);
    if(blocked){skills.push(`Dedication: ${fmt(skill.breakthrough.effort,2)}`,breakthroughReady(c,skill)?'Refinement available':'Breakthrough required');continue;}
    if(skill.level>=100||!rate){skills.push('No XP from current activity');continue;}
    skills.push(`Base XP/cycle: ${fmt(base)}`,`Familiarity: ${fmt(familiar,2)} world min`, `Familiarity multiplier: ${fmt(multiplier,6)}×`, `XP floor: ${fmt(familiarityFloor(id)*100,1)}%`, `Fatigue effectiveness: ${fmt(effect*100,2)}%`, `Training bonus: +${fmt(training*100,2)}%`, `Effective XP/cycle: ${fmt(xp,6)}`, `Cycles to next level at current rate: ${xp>0?Math.ceil(Math.max(0,required-skill.experience)/xp).toLocaleString():'—'}`);
  }
  if(!c.skills.some(Boolean))skills.push('No acquired skills.');
  render('skill-diagnostics',skills);
  const attributes=['Current activity: '+(action?.name??'None'),'Projected effort per completed cycle'];
  for(const [name,a] of Object.entries(c.attributeSources)){
    const rate=GROWTH_RATES[id]?.[name]??0, gain=growthEffort(id,name,minutes,(1+training)*effect);
    attributes.push('',`${name} · ${c.attributes[name]} · Natural +${a.natural}/3`);
    if(a.natural>=3){attributes.push('Natural cap reached');continue;}
    const required=NATURAL_THRESHOLDS[a.natural];
    attributes.push(`Effort: ${fmt(a.effort,2)} / ${required}`,`Effort/cycle: ${fmt(gain)}`,`Cycles to next point: ${gain>0?Math.ceil(Math.max(0,required-a.effort)/gain).toLocaleString():'—'}`);
  }
  render('attribute-diagnostics',attributes);
}

function syncBiologyControls(){
  for(const [id,key] of Object.entries({'recovery-activity':'recoveryActivity','recovery-threshold':'recoveryThreshold','sleep-threshold':'sleepThreshold','sleep-mode':'sleepMode'}))getElement(id).value=character[key];
  getElement('auto-sleep').checked=character.autoSleep;getElement('dev-toggle').hidden=false;updateBiologyUI();
}
function updateBiologyUI(){
  if(!character)return;
  const c=character, effect=fatigueEffect(c), bonus=restedBonus(c), status=fatigueStatus(c), sleeping=activeAction?.id==='sleeping';
  getElement('character-status').textContent='Status: '+[status==='Normal'&&bonus>0?'':status==='Normal'?status:`${status} ${(effect*100).toFixed(0)}%`,bonus>0?`Well Rested −${(bonus*100).toFixed(1)}% stamina`:'' ].filter(Boolean).join(' · ');
  getElement('dev-toggle').textContent=c.devView?'Dev View':'Player View';getElement('dev-panel').hidden=!c.devView;
  getElement('dev-sidebar').hidden=!c.devView;
  getElement('game').classList.toggle('dev-open',c.devView);
  getElement('dev-toggle').setAttribute('aria-expanded',String(c.devView));
  getElement('dev-fill-bank').hidden=!c.devView;
  document.querySelector('[data-speed="100"]').hidden=!c.devView;
  if(c.devView)getElement('dev-panel').textContent=`Developer · Fatigue ${c.fatigue.toFixed(2)} / 36 · Effectiveness ${(effect*100).toFixed(2)}% · Biological factor ${biologicalFactor(c).toFixed(4)} · Activity ${activeAction?.profile.fatigueTag|| (sleeping?'sleeping':'idle')}`;
  updateProgressionDiagnostics(c);
  getElement('recovery-value').textContent=c.recoveryThreshold+'%';getElement('sleep-allowance').textContent='Sleep allowance: '+formatDuration(sleepAllowance(c))+(autoSleepWaiting(c)?' · Waiting for '+formatDuration(fullSleep(c))+' allowance for Full Well Rested.':'');
  const b=getElement('sleep-button');b.textContent=sleeping?'Wake Up':'Sleep';b.disabled=!sleeping&&!!sleepReason(c);b.title=sleeping?'Wake immediately':sleepReason(c);
  getElement('stop-action').textContent=sleeping?'Wake Up':'Stop';
  if(sleeping)getElement('time-status').textContent=timeSpeed===0?'Simulation paused':`Sleeping at ${SLEEP_SPEED}× · free`;
}
for(const [id,key] of Object.entries({'recovery-activity':'recoveryActivity','recovery-threshold':'recoveryThreshold','sleep-threshold':'sleepThreshold','sleep-mode':'sleepMode','auto-sleep':'autoSleep'}))getElement(id).addEventListener('change',()=>{if(!character||!settleSimulation())return;const el=getElement(id);character[key]=el.type==='checkbox'?el.checked: ['recoveryThreshold','sleepThreshold'].includes(key)?Number(el.value):el.value;saveCharacter(true);updateBiologyUI();});
getElement('dev-toggle').onclick=()=>{
  if(!character || !settleSimulation()) return;
  character.devView=!character.devView;
  if(!character.devView && timeSpeed===100) setTimeSpeed(character,1);
  updateTimeDisplay();updateBiologyUI();saveCharacter(true);
};
getElement('dev-fill-bank').onclick=()=>{
  if(!character?.devView || !settleSimulation()) return;
  accumulateOfflineTime(character,24*3600);
  addSystemLog(character,'Developer: Time Bank replenished.');
  updateTimeDisplay();updateBiologyUI();renderSystemLog();saveCharacter(true);
};
function sleepPreview(){const h=Number(getElement('sleep-hours').value), seconds=Math.min(h*3600,sleepAllowance(character));getElement('sleep-preview').textContent=seconds>0?`${formatDuration(seconds)} world time · ${(seconds/(WORLD_TIME_SCALE*SLEEP_SPEED)).toFixed(1)} real seconds · no Time Bank cost`:'No sleep available';}
getElement('sleep-hours').oninput=sleepPreview;
getElement('sleep-button').onclick=()=>{if(!character||!settleSimulation())return;if(activeAction?.id==='sleeping'){finishSleep(character);saveCharacter(true);updateBiologyUI();return;}if(sleepReason(character))return;getElement('sleep-hours').value=Math.min(fullSleep(character),sleepAllowance(character))/3600;sleepPreview();getElement('sleep-dialog').showModal();};
getElement('sleep-cancel').onclick=()=>getElement('sleep-dialog').close();
getElement('sleep-confirm').onclick=()=>{if(settleSimulation()&&beginSleep(character,Number(getElement('sleep-hours').value)*3600)){getElement('sleep-dialog').close();resetSimulationClock();saveCharacter(true);updateBiologyUI();}};
character = loadCharacter();
if (character) enterGame();

function gameLoop() {
  updateSimulation(character);
  if (!character || document.hidden) return;
  if (character.history.length !== lastHistoryLength) {
    lastHistoryLength = character.history.length;
    if (document.querySelector('[data-tab="Journal"]')?.getAttribute('aria-current') === 'true') renderTab('Journal');
    saveCharacter(true);
  }
  updateResources();
  updateActiveAction();
  updateBiologyUI();
  updateActionButtons();
  updateActionStatistics();
  updateTimeDisplay();
  renderSystemLog();
  renderSkillNotification();
  renderGrowthUI();
  updateBiologyUI();
}
setInterval(gameLoop, GAME_UPDATE_INTERVAL);

const AUTOSAVE_INTERVAL = 30000;
setInterval(() => { if (character && !document.hidden) saveCharacter(true); }, AUTOSAVE_INTERVAL);

// Hidden time remains offline time, even if the player manually paused.
document.addEventListener('visibilitychange', () => {
  if (!character) return;
  if (document.hidden) {
    offlineStartedAt = Date.now();
    resetSimulationClock();
    saveCharacter(true);
    return;
  }
  if (offlineStartedAt !== null) {
    const offlineSeconds = Math.max(0, (Date.now() - offlineStartedAt) / 1000);
    const bankedSeconds = accumulateOfflineTime(character, offlineSeconds);
    if (bankedSeconds >= 1) addSystemLog(character, `Time Bank increased by ${formatDuration(bankedSeconds)}.`);
    offlineStartedAt = null;
  }
  // Preserve intentional pause; otherwise return at normal speed.
  timeSpeed = character.manualPause ? 0 : 1;
  resetSimulationClock();
  updateTimeDisplay();
  updateActiveAction();
  renderSystemLog();
  saveCharacter(true);
});

window.addEventListener('pagehide', () => {
  if (character && offlineStartedAt === null) {
    updateSimulation(character);
    saveCharacter(true);
  }
});

function renderGrowthUI(){
 const tab=document.querySelector('[data-tab][aria-current="true"]')?.dataset.tab; const signature=JSON.stringify([character.attributes,character.freePoints,character.skills.map(s=>s&&[s.level,s.refinements])]); if(signature!==lastGrowthView){lastGrowthView=signature;if(tab==='Skills'||tab==='Character')renderTab(tab); }
 for(const skill of character.skills.filter(Boolean)){const xp=document.querySelector(`[data-growth-xp="${skill.id}"]`);if(xp)xp.textContent=skill.level===100?'Mastered':skillBlocked(skill)?'Blocked':`${Math.floor(skill.experience)} / ${skillXPRequired(skill.level)}`;const budget=document.querySelector(`[data-growth-budget="${skill.id}"]`);if(budget)budget.textContent=skillBudget(skill).toFixed(2)+'%';}
 while (growthToasts.length) {
   let stack = document.getElementById('growth-toast-stack');
   if (!stack) { stack = document.createElement('div'); stack.id = 'growth-toast-stack'; stack.setAttribute('role', 'status'); stack.setAttribute('aria-live', 'polite'); document.body.append(stack); }
   const event = growthToasts.shift();
   const attribute = event.title.endsWith(' +1');
   const milestone = event.journal && (!attribute || event.message.includes('limits'));
   const duration = milestone ? 15000 : 10000;
   const toast = document.createElement('div');
   toast.className = 'growth-toast ' + (milestone ? 'toast-milestone' : attribute ? 'toast-attribute' : 'toast-skill');
   toast.style.setProperty('--toast-duration', duration + 'ms');
   const label = document.createElement('div'); label.className = 'toast-label'; label.textContent = milestone ? '◆ DEVELOPMENT MILESTONE' : attribute ? '◆ ATTRIBUTE INCREASE' : '◆ SKILL ADVANCEMENT';
   const title = document.createElement('strong'); title.className = 'toast-title'; title.textContent = event.title;
   const message = document.createElement('div'); message.className = 'toast-message'; message.textContent = event.message;
   const progress = document.createElement('div'); progress.className = 'toast-countdown'; progress.setAttribute('aria-hidden','true');
   toast.append(label,title,message,progress); stack.append(toast);
   setTimeout(() => toast.remove(), duration);
 }
 for(const skill of character.skills.filter(Boolean)){
   if(skillBlocked(skill))checkBreakthrough(character,skill);
   const panel=document.querySelector(`[data-breakthrough="${skill.id}"]`);
   if(!panel)continue;
   const html=skillBlocked(skill)?`<h4>${breakthroughReady(character,skill)?'Breakthrough available':'Breakthrough required'}</h4>${breakthroughPaths(skill).map(p=>`<p>${evaluateRequirement(character,p.rule,skill)?'✓':'○'} ${p.name}: ${p.rule.type==='dedication'?Math.min(p.rule.min,Math.floor(skill.breakthrough.effort))+' / '+p.rule.min+' effective minutes':p.description}</p>`).join('')}${refinementOptions(character,skill).map(choice=>`<button data-refine="${skill.id}" data-choice="${choice}">${choice}</button>`).join('')}`:'';
   if(panel.dataset.rendered!==html){panel.innerHTML=html;panel.dataset.rendered=html;}
 }
}
