'use strict';
// Higher rarities intentionally have no default until their tuning is approved.
const DEDICATION_REQUIREMENTS={Common:{50:600,75:1800}};
function swordInsights(natural, permanent, footwork, physicalHint, movementHint) {
  return [
    {
      name: 'Physical Insight', hint: physicalHint,
      rule: allRequirements(attributeInsight('Strength', natural, permanent),
        attributeInsight('Reaction', natural, permanent)),
    },
    {
      name: 'Complementary Insight', hint: movementHint,
      rule: { type: 'skillLevel', skillId: 'footwork', min: footwork },
    },
  ];
}
const BREAKTHROUGH_INSIGHTS = {
  basicSwordsmanship: {
    50: swordInsights(2, 20, 25, 'Develop the strength to strike and the reflexes to respond.',
      'A steady blade begins with sure footing.'),
    75: swordInsights(3, 30, 50, 'Push your strength and reflexes to greater heights.',
      'Seek a deeper command of your footwork.'),
  },
};
function breakthroughPaths(s) {
  const min=DEDICATION_REQUIREMENTS[SKILLS[s.id].rarity]?.[s.level];
  return [...(min===undefined?[]:[{name:'Dedication',description:`${min} effective training minutes`,rule:{type:'dedication',min}}]),...(BREAKTHROUGH_INSIGHTS[s.id]?.[s.level]||[])];
}
function skillBlocked(s){return !!s.breakthrough && s.breakthrough.level===s.level;}
function breakthroughReady(c,s){return skillBlocked(s)&&breakthroughPaths(s).some(p=>evaluateRequirement(c,p.rule,s));}
function beginBreakthrough(c,s){s.breakthrough={level:s.level,effort:0,reachedAt:c.elapsedWorldTime,announced:false};s.experience=0;growthEvent(c,`${SKILLS[s.id].name}: Barrier reached`,`Level ${s.level} reached. Further advancement requires a breakthrough.`,true);}
function checkBreakthrough(c,s){if(breakthroughReady(c,s)&&!s.breakthrough.announced){s.breakthrough.announced=true;growthEvent(c,`${SKILLS[s.id].name}: Breakthrough available`,'A path to further advancement has been revealed.',false);}}
function accumulateDedication(c,s,minutes,modifier){s.breakthrough.effort+=Math.max(0,minutes*modifier);checkBreakthrough(c,s);}
// Compatibility with existing simulation callers: barriers never pause the world.
function growthBlocked(){return false;}
