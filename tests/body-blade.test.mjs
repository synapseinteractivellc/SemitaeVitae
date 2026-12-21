import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compile, readSources } from '../tools/compiler.mjs';
import harness from './growth-harness.cjs';

const scenario = (name, fn) => test(name, () => harness.run(fn));

scenario('catalog counts, four free training areas, refinement profiles and authored configurations', () => {
  assert.equal(SemitaeContent.byPrimary('martial').length,9);
  assert.equal(SemitaeContent.byPrimary('physical').length,12);
  assert.equal(Object.keys(SKILLS).length,50);
  const c = fixture();
  const areas = WORLD.children('trainingYard');
  assert.deepEqual(areas.map(a=>a.id),['martialYard','archeryRange','exerciseYard','obstacleCourse']);
  assert.ok(areas.every(a=>locationAvailable(c,a)));
  const variants = Object.values(ACTIONS).filter(a=>["weaponPractice","rangedPractice"].includes(a.selection?.id));
  assert.equal(variants.length,14);
  assert.equal(ACTIONS.combinedWeaponDrill.selection.subject,'Sword and Shield');
  for (const a of variants) {
    assert.ok(canPerformAction(c,WORLD.offering(a.id)));
    assert.ok(!a.inputs && !a.output);
  }
  for(const [id,s] of Object.entries(SKILLS).filter(([,s])=>s.order>=220 && s.order<=340)) {
    assert.equal(s.rarity,'Common');
    assert.equal(s.allocation.inherentShare,.4);
    assert.ok(refinementDefinitions(id).length>=4);
    assert.equal(refinementDefinitions(id)[0].id,'balanced');
    assert.ok(!s.refinements.some(r=>r.exceptional));
  }
  assert.deepEqual(REFINEMENTS.swimming.find(r=>r.id==='submersion').weights,
    {efficiency:.25,speed:.2,maneuverability:.15,breathDuration:.4});
  assert.deepEqual(REFINEMENTS.basicShieldHandling.find(r=>r.id==='shieldBash').weights,
    {blockingExecution:.30,damageMitigation:.25,efficiency:.15,shieldBash:.30});
});

scenario('authored costs, effort and independent fundamental discovery', () => {
  for(const [id,minutes,cost] of [
    ['swordPractice',1,1.7],['unarmedPractice',1,1.5],['spearPractice',2,4],['axePractice',2,6],
    ['daggerPractice',2,3],['bowPractice',3,3],['shieldPractice',2,5],['staffPractice',2,4],
    ['throwingPractice',2,3],['practiceFootwork',2,3],['defensiveForms',5,8],['combinedWeaponDrill',5,10],
    ['thrustingDrills',3,6],['precisionShooting',5,4],['rapidStrikes',3,8],['stretching',5,2],
    ['sprintDrills',1,8],['climbTrainingWall',3,8],['swimLaps',5,10],['practiceJumps',2,5],
    ['silentMovement',5,3],['controlledBreathing',5,1],['practiceBalance',3,2],['completeObstacleCourse',10,20],
  ]){
    const c = fixture();
    const a = WORLD.offering(id);
    assert.equal(a.duration,minutes*60);
    assert.equal(a.staminaCost,cost);
    assert.ok(startAction(c,id));
    advanceSimulation(c,a.duration);
    assert.equal(c.actionStatistics[id].completedCycles,1);
    assert.ok(Object.values(c.attributeSources).some(s=>s.effort>0));
    assert.deepEqual(c.inventory,{});
    for(const [key,rate] of Object.entries(a.discovery)){
      if(a.learning[key]) assert.equal(c.discoveryProgress[key],undefined);
      else close(c.discoveryProgress[key],rate*minutes);
    }
    stopAction('',c);
  }
});

scenario('combined drill evaluates each primary independently at every completion', () => {
  for(const [sword,shield] of [[9,9],[10,9],[9,10],[10,10]]) {
    const c = fixture(['basicSwordsmanship','basicShieldHandling','footwork']);
    const [s,h,f] = c.skills;
    devSetSkillLevel(c,s,sword);
    devSetSkillLevel(c,h,shield);
    assert.ok(startAction(c,'combinedWeaponDrill'));
    const logs=()=>c.systemLog.filter(e=>e.message.includes('cannot yet develop')).length;
    assert.equal(logs(),Number(sword<10||shield<10));
    advanceSimulation(c,600);
    assert.equal(logs(),Number(sword<10||shield<10));
    assert.equal(c.elapsedWorldTime,600);
    assert.ok(c.resources.Stamina<100);
    assert.equal(c.actionStatistics.combinedWeaponDrill.completedCycles,2);
    assert.equal(s.experience>0,sword>=10);
    assert.equal(h.experience>0,shield>=10);
    assert.equal(!!s.familiarity.combinedWeaponDrill,sword>=10);
    assert.equal(!!h.familiarity.combinedWeaponDrill,shield>=10);
    assert.ok(f.experience>0 && c.discoveryProgress.balance>0);
    assert.ok(c.attributeSources.Strength.effort>0);
    if(sword===9){
      devSetSkillLevel(c,s,10);
      advanceSimulation(c,300);
      close(s.experience,35);
    }
    stopAction('',c);
  }
});

scenario('learning gates leave no discovery, XP, familiarity or dedication loophole', () => {
  for (const [id,skill] of [['defensiveForms','basicSwordsmanship'],['rapidStrikes','unarmedCombat'],
    ['thrustingDrills','basicSpearmanship'],['precisionShooting','basicArchery']]) {
    const c=fixture([skill]);
    const s=c.skills[0];
    devSetSkillLevel(c,s,9);
    startAction(c,id);
    advanceSimulation(c,ACTIONS[id].duration);
    assert.equal(s.experience,0);
    assert.equal(s.familiarity[id],undefined);
    devSetSkillLevel(c,s,10);
    advanceSimulation(c,ACTIONS[id].duration);
    close(s.experience,12*ACTIONS[id].duration/60);
    devSetSkillLevel(c,s,50);
    const gated={...ACTIONS[id],learning:{[skill]:{type:'skillLevel',skillId:skill,min:51}}};
    processGrowth(c,id,60,0,gated);
    assert.equal(s.breakthrough.effort,0);
    processGrowth(c,id,60);
    close(s.breakthrough.effort,1);
    stopAction('',c);
  }
});

scenario('a broad course trains all six skills at lower individual rates and allows multiple discoveries', () => {
  const ids=['climbing','jumping','balance','running','flexibility','breathing'];
  const course=ACTIONS.completeObstacleCourse;
  const c=fixture(ids);
  processGrowth(c,course.id,600);
  const fresh=fixture();
  processSkillDiscovery(fresh,course.id,6000);
  assert.deepEqual(fresh.pendingDiscoveries,ids);
  for(const id of ids){
    assert.equal(course.discovery[id],3);
    assert.equal(course.experience[id],3);
    assert.equal(c.skills.find(s=>s?.id===id).experience,30);
    assert.ok(WORLD.offeringsForSkill(id).some(a=>a.discovery[id]>=10&&a.experience[id]>=10));
  }
});

scenario('configuration stays fixed through recovery, sleep, preference changes and reload', () => {
  const c=fixture();
  c.resources.Stamina=6;
  startAction(c,'thrustingDrills');
  advanceSimulation(c,180);
  assert.equal(suspendedAction.id,'thrustingDrills');
  c.selections.weaponPractice='unarmedPractice';
  assert.ok(beginSleep(c,60));
  const saved=decodeSave(encodeSave(c,123));
  applySession(saved.session);
  advanceSleep(saved.character,60);
  assert.equal(suspendedAction.id,'thrustingDrills');
  assert.equal(saved.character.selections.weaponPractice,'unarmedPractice');
  while(suspendedAction) advanceSimulation(saved.character,60);
  assert.equal(activeAction.id,'thrustingDrills');
  assert.equal(activeAction.completedCycles,1);
  assert.equal(saved.character.discoveryProgress.basicSpearmanship,undefined);
  saved.character.selections.weaponPractice='bowPractice';
  assert.throws(()=>encodeSave(saved.character,124),/selections/);
});

scenario('seven new recipes require all ingredients and settle once on restored completion', () => {
  for(const [id,inputs,item,count,minutes,cost] of [
    ['forgeIronSpear',{ironIngot:2,woodenShaft:1},'ironSpear',1,25,12],
    ['forgeIronAxe',{ironIngot:2,toolHandle:1},'ironAxe',1,20,10],
    ['forgeThrowingKnife',{ironIngot:1},'ironThrowingKnife',1,10,5],
    ['craftWoodenBow',{log:2},'woodenBow',1,30,8],
    ['craftWoodenShield',{woodenPlank:3,ironIngot:1},'woodenShield',1,20,8],
    ['craftWoodenArrows',{branch:2},'woodenArrow',10,10,3],
    ['craftWoodenShaft',{log:1},'woodenShaft',1,10,4],
  ]){
    const c=fixture();
    for(const key of Object.keys(inputs)){
      c.inventory={...inputs,[key]:inputs[key]-1};
      assert.equal(startAction(c,id),false);
    }
    c.inventory={...inputs};
    assert.ok(startAction(c,id));
    assert.equal(activeAction.profile.staminaCost,cost);
    assert.equal(activeAction.profile.duration,minutes*60);
    advanceSimulation(c,minutes*60-1);
    assert.deepEqual(c.inventory,inputs);
    const loaded=decodeSave(encodeSave(c,1));
    applySession(loaded.session);
    advanceSimulation(loaded.character,1);
    assert.equal(activeAction,null);
    assert.equal(loaded.character.inventory[item],count);
    for(const key of Object.keys(inputs))assert.equal(loaded.character.inventory[key],0);
  }
});

test('duplicate selections and invalid per-skill learning rules fail compilation',()=>{
  for(const [edit,pattern] of [
    [d=>d.selection.focus='Fundamentals',/Duplicate configuration/],
    [d=>d.contributions[0].learning.skillId='ghost',/learning.*ghost/],
    [d=>d.contributions[0].learning.min=101,/learning.*100/],
  ]){
    const files=readSources('content');
    const path='activities/training.json';
    const doc=JSON.parse(files.get(path));
    edit(doc.definitions.find(a=>a.id==='defensiveForms').data);
    files.set(path,JSON.stringify(doc));
    assert.throws(()=>compile(files),pattern);
  }
});
