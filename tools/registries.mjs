// These contracts describe which arguments the existing Growth evaluator
// accepts. A catalog entry cannot install code or change a handler's meaning.
const qualifications = new Map([
  ['all', { basis: 'logical', required: ['rules'] }],
  ['any', { basis: 'logical', required: ['rules'] }],
  ['skill', { basis: 'current', required: ['skillId'] }],
  ['skillLevel', { basis: 'current', required: ['skillId', 'min'] }],
  ['dedication', { basis: 'current', required: ['min'] }],
  ['refinement', { basis: 'current', required: ['skillId', 'choice'], optional: ['level'] }],
  ['natural', { basis: 'natural', required: ['attribute', 'min'] }],
  ['attribute', { basis: 'permanent', required: ['attribute', 'min'] }],
  ['highestSkillLevel', { basis: 'historical', required: ['skillId', 'min'] }],
  ['historicalRefinement', { basis: 'historical', required: ['skillId', 'choice'], optional: ['level'] }],
  ['mastery', { basis: 'historical', required: ['skillId'] }],
  ['activityCount', { basis: 'historical', required: ['activityId', 'min'] }],
  ['merger', { basis: 'historical', required: [], optional: ['inputId', 'resultId'] }],
  ['evolution', { basis: 'historical', required: [], optional: ['inputId', 'resultId'] }],
]);

const growthBindings = new Map([
  ['training', 'training'], ['efficiency', 'efficiency'], ['speed', 'speed'],
  ['recovery', 'recovery'], ['practiceFocus', 'training'],
  ['practiceEfficiency', 'efficiency'], ['runningEfficiency', 'efficiency'],
]);

function checkRule(rule, path, lookup, reject) {
  lookup('qualification', rule.type, path + '/type');
  const contract = qualifications.get(rule.type);
  if (!contract) reject(path + '/type', 'Unsupported qualification ' + rule.type);
  const { required, optional = [] } = contract;
  for (const field of required) {
    if (!Object.hasOwn(rule, field)) reject(path + '/' + field, rule.type + ' requires ' + field);
  }
  for (const field of Object.keys(rule)) {
    if (field !== 'type' && !required.includes(field) && !optional.includes(field)) {
      reject(path + '/' + field, field + ' is incompatible with ' + rule.type);
    }
  }
  // Validate every branch, including alternatives that could short-circuit in play.
  rule.rules?.forEach((child, i) => checkRule(child, path + '/rules/' + i, lookup, reject));
  if (rule.attribute) lookup('attribute', rule.attribute, path + '/attribute');
  if (rule.activityId) lookup('activity', rule.activityId, path + '/activityId');
  for (const field of ['inputId', 'resultId', 'skillId']) {
    if (!rule[field]) continue;
    const skill = lookup('skill', rule[field], path + '/' + field);
    if (rule.choice && !skill.data.refinementChoices?.includes(rule.choice)) {
      reject(path + '/choice', 'Unknown refinement ' + rule.choice + ' for ' + skill.id);
    }
  }
  if (['skillLevel', 'highestSkillLevel'].includes(rule.type) &&
      (!Number.isInteger(rule.min) || rule.min < 1 || rule.min > 100)) {
    reject(path + '/min', 'Skill level must be an integer from 1 to 100');
  }
  if (rule.type === 'activityCount' && !Number.isInteger(rule.min)) {
    reject(path + '/min', 'Activity count must be an integer');
  }
}

export function checkRegistries(records, fail, resolveRecord) {
  const unique = new Map();
  for (const [label, { record, file, prefix }] of records) {
    const { type, id, data } = record;
    const reject = (path, reason) => fail(file, label, prefix + '/data/' + path, reason);
    function lookup(kind, targetId, path) {
      return resolveRecord(records, record.status, reject, kind, targetId, path);
    }
    function reserve(field) {
      const key = type + ':' + field + ':' + data[field];
      if (unique.has(key)) reject(field, 'Duplicate ' + field + ' ' + data[field] + ', already used by ' + unique.get(key));
      unique.set(key, label);
    }
    if (type === 'tier' || type === 'rarity') reserve('rank');
    if (type === 'attribute') reserve('abbreviation');
    if (type === 'effect') {
      const handler = growthBindings.get(id);
      if (data.implementation === 'inactive') {
        if (data.handler) reject('handler', 'Inactive effects cannot declare a handler');
        if (handler) reject('implementation', 'Growth effect ' + id + ' requires its existing handler');
      } else {
        if (!handler) reject('implementation', 'No Growth binding for ' + id + '. Register future effects as inactive');
        if (data.handler !== handler) reject('handler', 'Expected Growth handler ' + handler + ' for ' + id);
      }
    }
    if (type === 'qualification') {
      const contract = qualifications.get(id);
      if (!contract) fail(file, label, prefix + '/id', 'No supported qualification handler for ' + id);
      if (data.basis !== contract.basis) reject('basis', id + ' requires basis ' + contract.basis);
    }

    data.tags?.forEach((tag, i) => lookup('tag', tag, 'tags/' + i));
    if (data.requirement) checkRule(data.requirement, 'requirement', lookup, reject);
    if (type !== 'skill') continue;
    if (data.rarity) lookup('rarity', data.rarity, 'rarity');
    if (data.classification) {
      const { primary, secondary } = data.classification;
      lookup('classification', primary, 'classification/primary');
      secondary?.forEach((name, i) => {
        const path = 'classification/secondary/' + i;
        lookup('classification', name, path);
        if (primary === name) reject(path, 'Primary classification cannot also be secondary');
      });
    }
    const attributes = new Set();
    for (const group of ['primary', 'secondary', 'tertiary']) {
      data.attributeInfluence?.[group]?.forEach((attribute, i) => {
        const path = 'attributeInfluence/' + group + '/' + i;
        lookup('attribute', attribute, path);
        if (attributes.has(attribute)) reject(path, 'Repeated influence attribute ' + attribute);
        attributes.add(attribute);
      });
    }
    data.effects?.forEach((effect, i) => lookup('effect', effect, 'effects/' + i));
    data.contexts?.forEach(({ effectId, activityId }, i) => {
      const path = 'contexts/' + i;
      const effect = lookup('effect', effectId, path + '/effectId');
      lookup('activity', activityId, path + '/activityId');
      if (!data.effects?.includes(effectId)) reject(path + '/effectId', 'Effect must be listed on this skill');
      if (effect.data.implementation === 'inactive') reject(path + '/effectId', 'Inactive effect cannot bind to an activity');
    });
  }
}
