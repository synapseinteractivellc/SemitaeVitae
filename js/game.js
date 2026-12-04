'use strict';

// The localStorage key used for the integration prototype's saved character.
const SAVE_KEY = 'semitae-vitae.integration.v1';

// Lock icon used for unavailable features and locations.
const LOCK_ICON = `
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    style="vertical-align: middle;"
  >
    <rect x="3" y="11" width="18" height="11" rx="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </svg>
`;

// Short helper for retrieving elements used throughout this script.
const getElement = (id) => document.getElementById(id);

const ATTRIBUTE_GROUPS = {
  Physical: [
    'Vitality',
    'Endurance',
    'Strength',
    'Agility',
    'Perception',
    'Reaction',
  ],
  Mental: [
    'Resistance',
    'Willpower',
    'Intelligence',
    'Wisdom',
    'Control',
    'Focus',
  ],
};

// Starting resource capacities and display colors.
const RESOURCE_DEFINITIONS = {
  Health: {
    maximum: 110,
    color: '#d87575',
  },
  Stamina: {
    maximum: MAX_STAMINA,
    color: '#82bc91',
  },
  Mana: {
    maximum: 80,
    color: '#7ca9df',
  },
};

let character = null;

// Cache the last displayed History Message to avoid unnecessary rendering.
let lastHistoryLength = 0;

// Cache the last displayed System Log to avoid unnecessary rendering.
let lastRenderedLog = '';

function validName(name) {
  return typeof name === 'string'
    && name.length >= 1
    && name.length <= 32
    && /^[\p{L}\p{M}][\p{L}\p{M} '\-]*$/u.test(name);
}

function saveCharacter(silent = false) {
  if (!character) {
    return false;
  }

  try {
    character.lastSavedAt = Date.now();

    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify(character),
    );

    if (silent !== true) {
      getElement('save-status').textContent =
        'Character saved locally.';
    }

    return true;

  } catch {
    getElement('save-status').textContent =
      'Local saving unavailable. Keep this page open.';

    return false;
  }
}

function loadCharacter() {
  try {
    const data = JSON.parse(localStorage.getItem(SAVE_KEY));
    return data?.schema === 1 && validName(data.name) ? data : null;
  } catch {
    return null;
  }
}

function createCharacter(name) {
  const attributeNames = Object.values(ATTRIBUTE_GROUPS).flat();

  return {
    schema: 1,
    name,
    age: 16,
    race: 'Human',
    raceTier: 'Red',
    raceLevel: 1,
    class: null,
    attributes: Object.fromEntries(
      attributeNames.map((attributeName) => [attributeName, 10]),
    ),
    skills: Array(10).fill(null),
    discoveryProgress: {},
    declinedSkills: {},
    pendingDiscoveries: [],
    resources: {
      Health: 110,
      Stamina: 100,
      Mana: 80,
    },
    elapsedWorldTime: 0,
    timeBank: 0,
    lastSavedAt: Date.now(),
    actionStatistics: {},
    systemLog: [],
    history: [{
        type: 'awakening',
        age: 16,
        worldTime: 0,
    }],
  };
}

// Places in the starting village. Entries after index 4 are locked for now.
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

function renderTab(tab) {
  // Keep the selected navigation item synchronized with the visible panel.
  document.querySelectorAll('[data-tab]').forEach((button) => {
    button.setAttribute(
      'aria-current',
      String(button.dataset.tab === tab),
    );
  });

  let html = '';

  switch (tab) {
    case 'Village':
      html = `
        <p class="eyebrow">YOUR JOURNEY BEGINS</p>
        <h1>Starting Village</h1>
        <p>The village is familiar, yet today you see it through new eyes.</p>
        <div class="tiles">
          ${LOCATIONS.map(([name, description], index) => `
            <article class="tile">
              <h3>${name}</h3>
              <p>${description}</p>
              <button
                data-location="${index}"
                ${index >= 5
                  ? 'disabled title="Not yet available" aria-label="Not yet available"'
                  : ''}
              >
                ${index >= 5 ? LOCK_ICON : 'Visit'}
              </button>
            </article>
          `).join('')}
        </div>
      `;
    break;

    case 'Character':
      html = `
        <h1>Attributes</h1>
        <p class="muted">Base attributes · Starting values are provisional.</p>
        <div class="attributes">
          ${Object.entries(ATTRIBUTE_GROUPS).map(([groupName, attributes]) => `
            <section>
              <h2>${groupName}</h2>
              ${attributes.map((attributeName) => `
                <div class="stat">
                  <span>${attributeName}</span>
                  <strong>10</strong>
                </div>
              `).join('')}
            </section>
          `).join('')}
        </div>
      `;
      break;

    case 'Skills':
      html = `
        <h1>Skills</h1>

        <p>
          ${getOccupiedSkillSlots(character)}
          / ${character.skills.length} occupied
          · Class formation not yet available
        </p>

        <div class="tiles">
          ${character.skills.map((skill, index) => {
            const slotNumber =
              String(index + 1).padStart(2, '0');

            if (!skill) {
              return `
                <article class="tile">
                  <h3>Slot ${slotNumber}</h3>
                  <p class="muted">Awaiting discovery</p>
                </article>
              `;
            }

            const definition = SKILLS[skill.id];

            return `
              <article class="tile skill-acquired">
                <p class="eyebrow">SLOT ${slotNumber}</p>

                <h3>${definition.name}</h3>

                <p class="skill-rarity">
                  ${definition.rarity}
                  · Level ${skill.level}
                </p>

                <p>${definition.description}</p>
              </article>
            `;
          }).join('')}
        </div>

        <h2>Declined Skill Bank</h2>

        <p class="muted">
          Further relevant activity may allow you to
          rediscover previously declined skills.
        </p>

        <div class="declined-skills">
          ${Object.keys(character.declinedSkills).length
            ? Object.entries(character.declinedSkills)
              .map(([skillId, record]) => `
                <article class="tile">
                  <h3>${SKILLS[skillId].name}</h3>

                  <p class="skill-rarity">
                    ${SKILLS[skillId].rarity}
                  </p>

                  <p class="muted">
                    Declined ${record.timesDeclined}
                    time(s)
                  </p>
                </article>
              `).join('')
            : '<p>No declined skills.</p>'
          }
        </div>
      `;

      break;

    case 'Inventory':
      html = '<h1>Inventory</h1><p>Your inventory is empty.</p>';
      break;

    case 'Journal':
      html = `
        <h1>Journal</h1>

        <p class="muted">
          The story of your journey, written through your choices.
        </p>

        <div class="journal-entries">
          ${character.history.map((entry) => {
            let milestone = JOURNAL_MILESTONES[entry.type];

            if (entry.type === 'skillAcquired') {
              const definition = SKILLS[entry.skillId];

              if (!definition) {
                return '';
              }

              milestone = {
                title: `Skill Acquired: ${definition.name}`,
                description:
                  'The System recognized your development '
                  + 'and you accepted a new skill.',
              };
            }

            if (!milestone) {
              return '';
            }

            return `
              <article class="tile journal-entry">
                <p class="eyebrow">
                  AGE ${entry.age} ·
                  ${formatWorldTime(entry.worldTime ?? 0)}
                </p>

                <h3>${milestone.title}</h3>

                <p>${milestone.description}</p>
              </article>
            `;
          }).join('')}
        </div>
      `;

      break;
  }

  getElement('content').innerHTML = html;
}

// Create the resource display elements.
function renderResources() {
  getElement('resources').innerHTML =
    Object.entries(RESOURCE_DEFINITIONS)
      .map(([name, definition]) => `
        <div class="resource">
          <span id="resource-${name}-value"></span>

          <div class="track">
            <div
              id="resource-${name}-bar"
              class="fill"
              style="--bar:${definition.color}"
            ></div>
          </div>
        </div>
      `)
      .join('');

  updateResources();
}

// Synchronize resource values and progress bars.
function updateResources() {
  if (!character) {
    return;
  }

  Object.entries(RESOURCE_DEFINITIONS)
    .forEach(([name, definition]) => {
      const current = character.resources[name];
      const maximum = definition.maximum;

      const percentage = Math.max(
        0,
        Math.min(100, current / maximum * 100),
      );

      getElement(`resource-${name}-value`).textContent =
        `${name} · ${current.toFixed(1)} / ${maximum}`;

      getElement(`resource-${name}-bar`).style.width =
        `${percentage}%`;
    });
}

// Synchronize the active action sidebar with the action engine.
function updateActiveAction() {
  getElement('action-status').textContent = actionStatus;

  if (!activeAction) {
    getElement('action-name').textContent = 'Idle';
    getElement('action-location').textContent =
      'No active action.';

    getElement('action-progress').style.width = '0%';
    getElement('action-time').textContent = '0.0 / 0.0s';
    getElement('action-percent').textContent = '0%';
    getElement('action-cycles').textContent =
      'Completed cycles: 0';

    getElement('stop-action').disabled = true;

    return;
  }

  const action = ACTIONS[activeAction.id];

  const percentage =
    activeAction.elapsed / action.duration * 100;

  const elapsedSeconds =
    activeAction.elapsed / WORLD_TIME_SCALE / timeSpeed;

  const durationSeconds =
    action.duration / WORLD_TIME_SCALE / timeSpeed;

  getElement('action-name').textContent = action.name;
  getElement('action-location').textContent = action.location;

  getElement('action-progress').style.width =
    `${percentage}%`;

  getElement('action-time').textContent =
    `${elapsedSeconds.toFixed(1)} / ${durationSeconds.toFixed(1)}s`;

  getElement('action-percent').textContent =
    `${Math.floor(percentage)}%`;

  getElement('action-cycles').textContent =
    `Completed cycles: ${activeAction.completedCycles}`;

  getElement('stop-action').disabled = false;
}

// Synchronize Begin buttons with the current activity.
function updateActionButtons() {
  document.querySelectorAll('[data-action]').forEach((button) => {
    const actionId = button.dataset.action;
    const action = ACTIONS[actionId];

    const isActive = activeAction?.id === actionId;
    const canPerform = canPerformAction(character, action);

    button.textContent = isActive ? 'Active' : 'Begin';
    button.disabled = isActive || !canPerform;

    button.title = !canPerform && !isActive
      ? 'Insufficient stamina'
      : '';
  });
}

// Synchronize visible lifetime action counters.
function updateActionStatistics() {
  document.querySelectorAll('[data-action-count]')
    .forEach((element) => {
      const actionId = element.dataset.actionCount;

      const statistics = getActionStatistics(
        character,
        actionId,
      );

      const count = statistics.completedCycles.toLocaleString();

      if (element.textContent !== count) {
        element.textContent = count;
      }
    });
}

// Display action durations at the current acceleration rate.
function updateActionDurations() {
  document.querySelectorAll('[data-action-duration]')
    .forEach((element) => {
      const action = ACTIONS[element.dataset.actionDuration];

      const duration =
        action.duration / WORLD_TIME_SCALE / timeSpeed;

      element.textContent =
        `${Number(duration.toFixed(2))}s`;
    });
}

// Display recent System Log entries, newest first.
function renderSystemLog() {
    const currentLog = JSON.stringify(character.systemLog);

    if (currentLog === lastRenderedLog) {
    return;
    }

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

// Synchronize the World Clock and Time Bank display.
function updateTimeDisplay() {
  if (!character) {
    return;
  }

  const clock = getWorldClock(
    character.elapsedWorldTime,
  );

  getElement('world-clock-time').textContent =
    clock.time;

  getElement('world-clock-day').textContent =
    `Day ${clock.day}`;

  getElement('time-bank-value').textContent =
    formatDuration(character.timeBank);

  document.querySelectorAll('[data-speed]')
    .forEach((button) => {
      const speed = Number(button.dataset.speed);

      button.setAttribute(
        'aria-pressed',
        String(speed === timeSpeed),
      );

      button.disabled =
        speed > 1 && character.timeBank <= 0;
    });

    updateActionDurations();
}

// Calculate time accumulated since the last saved session.
function restoreOfflineTime() {
  const offlineSeconds = Math.max(
    0,
    (Date.now() - character.lastSavedAt) / 1000,
  );

  const bankedSeconds = accumulateOfflineTime(
    character,
    offlineSeconds,
  );

  if (bankedSeconds >= 1) {
    addSystemLog(
      character,
      `Time Bank increased by ${formatDuration(bankedSeconds)}.`,
    );
  }
}

// Display the next unresolved System skill notification.
function renderSkillNotification() {
  const dialog = getElement('system-notification');

  if (!character || !hasPendingDiscovery(character)) {
    if (dialog.open) {
      dialog.close();
    }

    return;
  }

  const skillId = getPendingDiscovery(character);
  const definition = SKILLS[skillId];

  const availableSlots =
    getAvailableSkillSlots(character);

  const isRediscovery =
    Boolean(character.declinedSkills[skillId]);

  getElement('notification-title').textContent =
    isRediscovery
      ? 'Skill Rediscovered'
      : 'Skill Discovered';

  getElement('discovered-skill-name').textContent =
    definition.name;

  getElement('discovered-skill-rarity').textContent =
    `${definition.rarity} · Level 1`;

  getElement('discovered-skill-description').textContent =
    definition.description;

  getElement('discovered-skill-slots').textContent =
    `Available skill slots: ${availableSlots}`
    + ` / ${character.skills.length}`;

  getElement('accept-skill').disabled =
    availableSlots === 0;

  if (!dialog.open) {
    // Persist the unresolved offer before displaying it.
    saveCharacter(true);

    dialog.showModal();
  }
}

// Resolve the current System skill notification.
function resolveSkillNotification(accept) {
  if (!character || !hasPendingDiscovery(character)) {
    return;
  }

  const resolved = accept
    ? acceptSkillDiscovery(character)
    : declineSkillDiscovery(character);

  if (!resolved) {
    return;
  }

  // Persist the player's decision immediately.
  saveCharacter(true);

  // Do not simulate time spent reading the notification.
  resetSimulationClock();

  const skillsButton =
    document.querySelector('[data-tab="Skills"]');

  if (
    skillsButton?.getAttribute('aria-current') === 'true'
  ) {
    renderTab('Skills');
  }

  renderSystemLog();

  // Present another queued discovery, if one exists.
  renderSkillNotification();
}

function enterGame() {
  // Initialize fields missing from earlier saves.
  character.actionStatistics ??= {};
  character.systemLog ??= [];

  initializeTime(character);
  initializeSkills(character);

  getElement('creation').hidden = true;
  getElement('game').hidden = false;
  getElement('world-clock').hidden = false;
  getElement('time-controls').hidden = false;

  getElement('character-name').textContent =
    character.name;

  if (character.systemLog.length === 0) {
    addSystemLog(
      character,
      'System integration complete.',
    );

    addSystemLog(
      character,
      `${character.skills.length} skill slots available.`,
    );

    addSystemLog(
      character,
      'Your potential remains undefined.',
    );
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

  // Restore unresolved skill offers after loading.
  renderSkillNotification();
}

// Character creation.
getElement('name-form').addEventListener('submit', (event) => {
  event.preventDefault();

  const name = getElement('name').value.trim();

  if (!validName(name)) {
    getElement('error').textContent =
      'Use 1–32 letters, spaces, apostrophes or hyphens, beginning with a letter.';
    return;
  }

  character = createCharacter(name);
  enterGame();
  saveCharacter();
});

// Navigation between the game panels.
getElement('nav').addEventListener('click', (event) => {
  if (event.target.dataset.tab) {
    renderTab(event.target.dataset.tab);
  }
});

// Render a location and its available actions.
function renderLocation(locationIndex) {
  const [name, description] = LOCATIONS[locationIndex];
  const availableActions = getLocationActions(name);

  getElement('content').innerHTML = `
    <p class="eyebrow">STARTING VILLAGE</p>
    <h1>${name}</h1>
    <p>${description}</p>

    <div class="action-list">
      ${availableActions.length > 0
        ? availableActions.map(([actionId, action]) => `
          <article class="tile action-tile">
            <div class="action-heading">
                <h3>${action.name}</h3>

                <div class="action-statistics">
                    <strong data-action-count="${actionId}">
                    ${getActionStatistics(
                        character,
                        actionId,
                    ).completedCycles.toLocaleString()}
                    </strong>

                    <span class="muted">Completed</span>
                </div>
            </div>
            <p>${action.description}</p>

            <div class="action-details">
              <span class="muted" data-action-duration="${actionId}">
                ${(action.duration / WORLD_TIME_SCALE / timeSpeed).toFixed(1)}s
              </span>

              <span class="stamina-cost">
                ${action.staminaCost.toFixed(1)} SP
              </span>

              <button data-action="${actionId}">
                Begin
              </button>
            </div>
          </article>
        `).join('')
        : '<p class="muted">Actions will unlock in a future release.</p>'
      }
    </div>

    <button id="back">Return to village</button>
  `;

  getElement('back').onclick = () => renderTab('Village');

  updateActionButtons();
}

// Handle location visits and activity selection.
getElement('content').addEventListener('click', (event) => {

  const actionButton = event.target.closest('[data-action]');

  if (actionButton && !actionButton.disabled) {
    updateSimulation(character);

    startAction(character, actionButton.dataset.action);

    updateActiveAction();
    updateActionButtons();

    return;
  }

  const locationButton = event.target.closest('[data-location]');

  if (!locationButton || locationButton.disabled) {
    return;
  }

  renderLocation(Number(locationButton.dataset.location));
});

// Manually stop the current activity.
getElement('stop-action').addEventListener('click', () => {
  updateSimulation(character);
  stopAction('Action stopped.', character);

  updateActiveAction();
  updateActionButtons();
});

// Handle changes to the selected time acceleration rate.
getElement('time-controls').addEventListener(
  'click',
  (event) => {
    const button = event.target.closest('[data-speed]');

    if (!character || !button || button.disabled) {
      return;
    }

    // Process elapsed time at the previous speed first.
    updateSimulation(character);

    const speed = Number(button.dataset.speed);

    setTimeSpeed(character, speed);

    updateTimeDisplay();
    updateResources();
    updateActiveAction();
    updateActionStatistics();
    updateActionButtons();
  },
);

// Saves the current character
getElement('save').onclick = () => {
  updateSimulation(character);
  saveCharacter();
};

// Resetting removes the saved character and returns to identity creation.
getElement('reset').onclick = () => {
  if (!confirm('Permanently delete this local character?')) {
    return;
  }

  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    getElement('save-status').textContent =
      'Unable to delete local save.';
    return;
  }

  stopAction();
  resetSimulationClock();

  character = null;
  timeSpeed = 1;
  offlineStartedAt = null;

  getElement('world-clock').hidden = true;
  getElement('time-controls').hidden = true;
  getElement('save-status').textContent = '';
  getElement('game').hidden = true;
  getElement('creation').hidden = false;
  getElement('name').value = '';
  getElement('error').textContent = '';
  getElement('name').focus();
};

// Resolve System skill offers.
getElement('accept-skill').addEventListener(
  'click',
  () => resolveSkillNotification(true),
);

getElement('decline-skill').addEventListener(
  'click',
  () => resolveSkillNotification(false),
);

// Require an explicit decision before dismissing the System.
getElement('system-notification').addEventListener(
  'cancel',
  (event) => event.preventDefault(),
);

// Restore a previously saved character, if one exists.
character = loadCharacter();
if (character) {
  enterGame();
}

// Main game update loop.
function gameLoop() {
  updateSimulation(character);

  if (!character || document.hidden) {
    return;
  }

  // Refresh the Journal when a milestone is recorded.
  if (character.history.length !== lastHistoryLength) {
    lastHistoryLength = character.history.length;

    const journalButton =
      document.querySelector('[data-tab="Journal"]');

    if (
      journalButton?.getAttribute('aria-current')
      === 'true'
    ) {
      renderTab('Journal');
    }

    saveCharacter(true);
  }

  updateResources();
  updateActiveAction();
  updateActionButtons();
  updateActionStatistics();
  updateTimeDisplay();
  renderSystemLog();

  // Present any unresolved System skill notification.
  renderSkillNotification();
}

setInterval(gameLoop, GAME_UPDATE_INTERVAL);

// Prevent hidden browser time from being simulated upon return.
// Offline time will eventually be handled by the Time Bank.
// Automatically save every 30 real-world seconds.
const AUTOSAVE_INTERVAL = 30000;

setInterval(() => {
  if (character && !document.hidden) {
    saveCharacter(true);
  }
}, AUTOSAVE_INTERVAL);

// Pause simulation while the game is not visible.
// Hidden time accumulates in the Time Bank instead.
document.addEventListener('visibilitychange', () => {
  if (!character) {
    return;
  }

  if (document.hidden) {
    offlineStartedAt = Date.now();

    resetSimulationClock();
    saveCharacter(true);

    return;
  }

  if (offlineStartedAt !== null) {
    const offlineSeconds = Math.max(
      0,
      (Date.now() - offlineStartedAt) / 1000,
    );

    const bankedSeconds = accumulateOfflineTime(
      character,
      offlineSeconds,
    );

    if (bankedSeconds >= 1) {
      addSystemLog(
        character,
        `Time Bank increased by ${formatDuration(bankedSeconds)}.`,
      );
    }

    offlineStartedAt = null;
  }

  // Resume at normal speed.
  timeSpeed = 1;

  resetSimulationClock();
  updateTimeDisplay();
  renderSystemLog();

  saveCharacter(true);
});

// Preserve progress when leaving or refreshing the page.
window.addEventListener('pagehide', () => {
  if (character && offlineStartedAt === null) {
    updateSimulation(character);
    saveCharacter(true);
  }
});
