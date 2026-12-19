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
registerRequirement('natural', (c,r) => meetsMinimum(c.attributeSources?.[r.attribute]?.natural,r.min));
registerRequirement('attribute', (c,r) => {
  const a=c.attributeSources?.[r.attribute];
  return !!a && meetsMinimum(a.innate+a.natural+a.racial+a.class,r.min);
});
registerRequirement('skillLevel',(c,r)=>c.skills.some(s=>s?.id===r.skillId && meetsMinimum(s.level,r.min)));
registerRequirement('dedication',(c,r,s)=>meetsMinimum(s?.breakthrough?.effort,r.min));
registerRequirement('activityCount',(c,r)=>meetsMinimum(c.actionStatistics?.[r.activityId]?.completedCycles,r.min));
function matchesRefinement(records, rule) {
  return !!rule.choice && !!records?.some(record => (record.choice === rule.choice || record.refinementId === rule.choice) &&
    (rule.level === undefined || rule.level === record.level));
}
registerRequirement('skill', (c, rule) => hasSkill(c, rule.skillId));
registerRequirement('refinement', (c, rule, skill) => {
  const current = rule.skillId ? c.skills.find(item => item?.id === rule.skillId) : skill;
  return c.skills.includes(current) && matchesRefinement(current?.refinements, rule);
});
registerRequirement('highestSkillLevel', (c, rule) =>
  meetsMinimum(c.skillHistory?.[rule.skillId]?.highestLevel, rule.min));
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
