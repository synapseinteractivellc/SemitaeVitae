'use strict';
// Conditions are data; missing or unsupported conditions fail closed.
const requirementHandlers = new Map();
function registerRequirement(type, handler) { requirementHandlers.set(type, handler); }
function evaluateRequirement(c, rule, skill) {
  if (!rule || typeof rule !== 'object') return false;
  if (rule.type === 'all' || rule.type === 'any') {
    if (!Array.isArray(rule.rules) || !rule.rules.length) return false;
    return rule.type === 'all' ? rule.rules.every(r => evaluateRequirement(c,r,skill)) : rule.rules.some(r => evaluateRequirement(c,r,skill));
  }
  return requirementHandlers.get(rule.type)?.(c,rule,skill) === true;
}
function meetsMinimum(value, minimum) { return Number.isFinite(value) && Number.isFinite(minimum) && minimum >= 0 && value >= minimum; }
// Inspection uses the same numeric inputs as the live evaluator.
const requirementValues = new Map([
  ['natural', (c, r) => c.attributeSources?.[r.attribute]?.natural],
  ['attribute', (c, r) => {
    const a = c.attributeSources?.[r.attribute];
    return a ? a.innate + a.natural + a.racial + a.class : undefined;
  }],
  ['skillLevel', (c, r) => c.skills.find(s => s?.id === r.skillId)?.level],
  ['highestSkillLevel', (c, r) => c.skillHistory?.[r.skillId]?.highestLevel],
  ['dedication', (c, r, s) => s?.breakthrough?.effort],
  ['activityCount', (c, r) => c.actionStatistics?.[r.activityId]?.completedCycles],
]);
for (const [type, read] of requirementValues) {
  registerRequirement(type, (c, r, s) => meetsMinimum(read(c, r, s), r.min));
}
function matchesRefinement(records, rule) {
  return !!rule.choice && !!records?.some(record => (record.choice === rule.choice || record.refinementId === rule.choice) &&
    (rule.level === undefined || rule.level === record.level));
}
registerRequirement('skill', (c, rule) => hasSkill(c, rule.skillId));
registerRequirement('refinement', (c, rule, skill) => {
  const current = rule.skillId ? c.skills.find(item => item?.id === rule.skillId) : skill;
  return c.skills.includes(current) && matchesRefinement(current?.refinements, rule);
});
registerRequirement('mastery', (c, rule) => !!c.skillHistory?.[rule.skillId]?.mastery);
registerRequirement('historicalRefinement', (c, rule) =>
  matchesRefinement(c.skillHistory?.[rule.skillId]?.refinements, rule));
// Future events identify their recipe, inputs and result. No events are generated here.
for (const type of ['merger', 'evolution']) {
  registerRequirement(type, (c, rule) => !!c.skillEvents?.some(event => event.type === type &&
    (rule.recipeId === undefined || event.recipeId === rule.recipeId) &&
    (rule.inputId === undefined || event.inputIds?.includes(rule.inputId)) &&
    (rule.resultId === undefined || event.resultId === rule.resultId)));
}
const allRequirements=(...rules)=>({type:'all',rules});
const anyRequirement=(...rules)=>({type:'any',rules});
const attributeInsight=(attribute,natural,min)=>anyRequirement({type:'natural',attribute,min:natural},{type:'attribute',attribute,min});
