'use strict';
// Qualification data is provisional. Combat effects are metadata until combat exists.
const SWORD_REFINEMENTS=[
 {name:'Precision',rule:level=>({type:'skillLevel',skillId:'footwork',min:level===50?25:50}),weights:{accuracy:.45,strikePower:.1,parry:.1,criticalChance:.35}},
 {name:'Power',rule:level=>attributeInsight('Strength',level===50?2:3,level===50?20:30),weights:{accuracy:.1,strikePower:.65,parry:.15,criticalChance:.1}},
 {name:'Defensive',rule:level=>allRequirements(attributeInsight('Reaction',level===50?2:3,level===50?20:30),attributeInsight('Endurance',level===50?2:3,level===50?20:30)),weights:{accuracy:.2,strikePower:.1,parry:.6,criticalChance:.1}}
];
function refinementOptions(c,s){if(!breakthroughReady(c,s))return [];return ['Balanced',...(s.id==='basicSwordsmanship'?SWORD_REFINEMENTS.filter(r=>evaluateRequirement(c,r.rule(s.level),s)).map(r=>r.name):[])];}
function resolveRefinement(c,id,choice){const s=c.skills.find(x=>x?.id===id);if(!s||!refinementOptions(c,s).includes(choice))return false;
  const b=s.breakthrough;const paths=breakthroughPaths(s).filter(p=>evaluateRequirement(c,p.rule,s)).map(p=>p.name);
  s.refinements.push({level:s.level,choice,worldTime:c.elapsedWorldTime});
  (s.breakthroughHistory??=[]).push({...b,resolvedAt:c.elapsedWorldTime,paths,choice});delete s.breakthrough;
  growthEvent(c,`${SKILLS[id].name}: ${choice}`,`Level ${s.level} breakthrough completed through ${paths.join(' / ')}. ${choice} refinement selected.`,true);return true;
}
function refinementCombatWeights(s){const base={accuracy:.25,strikePower:.25,parry:.25,criticalChance:.25};if(s.id!=='basicSwordsmanship')return {};const records=(s.refinements||[]).filter(r=>r.level===50||r.level===75);const w=records.length>=2?.4:.5;const result={};for(const key of Object.keys(base)){result[key]=base[key]*(1-w*records.length)+records.reduce((sum,r)=>sum+w*(SWORD_REFINEMENTS.find(x=>x.name===r.choice)?.weights[key]??base[key]),0);}return result;}
