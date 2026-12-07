'use strict';
// Growth tuning is intentionally separate from character presentation.
const GROWTH_RATES = {swordPractice:{Strength:1,Agility:.6,Reaction:.6,Endurance:.5,Focus:.4},unarmedPractice:{Strength:.8,Vitality:.5,Agility:1,Reaction:.8,Control:.5},running:{Endurance:1,Vitality:.7,Agility:.5,Willpower:.5},gatherBranches:{Perception:1,Strength:.3,Wisdom:.4,Intelligence:.3},meditation:{Focus:1,Control:1,Willpower:.7,Resistance:.6,Wisdom:.5,Intelligence:.4}};
const NATURAL_THRESHOLDS=[600,2400,9000];
// Familiarity is measured in world minutes, with activity-specific floors.
const PRACTICE_ACTIVITIES = new Set(['swordPractice','unarmedPractice','running','meditation']);
function familiarityFloor(id){return PRACTICE_ACTIVITIES.has(id)?0.2:0.001;}
function familiarityMultiplier(id,minutes){return Math.max(familiarityFloor(id),1/(1+Math.max(0,minutes)/300));}
function growthEffort(id,name,minutes,modifier){return (GROWTH_RATES[id]?.[name]??0)*minutes*modifier;}
function growthSkillXP(id,skillId,minutes,familiarity,modifier){return (ACTION_DISCOVERY_RATES[id]?.[skillId]??0)*minutes*familiarityMultiplier(id,familiarity)*modifier;}
const growthToasts=[];
function initializeGrowth(c){c.freePoints??=2;c.attributeSources??=Object.fromEntries(Object.keys(c.attributes).map(n=>[n,{innate:10,natural:0,racial:0,class:0,effort:0}]));c.pendingRefinements??=[];for(const s of c.skills.filter(Boolean)){s.familiarity??={};s.refinements??=[];s.experience??=0;}}
function growthEvent(c,title,message,journal=false){addSystemLog(c,message);growthToasts.push({title,message,journal});if(journal)c.history.push({type:'growth',title,description:message,age:c.age,worldTime:c.elapsedWorldTime});}
function allocateGrowthPoint(c,n){if(!c.attributeSources[n]||c.freePoints<1)return false;c.freePoints--;c.attributeSources[n].racial++;c.attributes[n]++;growthEvent(c,`${n} +1`,`${n} increased through racial allocation.`,true);return true;}
function skillXPRequired(level){return Math.ceil(50*Math.pow(level,1.1));}
function skillBudget(s){const i=SKILL_RARITIES.indexOf(SKILLS[s.id].rarity);return [0,5,15,35,75,150,300,600][i]+s.level*[.1,.2,.35,.65,1.25,2.5,5,10][i];}
function refinementOptions(c,s){const options=['Balanced'];const f=s.familiarity||{};if(Object.values(f).reduce((a,b)=>a+b,0)>=100)options.push('Focused');if(Object.keys(f).length>=2)options.push('Versatile');return options;}
function resolveRefinement(c,choice){const id=c.pendingRefinements[0];const s=c.skills.find(x=>x?.id===id);if(!s||!refinementOptions(c,s).includes(choice))return false;s.refinements.push({level:s.level,choice,worldTime:c.elapsedWorldTime});c.pendingRefinements.shift();growthEvent(c,`${SKILLS[id].name}: ${choice}`,`${SKILLS[id].name} reached level ${s.level} and was refined through ${choice.toLowerCase()} development.`,true);return true;}
function growthBlocked(c){return Boolean(c?.pendingRefinements?.length);}
function processGrowth(c,id,seconds,training=0){initializeGrowth(c);const minutes=seconds/60;for(const [n,rate] of Object.entries(GROWTH_RATES[id]||{})){const a=c.attributeSources[n];if(a.natural>=3)continue;a.effort+=growthEffort(id,n,minutes,1+training);while(a.natural<3&&a.effort>=NATURAL_THRESHOLDS[a.natural]){a.effort-=NATURAL_THRESHOLDS[a.natural];a.natural++;c.attributes[n]++;if(a.natural===3)a.maxedAt=c.elapsedWorldTime;growthEvent(c,`${n} +1`,`Your efforts during ${ACTIONS[id].name} increased your ${n} by 1.${a.natural===3?' You feel as though you have reached the limits of what you can naturally achieve in your current form.':''}`,true);}}
for(const s of c.skills.filter(Boolean)){const rate=ACTION_DISCOVERY_RATES[id]?.[s.id];if(!rate||s.level>=100)continue;const previous=s.familiarity[id]||0;s.familiarity[id]=previous+minutes;s.experience+=growthSkillXP(id,s.id,minutes,previous,1+training);while(s.level<100&&s.experience>=skillXPRequired(s.level)){s.experience-=skillXPRequired(s.level);s.level++;if(s.level===50||s.level===75){s.experience=0;c.pendingRefinements.push(s.id);break;}growthEvent(c,`${SKILLS[s.id].name} Lv. ${s.level}`,`${SKILLS[s.id].name} reached level ${s.level}.`,s.level===100);if(s.level===100)s.experience=0;}}}
// Contextual efficiency: relevant skills reduce exertion, never global attributes.
function growthEfficiency(c,id){let bonus=0;for(const s of c.skills.filter(Boolean)){const rate=ACTION_DISCOVERY_RATES[id]?.[s.id];if(rate)bonus+=skillBudget(s)/100*(rate/10)*.5;}return Math.min(.5,bonus);}

// Each skill has its own budget allocation; only relevant effects apply.
const CONTEXT_EFFECTS={
 basicSwordsmanship:{swordPractice:{training:.6,efficiency:.4}},
 unarmedCombat:{unarmedPractice:{training:.6,efficiency:.4}},
 footwork:{swordPractice:{efficiency:.6},unarmedPractice:{efficiency:.6},running:{efficiency:.6}},
 conditioning:{swordPractice:{efficiency:1},unarmedPractice:{efficiency:1},running:{efficiency:1}},
 running:{running:{efficiency:.6,training:.4}},
 gathering:{gatherBranches:{speed:.7,efficiency:.3}},
 observation:{gatherBranches:{training:.5}},
 meditation:{meditation:{training:.6,recovery:.4}},
 concentration:{meditation:{training:.7},swordPractice:{training:.3},unarmedPractice:{training:.3}},
 manaSense:{}
};
function contextualBenefits(c,id){const b={speed:0,efficiency:0,training:0,recovery:0};for(const s of c.skills.filter(Boolean)){for(const [effect,weight] of Object.entries(CONTEXT_EFFECTS[s.id]?.[id]||{}))b[effect]+=skillBudget(s)/100*weight;}return b;}
