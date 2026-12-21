'use strict';

const LOCK_ICON = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align: middle;"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`;
const getElement = (id) => document.getElementById(id);
let character = null;
let lastHistoryLength = 0;
let lastRenderedLog = '';
let lastGrowthView = '';
let displayedInventory, displayedExaminations, quickLedger, browsingId, draggedSkill;
let inventoryTarget;
const wideScreen = matchMedia('(min-width: 1400px)');
getElement('quick-inventory').open = wideScreen.matches;
wideScreen.addEventListener('change', () => { getElement('quick-inventory').open = wideScreen.matches; });
getElement('gold-lock').innerHTML = LOCK_ICON;

// A failed read must never look like an empty slot to autosave.
let lastStoredSave;
let blockedSave = false;

function saveCharacter(silent = false) {
  if (!character || blockedSave) return false;
  try {
    const now = Date.now();
    const raw = encodeSave(character, now);
    if (localStorage.getItem(SAVE_KEY) !== lastStoredSave) {
      getElement('save-status').textContent = 'The local save changed in another tab. Reload before continuing.';
      return false;
    }
    localStorage.setItem(SAVE_KEY, raw);
    lastStoredSave = raw;
    character.lastSavedAt = now;
    if (!silent) getElement('save-status').textContent = 'Character saved locally.';
    return true;
  } catch (error) {
    console.warn('Save failed', error);
    getElement('save-status').textContent = 'Save failed. Previous save unchanged. Keep this page open.';
    return false;
  }
}

function loadCharacter() {
  const notice = getElement('save-notice');
  try {
    lastStoredSave = localStorage.getItem(SAVE_KEY);
    if (lastStoredSave !== null) return decodeSave(lastStoredSave);
    if (localStorage.getItem(PREVIOUS_SAVE_KEY) !== null) {
      notice.hidden = false;
      notice.textContent = 'This version uses a separate save slot. Your earlier Growth save remains untouched. Create a new test character here.';
    }
  } catch (error) {
    blockedSave = true;
    getElement('name-form').hidden = true;
    notice.hidden = false;
    if (typeof lastStoredSave === 'string') {
      notice.textContent = (error.message === 'Incompatible save version'
        ? 'This save uses an incompatible version.' : 'This save is damaged or references unavailable content.') +
        ' It has been left untouched. Reload to retry or delete it to start over.';
      getElement('discard-save').hidden = false;
    } else {
      notice.textContent = 'Local storage is unavailable. Allow local storage and reload to try again.';
    }
  }
  return null;
}

function clearLocalSave() {
  try {
    if (localStorage.getItem(SAVE_KEY) !== lastStoredSave) return false;
    localStorage.removeItem(SAVE_KEY);
    lastStoredSave = null;
    return true;
  } catch { return false; }
}

getElement('discard-save').onclick = () => {
  if (!blockedSave || !confirm('Permanently delete the unreadable character save?')) return;
  if (clearLocalSave()) window.location.reload();
  else getElement('save-notice').textContent = 'Save could not be deleted. Reload to check its current state.';
};

// Full-width skill cards leave room for future effects and experience bars.
function renderSkills() {
  const occupied = getOccupiedSkillSlots(character);
  const capacity = character.skills.length;
  const order = orderedSkillIds(character);
  return `
    <h1>Skills</h1>
    <p>${occupied} / ${capacity} occupied · Class formation not yet available</p>
    <div class="track" role="progressbar" aria-label="Occupied skill slots" aria-valuemin="0" aria-valuemax="${capacity}" aria-valuenow="${occupied}">
      <div class="fill" style="--bar:#B8D0DF;width:${occupied / capacity * 100}%"></div>
    </div>
    <div class="skill-list">
      ${character.skills.map((_, index) => {
        const skill = character.skills.find(s => s && s.id === order[index]);
        const slotNumber = String(index + 1).padStart(2, '0');
        if (!skill) return `<article class="tile skill-empty"><span>Slot ${slotNumber}</span><span class="muted">Awaiting discovery</span></article>`;
        return `<div class="skill-row" data-row="${skill.id}">
          <div class="move-tools" aria-label="Order ${escapeContent(SKILLS[skill.id].name)}">
            <span draggable="true" class="grip" title="Drag to reorder" aria-hidden="true">⠿</span>
            <button data-move="-1" ${index ? '' : 'disabled'}>Move Up</button>
            <button data-move="1" ${index + 1 < occupied ? '' : 'disabled'}>Move Down</button>
          </div>${renderSkillCard(skill, slotNumber)}</div>`;
      }).join('')}
    </div>
    <details id="declined-bank" ${getElement('declined-bank')?.open ? 'open' : ''}>
    <summary>Declined Skill Bank (${Object.keys(character.declinedSkills).length})</summary>
    <p class="muted">Further relevant activity may allow you to rediscover previously declined skills.</p>
    <div class="declined-skills">
      ${Object.entries(character.declinedSkills).map(([skillId, record]) => {
        const enabled = isRediscoveryEnabled(character, skillId);
        return `<article class="tile">
          <div class="skill-heading"><h3>${escapeContent(SKILLS[skillId].name)}</h3><span class="skill-rarity">${escapeContent(SKILLS[skillId].rarity)}</span></div>
          <p class="muted">Declined ${record.timesDeclined} ${record.timesDeclined === 1 ? 'time' : 'times'}</p>
          <label class="rediscovery-control"><input type="checkbox" data-rediscovery="${skillId}" ${enabled ? 'checked' : ''}> Allow rediscovery</label>
          <p class="muted" data-rediscovery-status="${skillId}">${rediscoveryStatus(enabled)}</p>
        </article>`;
      }).join('') || '<p>No declined skills.</p>'}
    </div></details>`;
}

function rediscoveryStatus(enabled) {
  return enabled ? 'Relevant activities can lead to rediscovery.' : 'Rediscovery suspended. This skill will not interrupt activities.';
}

function updateQuickInventory() {
  if (quickLedger === character.inventory) return;
  quickLedger = character.inventory;
  getElement('recent-items').innerHTML = character.recentItems.map(id =>
    `<button data-recent="${id}"><span>${escapeContent(SemitaeContent.get('item', id).name)}</span>
      <strong>×${character.inventory[id].toLocaleString()}</strong></button>`).join('') ||
    '<p class="muted">New acquisitions will appear here.</p>';
}

function inventoryView() {
  const owned = SemitaeContent.list('item').filter(item => character.inventory[item.id] || item.id === inventoryTarget);
  const cards = owned.map(item => {
    const score = character.examinations[item.id] ?? 0;
    const facts = item.data.properties ?? [];
    const details = facts.map((fact,i) => i < Math.floor(score) ? escapeContent(fact) : 'Not yet revealed');
    return `<article class="tile" tabindex="-1" data-entry="${item.id}"><h3>${escapeContent(item.name)}</h3>
      <strong data-item="${item.id}">${character.inventory[item.id].toLocaleString()}</strong>
      ${item.data.classification ? '<p>' + escapeContent(item.data.classification) + ' · ' +
        escapeContent(SemitaeContent.get('rarity', item.data.rarity).name) + '</p>' : ''}
      <p data-properties="${item.id}">Properties · ${details.join(' · ') || 'Undefined'}</p>
      <button data-examine="${item.id}">Examine</button></article>`;
  });
  return '<h1>Inventory</h1><p>Examination repeats without consuming the item. ' +
    'Identify can reveal more detail. Weapons cannot be equipped yet.</p>' +
    '<p class="muted">Rarity is shown where defined. Magical characteristics and condition are undefined.</p>' +
    '<p id="examine-cost"></p><div class="tiles">' + (cards.join('') || '<p>Your inventory is empty.</p>') + '</div>';
}

function updateExaminationButtons() {
  const label = getElement('examine-cost');
  if (!label) return;
  const profile = actionProfile(character, 'examineItem');
  const missing = shortages(character, profile);
  const text = Number((profile.duration / 60).toFixed(2)) + ' world min · ' + profile.focusCost.toFixed(2) +
    ' Focus per examination' + (missing.length ? ' · Insufficient Focus' : '');
  if (label.textContent !== text) label.textContent = text;
  for (const button of document.querySelectorAll('[data-examine]')) {
    const active = activeAction?.itemId === button.dataset.examine;
    button.disabled = !character.inventory[button.dataset.examine] || active || !!missing.length || activeAction?.id === 'sleeping';
    const title = active ? 'Examining' : 'Examine';
    if (button.textContent !== title) button.textContent = title;
  }
}

function renderTab(tab, target) {
  inventoryTarget = tab === 'Inventory' ? target : undefined;
  browsingId = null;
  document.querySelectorAll('[data-tab]').forEach((button) => {
    button.setAttribute('aria-current', String(button.dataset.tab === tab));
  });
  let html = '';
  switch (tab) {
    case 'Village':
      renderLocation(STARTING_LOCATION);
      return;
    case 'Character':
      html = `<h1>Attributes</h1><p class="muted">Free attribute points: ${character.freePoints}</p>
        <div class="attributes">${Object.entries(ATTRIBUTE_GROUPS).map(([groupName, attributes]) => `
          <section><h2>${groupName}</h2>${attributes.map((name) => `<div class="stat"><span>${name === 'Focus' ? 'Focus (FOC)' : name}</span><strong>${character.attributes[name]}</strong><button data-allocate="${name}" ${character.freePoints ? "" : "disabled"}>+1</button><small>Natural ${character.attributeSources[name].natural}/3 · Racial ${character.attributeSources[name].racial}</small></div>`).join('')}</section>`).join('')}</div>`;
      break;
    case 'Skills':
      html = renderSkills();
      break;
    case 'Inventory':
      displayedInventory = character.inventory;
      displayedExaminations = character.examinations;
      html = inventoryView();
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
          return `<article class="tile journal-entry"><p class="eyebrow">AGE ${entry.age} · ${formatWorldTime(entry.worldTime ?? 0)}</p><h3>${escapeContent(milestone.title)}</h3><p>${escapeContent(milestone.description)}</p></article>`;
        }).join('')}</div>`;
      break;
  }
  getElement('content').innerHTML = html;
  if (tab === 'Inventory') updateExaminationButtons();
}

function renderResources() {
  getElement('resources').innerHTML = Object.entries(RESOURCE_DEFINITIONS).map(([name, definition]) => `
    <div class="resource"><span id="resource-${name}-value"></span><div class="track"><div id="resource-${name}-bar" class="fill" style="--bar:${definition.color}"></div></div></div>`).join('');
  updateResources();
}

function updateResources() {
  if (!character) return;
  updateQuickInventory();
  Object.entries(RESOURCE_DEFINITIONS).forEach(([name, definition]) => {
    const current = character.resources[name];
    const maximum = definition.maximum;
    const percentage = Math.max(0, Math.min(100, current / maximum * 100));
    getElement(`resource-${name}-value`).textContent = `${name} · ${current.toFixed(1)} / ${maximum}`;
    getElement(`resource-${name}-bar`).style.width = `${percentage}%`;
  });
}

function gatheringFeedback(profile) {
  const stats = character.actionStatistics[profile.id];
  const rate = Number((profile.successChance * 100).toFixed(3));
  const last = stats?.completedCycles ? 'Last attempt — ' + (stats.lastSuccess ? 'Success' : 'Unsuccessful')
    : 'No attempts yet';
  return rate + '% chance · ' + (stats?.successes ?? 0) + ' of ' +
    (stats?.completedCycles ?? 0) + ' successful · ' + last;
}

function updateActiveAction() {
  const outcome = getElement('gathering-result');
  const activity = (suspendedAction ?? activeAction)?.profile;
  const feedback = activity?.successChance != null ? gatheringFeedback(activity) : '';
  if (feedback !== outcome.textContent) outcome.textContent = feedback;
  outcome.hidden = !feedback;
  const status = activeAction?.profile.selection ? learningNotice(character, activeAction.profile) : actionStatus;
  const message = (timeSpeed === 0 ? 'Simulation paused. ' : '') + status;
  if (getElement('action-status').textContent !== message) getElement('action-status').textContent = message;
  const waiting = waitingAction();
  const link = getElement('resume-link');
  link.hidden = !waiting;
  if (waiting) link.textContent = 'Waiting · ' + sessionName(waiting);
  getElement('action-name').disabled = getElement('action-location').disabled =
    !activeAction || activeAction.id === 'sleeping';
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
  getElement('action-name').textContent = sessionName(activeAction);
  getElement('action-location').textContent = activeAction.itemId ? 'Inventory' : action.location;
  getElement('action-progress').style.width = `${percentage}%`;
  getElement('action-time').textContent = `${elapsedSeconds.toFixed(1)} / ${durationSeconds.toFixed(1)}s`;
  getElement('action-percent').textContent = `${Math.floor(percentage)}%`;
  getElement('action-cycles').textContent = `Completed cycles: ${activeAction.completedCycles}${suspendedAction ? ` · Original activity: ${suspendedAction.completedCycles}` : ""}`;
  getElement('stop-action').disabled = false;
}

function updateActionButtons() {
  updateExaminationButtons();
  document.querySelectorAll('[data-action]').forEach((button) => {
    const action = WORLD.offering(button.dataset.offering);
    const isActive = activeAction?.offeringId === action.offeringId;
    const remote = action.locationId !== character.locationId;
    const canPerform = !remote && activeAction?.id !== 'sleeping' && canPerformAction(character, action);
    const blocked = productionBlock(character, action);
    const missing = !isActive && !canPerform ? shortages(character, actionProfile(character, action.id, action.offeringId)) : [];
    const reason = missing.length ? 'Insufficient ' + missing.join(' and ') : '';
    button.textContent = isActive ? 'Active' : remote ? 'Visit first' : blocked ? 'Missing materials' : reason || 'Begin';
    button.disabled = isActive || !canPerform;
    const recipe = button.closest('.action-tile').querySelector('[data-recipe]');
    if (recipe) {
      const stack = ({ item, quantity }) => quantity + ' × ' + SemitaeContent.get('item', item).name +
        ' (owned ' + (character.inventory[item] ?? 0).toLocaleString() + ')';
      const required = action.inputs ? 'Requires ' + action.inputs.map(stack).join(' + ') + ' → ' : '';
      let line = required + (action.successChance === undefined ? 'Produces ' : 'On success · ') + action.products.map(stack).join(" + ");
      if (action.inputs) {
        const cycles = materialLimit(character, action.inputs);
        if (action.products.length > 1) {
          line += ' · Maximum cycles from materials: ' + cycles.toLocaleString();
        } else {
          const units = cycles * action.output.quantity;
          line += ' · Maximum from materials: ' + units.toLocaleString() + (units === 1 ? ' unit' : ' units') +
            ' (' + cycles.toLocaleString() + (cycles === 1 ? ' cycle)' : ' cycles)');
        }
      }
      if (recipe.textContent !== line) recipe.textContent = line;
    }
    button.title = blocked || (!offeringAvailable(character, action) ? 'Not yet available' : reason);
  });
}

function updateActionStatistics() {
  document.querySelectorAll('[data-action-count]').forEach((element) => {
    const count = (character.actionStatistics[element.dataset.actionCount]?.completedCycles ?? 0).toLocaleString();
    if (element.textContent !== count) element.textContent = count;
  });
}

function updateActionDurations() {
  for (const button of document.querySelectorAll('[data-offering]')) {
    const { action: id, offering } = button.dataset;
    const tile = button.closest('.action-tile');
    const profile = activeAction?.offeringId === offering ? activeAction.profile : actionProfile(character, id, offering);
    const requirements = tile.querySelector('[data-learning]');
    if (requirements) {
      const line = learningText(profile);
      if (requirements.textContent !== line) requirements.textContent = line;
    }
    if (profile.successChance !== null) {
      const message = gatheringFeedback(profile);
      const result = tile.querySelector('[data-outcome]');
      if (result.textContent !== message) result.textContent = message;
    }
    const costs = [profile.staminaCost.toFixed(2) + ' SP'];
    if (profile.manaCost || profile.output || profile.selection?.id === 'enchanting') costs.push(profile.manaCost.toFixed(2) + ' Mana');
    if (profile.focusCost || profile.output || profile.selection?.id === 'enchanting') costs.push(profile.focusCost.toFixed(2) + ' Focus');
    if (profile.id === 'manaRecovery') costs.push('+' + RESOURCE_DEFINITIONS.Mana.dedicated * 100 + '% Mana/min');
    if (profile.id === 'meditation') costs.push('+' + (profile.focusRecovery * RESOURCE_DEFINITIONS.Focus.dedicated * 100).toFixed(2) + '% Focus/min');
    tile.querySelector('[data-action-cost]').textContent = costs.join(' · ');
    const duration = profile.duration / WORLD_TIME_SCALE / getDisplayTimeSpeed();
    tile.querySelector('[data-action-duration]').textContent = Number(duration.toFixed(2)) + 's' +
      (profile.output || profile.selection || profile.manaCost || profile.focusCost || profile.id === 'manaRecovery' ? ' · ' + Number((profile.duration / 60).toFixed(2)) + ' world min' : '');
    tile.querySelector('[data-action-benefits]').textContent = Object.entries(contextualBenefits(character, id))
      .filter(([key, value]) => key !== 'success' && value > 0)
      .map(([key, value]) => `${BENEFIT_LABELS[key] ?? key}: +${(value * 100).toFixed(2)}%`).join(' · ');
  }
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

function enterGame(session = null) {
  character.actionStatistics ??= {};
  character.systemLog ??= [];
  initializeTime(character);
  initializeSkills(character);
  initializeGrowth(character);
  initializeBiology(character);
  applySession(session);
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
  resetSimulationClock();
  renderResources();
  updateActiveAction();
  updateTimeDisplay();
  renderSystemLog();
  document.querySelector('[data-tab="Village"]').textContent = WORLD.location(STARTING_LOCATION).name;
  const locationId = character.locationId;
  renderTab('Village');
  if (locationId !== STARTING_LOCATION) renderLocation(locationId);
  saveCharacter(true);
  renderSkillNotification();
}

getElement('name-form').addEventListener('submit', (event) => {
  event.preventDefault();
  if (blockedSave) return;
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

// Directory membership is presentation only. Unknown authored sites join In Town.
const regions = {
  town: ['In Town', 'Homes, village services and workshops.', ['villageSquare','yourHome','generalStore','blacksmith',
    'carpentersWorkshop','library','temple','tavern','herbalist','magesWorkshop','tannery','tailorsWorkshop','jewelersWorkshop']],
  outskirts: ['Outskirts of Town', 'Visit the Training Yard or follow the river.', ['trainingYard','riverbank','outskirts']],
  mines: ['Northern Mines', 'Gather stone, metals and gemstones.', ['ironMine']],
  fields: ['Farmlands', 'Tend the fields, harvest crops and mill wheat.', ['farmlands']],
  woods: ['Woodlands', 'Gather timber, follow trails and hunt wildlife.', ['woodlands','loggingGrounds','woodlandTrails',
    'woodlandMeadows','huntingGrounds','deepWoodlands']],
};
const regionFor = new Map();
for (const [key, [, , ids]] of Object.entries(regions)) {
  for (const id of ids) regionFor.set(id, key);
}
for (const place of WORLD.children(STARTING_LOCATION)) {
  if (!regionFor.has(place.id)) {
    regionFor.set(place.id, 'town');
    regions.town[2].push(place.id);
  }
}

function breadcrumbs(region, ancestors = []) {
  const links = ['<button data-browse="gwendon">Gwendon</button>'];
  if (region) links.push(`<button data-region="${region}">${regions[region][0]}</button>`);
  for (const place of ancestors) links.push(`<button data-browse="${place.id}">${escapeContent(place.name)}</button>`);
  return '<nav class="crumbs" aria-label="Breadcrumb">' + links.join('<span aria-hidden="true">›</span>') + '</nav>';
}

function renderRegion(key) {
  if (key === 'fields') return renderLocation('farmlands');
  browsingId = null;
  const [name, description, ids] = regions[key];
  getElement('content').innerHTML = breadcrumbs(null) + `<h1>${name}</h1><p>${description}</p>
    <div class="tiles">${ids.map(id => WORLD.location(id)).filter(Boolean).map(locationTile).join('')}</div>`;
}

function regionCards() {
  return Object.entries(regions).map(([key, [name, description]]) =>
    `<article class="tile"><h3>${name}</h3><p>${description}</p>
    <button data-region="${key}" aria-label="Browse ${name}">Browse</button></article>`).join('');
}

// From a browsed directory, an explicit Visit still traverses each original timed leg.
function visitStops(from, to) {
  if (from === to) return [];
  const exit = WORLD.location(from)?.data.travel?.from;
  const entry = WORLD.location(to)?.data.travel?.from;
  return [...new Set([exit, entry, to].filter(id => id && id !== from))];
}
function visitSeconds(to) {
  let from = character.locationId, seconds = 0;
  for (const id of visitStops(from, to)) {
    seconds += travelSeconds(from, id);
    from = id;
  }
  return seconds;
}
function visitLocation(id) {
  if (!locationAvailable(character, WORLD.location(id)) || !settleSimulation()) return;
  if (activeAction?.id === 'sleeping' && visitSeconds(id)) {
    actionStatus = 'Wake up before travelling.';
    return;
  }
  for (const stop of visitStops(character.locationId, id)) {
    if (!travelTo(character, stop)) return;
  }
  renderLocation(id);
  updateResources();
  updateTimeDisplay();
  saveCharacter(true);
}
function tripLabel(to) {
  const seconds = visitSeconds(to);
  return seconds ? ' · ' + seconds / 60 + ' world min' : '';
}

function waitingAction() {
  return suspendedAction ?? beforeSleep?.suspended ?? beforeSleep?.active;
}

function sessionName(job) {
  return job.itemId ? 'Examine ' + SemitaeContent.get('item', job.itemId).name : job.profile.name;
}

function revealCard(node) {
  if (!node) return;
  getElement('content').querySelector('.target-card')?.classList.remove('target-card');
  node.classList.add('target-card');
  node.tabIndex = -1;
  node.focus({ preventScroll: true });
  node.scrollIntoView({ block: 'center' });
}

function showItem(id) {
  renderTab('Inventory', id);
  revealCard(document.querySelector('[data-entry="' + id + '"]'));
}

function showSession(job, focus) {
  if (!job || job.id === 'sleeping') return;
  if (job.itemId) return showItem(job.itemId);
  renderTab('Village');
  renderLocation(job.profile.locationId, focus ? job.offeringId : undefined);
  if (focus) revealCard(document.querySelector('[data-offering="' + job.offeringId + '"]')?.closest('.action-tile'));
  else getElement('content').scrollIntoView({ block: 'start' });
}
getElement('action-name').onclick = () => showSession(activeAction, true);
getElement('action-location').onclick = () => showSession(activeAction, false);
getElement('resume-link').onclick = () => showSession(waitingAction(), true);
getElement('recent-items').onclick = event => {
  const row = event.target.closest('[data-recent]');
  if (row) showItem(row.dataset.recent);
};

function locationTile(place) {
  const locked = !locationAvailable(character, place);
  return `<article class="tile"><h3>${escapeContent(place.name)}</h3><p>${escapeContent(place.data.description)}</p>
    <button data-location="${place.id}" ${locked ? 'disabled title="Not yet available" aria-label="Not yet available"' : ''}>${locked ? LOCK_ICON : 'Visit' + tripLabel(place.id)}</button>
  </article>`;
}

// Group only the configurations actually offered here. A preference is an
// activity ID, while the running session continues to own its offering ID.
function selectionControls(action, choices) {
  const s = action.selection;
  const subjects = new Map();
  for (const option of choices) {
    if (!subjects.has(option.selection.subject)) subjects.set(option.selection.subject, option);
  }
  function select(label, field, options) {
    const entries = options.map(o => {
      const selected = o.selection[field] === s[field] ? ' selected' : '';
      return `<option value="${o.offeringId}"${selected}>${escapeContent(o.selection[field])}</option>`;
    });
    return `<label>${label}<select data-practice="${field}">${entries.join('')}</select></label>`;
  }
  if (action.output || s.id === 'enchanting') {
    const label = action.wildlife ? 'Target' : ['skinning','butchering'].includes(s.id) ?
      'Carcass source' : action.output ? 'Product' : 'Practice';
    return '<div class="practice-controls">' + select(label, 'subject', choices) + '</div>';
  }
  const focuses = choices.filter(o => o.selection.subject === s.subject);
  return '<div class="practice-controls">' + select('Subject', 'subject', [...subjects.values()]) +
    select(s.id === 'libraryStudy' ? 'Approach' : 'Focus', 'focus', focuses) + '</div>';
}

function offeringList(offerings, selectedOffering) {
  const groups = new Map();
  for (const action of offerings) {
    const key = action.selection?.id ?? action;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(action);
  }
  return [...groups].map(([key, choices]) => {
    const job = suspendedAction ?? beforeSleep?.suspended ?? beforeSleep?.active ?? activeAction;
    const selected = choices.find(o => o.offeringId === selectedOffering) ??
      choices.find(o => o.selection && o.id === character.selections[key]) ??
      choices.find(o => o.offeringId === job?.offeringId) ?? choices[0];
    return offeringTile(selected, choices);
  }).join('');
}

function learningText(action) {
  const rules = Object.entries(action.learning ?? {});
  if (!rules.length) return 'No learning prerequisites.';
  return rules.map(([id, rule]) => {
    const requirement = rule.type === 'skillLevel' ? SKILLS[rule.skillId].name + ' level ' + rule.min :
      'additional learning qualifications';
    return SKILLS[id].name + ' progression requires ' + requirement +
      (canLearn(character, action, id) ? ' (met).' : ' (unmet).');
  }).join(' ') + ' You can always attempt the exercise.';
}

function offeringTile(action, choices) {
  const count = character.actionStatistics[action.id]?.completedCycles ?? 0;
  return `<article class="tile action-tile">
    <div class="action-heading"><h3>${escapeContent(action.selection?.name ?? action.name)}</h3>
      <div class="action-statistics"><strong data-action-count="${action.id}">${count.toLocaleString()}</strong>
        <span class="muted">Completed</span></div>
    </div>
    ${action.selection ? selectionControls(action, choices) : ''}
    <p>${escapeContent(action.description)}</p>
    ${action.selection || Object.keys(action.learning).length ? '<p class="muted" data-learning></p>' : ''}
    ${action.output ? '<p class="recipe" data-recipe></p>' : ''}
    ${action.successChance !== undefined ? '<p class="current" data-outcome role="status"></p>' : ''}
    <div class="action-details">
      <span class="muted" data-action-duration="${action.id}"></span>
      <span class="stamina-cost" data-action-cost="${action.id}"></span>
      <span class="muted" data-action-benefits="${action.id}"></span>
      <button data-action="${action.id}" data-offering="${action.offeringId}">Begin</button>
    </div>
  </article>`;
}

function renderLocation(id, selectedOffering) {
  const place = WORLD.location(id);
  if (!locationAvailable(character, place)) return;
  browsingId = id;
  const root = id === STARTING_LOCATION;
  const parent = WORLD.location(place.data.parent?.id);
  let anchor = place;
  const ancestors = [];
  while (!regionFor.has(anchor.id) && anchor.data.parent && anchor.data.parent.id !== STARTING_LOCATION) {
    anchor = WORLD.location(anchor.data.parent.id);
    ancestors.unshift(anchor);
  }
  const region = regionFor.get(anchor.id);
  const children = WORLD.children(id).filter(c => !regionFor.has(c.id));
  const offerings = WORLD.offeringsAt(id).filter(a => a.id !== 'examineItem');
  const remote = !root && id !== character.locationId;
  getElement('content').innerHTML = `
    ${root ? '<p class="eyebrow">YOUR JOURNEY BEGINS</p>' : breadcrumbs(region === 'fields' ? null : region, ancestors)}
    <h1>${escapeContent(place.name)}</h1><p>${escapeContent(place.data.description)}</p>
    ${root ? '<p class="muted">Current location · ' + escapeContent(WORLD.location(character.locationId).name) + '</p>' : ''}
    ${remote ? `<button data-location="${id}">Visit ${escapeContent(place.name)}${tripLabel(id)}</button>` : ''}
    ${root || children.length ? `<div class="tiles">${root ? regionCards() : children.map(locationTile).join('')}</div>` : ''}
    ${offerings.length ? `<div class="action-list">${offeringList(offerings, selectedOffering)}</div>` : ''}
    ${!root && !children.length && !offerings.length ? '<p class="muted">Actions will unlock in a future release.</p>' : ''}
    ${parent && !root && !remote ? `<button id="back" data-location="${parent.id}">Return to ${escapeContent(parent.name)}${tripLabel(parent.id)}</button>` : ''}`;
  updateActionButtons();
  updateActionDurations();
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

function reorderSkills(id, index, direction) {
  if (!moveSkill(character, id, index)) return;
  renderTab('Skills');
  saveCharacter(true);
  const row = document.querySelector('[data-row="' + id + '"]');
  const button = row.querySelector('[data-move="' + direction + '"]:enabled') ?? row.querySelector('[data-move]:enabled');
  button?.focus({ preventScroll: true });
  row.scrollIntoView({block:'nearest'});
}

const contentPanel = getElement('content');
contentPanel.addEventListener('dragstart', event => {
  if (!event.target.closest('.grip')) return;
  draggedSkill = event.target.closest('[data-row]').dataset.row;
  event.dataTransfer.effectAllowed = 'move';
  event.dataTransfer.setData('text/plain', draggedSkill);
});
function dragTarget(event) {
  const row = event.target.closest('[data-row]');
  if (!draggedSkill || !row) return;
  event.preventDefault();
  return row;
}
contentPanel.addEventListener('dragover', event => {
  const row = dragTarget(event);
  contentPanel.querySelector('.drop-target')?.classList.remove('drop-target');
  row?.classList.add('drop-target');
});
contentPanel.addEventListener('drop', event => {
  const row = dragTarget(event);
  if (!row) return;
  const id = draggedSkill;
  draggedSkill = null;
  row.classList.remove('drop-target');
  reorderSkills(id, orderedSkillIds(character).indexOf(row.dataset.row));
});
document.addEventListener('dragend', () => {
  draggedSkill = null;
  contentPanel.querySelector('.drop-target')?.classList.remove('drop-target');
});

contentPanel.addEventListener('click', (event) => {
  const move = event.target.closest('[data-move]');
  if (move) {
    const id = move.closest('[data-row]').dataset.row;
    return reorderSkills(id, orderedSkillIds(character).indexOf(id) + Number(move.dataset.move), move.dataset.move);
  }
  const region = event.target.closest('[data-region]');
  const browse = event.target.closest('[data-browse]');
  if (region || browse) {
    if (region) renderRegion(region.dataset.region);
    else renderLocation(browse.dataset.browse);
    contentPanel.scrollIntoView({ block: 'start' });
    return;
  }
  const refinement = event.target.closest('[data-refine]');
  if(refinement){if(settleSimulation() && resolveRefinement(character,refinement.dataset.refine,refinement.dataset.choice)){renderTab('Skills');saveCharacter(true);}return;}
  const allocation = event.target.closest('[data-allocate]');
  if (allocation && settleSimulation() && allocateGrowthPoint(character, allocation.dataset.allocate)) { renderTab('Character'); saveCharacter(true); return; }
  const examine = event.target.closest('[data-examine]');
  if (examine && !examine.disabled && settleSimulation()) {
    if (startAction(character, 'examineItem', 'examineItem', examine.dataset.examine)) {
      updateActiveAction();
      updateExaminationButtons();
      saveCharacter(true);
    }
    return;
  }
  const actionButton = event.target.closest('[data-action]');
  if (actionButton && !actionButton.disabled) {
    if (!settleSimulation()) return;
    startAction(character, actionButton.dataset.action, actionButton.dataset.offering);
    updateActiveAction();
    updateActionButtons();
    return;
  }
  const locationButton = event.target.closest('[data-location]');
  if (locationButton && !locationButton.disabled) visitLocation(locationButton.dataset.location);
});

// Delegation keeps the checkbox functional after the Skills tab is rerendered.
getElement('content').addEventListener('change', (event) => {
  const selector = event.target.closest('[data-practice]');
  if (selector && character) {
    const action = WORLD.offering(selector.value);
    if (!action?.selection || action.locationId !== browsingId) return;
    character.selections[action.selection.id] = action.id;
    const field = selector.dataset.practice;
    const tile = selector.closest('.action-tile');
    const choices = WORLD.offeringsAt(action.locationId).filter(o => o.selection?.id === action.selection.id);
    const container = tile.parentElement;
    tile.outerHTML = offeringTile(action, choices);
    updateActionButtons();
    updateActionDurations();
    container.querySelector('[data-offering="' + action.offeringId + '"]').closest('.action-tile')
      .querySelector('[data-practice="' + field + '"]').focus({ preventScroll: true });
    saveCharacter(true);
    return;
  }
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
  if (!clearLocalSave()) { getElement('save-status').textContent = 'Unable to delete local save. Reload to retry.'; return; }
  applySession(null);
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
  const id=session?.id, action=WORLD.offering(session?.offeringId);
  const effect=action ? activityEffectiveness(c, action) : fatigueEffect(c);
  const training=session?.profile.training??0;
  const minutes=action?action.duration/60:0;
  const fmt=(n,d=4)=>Number(n).toFixed(d);
  const render=(target,lines)=>{const el=getElement(target);const value=lines.join('\n');if(el.textContent!==value){el.style.whiteSpace='pre-line';el.textContent=value;}};
  const skills=[`Current activity: ${action?.name??'None'}`, 'Projected next-cycle gains (current modifiers)'];
  for(const skill of c.skills.filter(Boolean)){
    const rate=canLearn(c,action,skill.id) ? action?.experience[skill.id]??0 : 0;
    const familiar=skill.familiarity?.[id]??0;
    const multiplier=familiarityMultiplier(id,familiar);
    const base=rate*minutes, xp=growthSkillXP(id,skill.id,minutes,familiar,(1+training)*effect,action);
    const required=skillXPRequired(skill.level), blocked=skillBlocked(skill);
    skills.push('',`${SKILLS[skill.id].name} · Lv. ${skill.level}`,skill.level>=100?'Mastered':`XP: ${fmt(skill.experience,2)} / ${required}`);
    const effects = skillEffects(skill);
    skills.push(`Budget ${fmt(effects.budget)} | inherent ${fmt(effects.inherentBudget)} | refinable ${fmt(effects.refinableBudget)}`,
      'Weights ' + effects.shares.join(' / '), 'Allocation ' + JSON.stringify(effects.specialization));
    if (blocked) {
      for (const path of breakthroughPaths(skill)) {
        const result = evaluateRequirement(c, path.rule, skill) ? 'met' : 'unmet';
        skills.push(skill.id + ' / ' + path.name + ' ' + result + ' ' + JSON.stringify(path.rule));
      }
      for (const option of refinementDefinitions(skill.id)) {
        if (!refinementDiscovered(c, skill, option)) continue;
        const rule = refinementRule(option, skill.level);
        const result = !rule || evaluateRequirement(c, rule, skill) ? 'qualified' : 'unqualified';
        skills.push(skill.id + ' / ' + option.id + ' ' + result + ' ' + JSON.stringify(rule ?? 'open'));
      }
    }
    if(blocked){skills.push(`Dedication: ${fmt(skill.breakthrough.effort,2)}`,breakthroughReady(c,skill)?'Refinement available':'Breakthrough required');continue;}
    if(skill.level>=100||!rate){skills.push('No XP from current activity');continue;}
    skills.push(`Base XP/cycle: ${fmt(base)}`,`Familiarity: ${fmt(familiar,2)} world min`, `Familiarity multiplier: ${fmt(multiplier,6)}×`, `XP floor: ${fmt(familiarityFloor(id)*100,1)}%`, `Fatigue effectiveness: ${fmt(effect*100,2)}%`, `Training bonus: +${fmt(training*100,2)}%`, `Effective XP/cycle: ${fmt(xp,6)}`, `Cycles to next level at current rate: ${xp>0?Math.ceil(Math.max(0,required-skill.experience)/xp).toLocaleString():'—'}`);
  }
  if(!c.skills.some(Boolean))skills.push('No acquired skills.');
  render('skill-diagnostics',skills);
  const attributes=['Current activity: '+(action?.name??'None'),'Projected effort per completed cycle'];
  for(const [name,a] of Object.entries(c.attributeSources)){
    const rate=action?.effort[name]??0, gain=growthEffort(id,name,minutes,(1+training+(session?.profile.attributeTraining??0))*effect);
    attributes.push('',`${name} · ${c.attributes[name]} · Natural +${a.natural}/3`);
    if(a.natural>=3){attributes.push('Natural cap reached');continue;}
    const required=NATURAL_THRESHOLDS[a.natural];
    attributes.push(`Effort: ${fmt(a.effort,2)} / ${required}`,`Effort/cycle: ${fmt(gain)}`,`Cycles to next point: ${gain>0?Math.ceil(Math.max(0,required-a.effort)/gain).toLocaleString():'—'}`);
  }
  render('attribute-diagnostics',attributes);
}

function syncBiologyControls(){
  for(const [id,key] of Object.entries({'recovery-activity':'recoveryActivity','recovery-threshold':'recoveryThreshold','mana-threshold':'manaThreshold','focus-threshold':'focusThreshold','sleep-threshold':'sleepThreshold','sleep-mode':'sleepMode'}))getElement(id).value=character[key];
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
  getElement('mana-value').textContent=c.manaThreshold+'%';
  getElement('focus-value').textContent=c.focusThreshold+'%';
  getElement('recovery-value').textContent=c.recoveryThreshold+'%';getElement('sleep-allowance').textContent='Sleep allowance: '+formatDuration(sleepAllowance(c))+(autoSleepWaiting(c)?' · Waiting for '+formatDuration(fullSleep(c))+' allowance for Full Well Rested.':'');
  const b=getElement('sleep-button');b.textContent=sleeping?'Wake Up':'Sleep';b.disabled=!sleeping&&!!sleepReason(c);b.title=sleeping?'Wake immediately':sleepReason(c);
  getElement('stop-action').textContent=sleeping?'Wake Up':'Stop';
  if(sleeping)getElement('time-status').textContent=timeSpeed===0?'Simulation paused':`Sleeping at ${SLEEP_SPEED}× · free`;
}
for(const [id,key] of Object.entries({'recovery-activity':'recoveryActivity','recovery-threshold':'recoveryThreshold','mana-threshold':'manaThreshold','focus-threshold':'focusThreshold','sleep-threshold':'sleepThreshold','sleep-mode':'sleepMode','auto-sleep':'autoSleep'}))getElement(id).addEventListener('change',()=>{if(!character||!settleSimulation())return;const el=getElement(id);character[key]=el.type==='checkbox'?el.checked: ['recoveryThreshold','manaThreshold','focusThreshold','sleepThreshold'].includes(key)?Number(el.value):el.value;saveCharacter(true);updateBiologyUI();});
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
function startGame() {
  const saved = loadCharacter();
  if (saved) {
    character = saved.character;
    enterGame(saved.session);
  }
}
startGame();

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
 const tab = document.querySelector('[data-tab][aria-current="true"]')?.dataset.tab;
 if (tab === 'Inventory' && (displayedInventory !== character.inventory || displayedExaminations !== character.examinations)) {
   displayedInventory = character.inventory;
   renderTab(tab, inventoryTarget);
 }
 const signature = JSON.stringify([character.attributes, character.freePoints,
   character.skills.map(skill => skill && [skill.id, skill.level, skill.refinements])]);
 if (!draggedSkill && signature !== lastGrowthView) {
   lastGrowthView = signature;
   if (tab === 'Skills' || tab === 'Character') renderTab(tab);
 }
 for (const skill of character.skills.filter(Boolean)) {
   if (skillBlocked(skill)) checkBreakthrough(character, skill);
   if (tab === 'Skills') updateSkillCard(skill);
 }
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
}
