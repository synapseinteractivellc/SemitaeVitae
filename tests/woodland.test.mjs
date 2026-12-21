import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compile, readSources } from '../tools/compiler.mjs';
import harness from './growth-harness.cjs';

const scenario = (name, fn) => test(name, () => harness.run(fn));

scenario('all woodland activities have open sites, authored costs, effort and primary/secondary rates', () => {
  for (const [id, minutes, cost, skills] of [
    ['fellTree',15,20,'woodcutting breathing lifting balance'],
    ['collectDeadwood',5,5,'scavenge observation'],
    ['sawLogs',10,8,'woodworking breathing concentration'],
    ['carveToolHandle',5,3,'woodworking concentration'],
    ['carveWoodenStaff',15,5,'woodworking concentration'],
    ['gatherMedicinalHerbs',5,3,'herbalism observation'],
    ['prepareMedicinalHerbs',5,1,'herbalism concentration'],
    ['gatherWildBerries',3,2,'foraging observation'],
    ['gatherMushrooms',5,3,'foraging observation'],
    ['gatherEdibleRoots',5,4,'foraging observation'],
    ['fishRiver',10,2,'fishing observation concentration'],
    ['exploreWoodlandTrails',15,5,'navigation observation balance'],
  ]) {
    const action = WORLD.offering(id);
    assert.ok(offeringAvailable(fixture(), action));
    assert.equal(action.duration, minutes * 60);
    assert.equal(action.staminaCost, cost);
    assert.ok(Object.keys(action.effort).length);
    const ids = skills.split(' ');
    assert.deepEqual(Object.keys(action.discovery), ids);
    assert.deepEqual(Object.keys(action.experience), ids);
    ids.forEach((skill,i) => {
      assert.equal(action.discovery[skill], i ? 4 : 10);
      assert.equal(action.experience[skill], i ? 3 : 10);
    });
  }
});

scenario('six random harvests pay ordinary costs and progression regardless of the roll', () => {
  const rows = [
    ['gatherMedicinalHerbs',.65,'medicinalHerb',1],
    ['gatherWildBerries',.85,'wildBerry',3],
    ['gatherMushrooms',.70,'mushroom',1],
    ['gatherEdibleRoots',.80,'edibleRoot',2],
    ['fishRiver',.50,'freshwaterFish',1],
    ['searchGemstones',.25,'roughGemstone',1],
  ];
  assert.deepEqual(Object.keys(ACTIONS).filter(id => ACTIONS[id].successChance !== undefined && !ACTIONS[id].wildlife).sort(),
    rows.map(r => r[0]).sort());
  for (const [id, chance, item, quantity] of rows) {
    const c = fixture(['observation']);
    assert.ok(startAction(c,id));
    const a = activeAction.profile;
    const primary = Object.keys(a.discovery)[0];
    const minutes = a.duration / 60;
    assert.equal(a.successChance, chance);
    let rolls = 0;
    const fail = () => { rolls++; return chance; };
    advanceSimulation(c, a.duration, fail);
    assert.equal(rolls,1);
    assert.equal(c.elapsedWorldTime,a.duration);
    close(c.resources.Stamina,100-a.staminaCost+minutes*a.recoveryRate);
    assert.deepEqual(c.inventory,{});
    assert.equal(c.discoveryProgress[primary],10*minutes);
    close(c.skills[0].experience,3*minutes);
    close(c.attributeSources.Perception.effort,minutes);
    assert.equal(c.actionStatistics[id].lastSuccess,false);
    assert.equal(activeAction.id,id);
    advanceSimulation(c,a.duration,() => { rolls++; return chance-.00001; });
    assert.equal(rolls,2);
    assert.equal(c.inventory[item],quantity);
    const stats = decodeSave(encodeSave(c,12)).character.actionStatistics[id];
    assert.equal(stats.successes,1);
    assert.equal(stats.completedCycles,2);
    assert.equal(stats.lastSuccess,true);
    stopAction('',c);
  }
});

scenario('failed fishing alone discovers Fishing and never runs down the river', () => {
  const c = fixture();
  startAction(c,'fishRiver');
  advanceSimulation(c,1200,()=>.99);
  assert.ok(acceptSkillDiscovery(c));
  assert.equal(c.skills[0].id,'fishing');
  assert.deepEqual(c.inventory,{});
  const log = c.systemLog.length;
  for(let i=0;i<30;i++){
    advanceSimulation(c,activeAction.profile.duration,()=>0);
    while(hasPendingDiscovery(c)) declineSkillDiscovery(c);
  }
  assert.equal(c.inventory.freshwaterFish,30);
  assert.equal(c.actionStatistics.fishRiver.completedCycles,32);
  for (const entry of c.systemLog.slice(log)) {
    assert.match(entry.message, /^(Fishing reached level |Skill (discovered|declined): |Your efforts during Fish the River increased )/);
  }
});

scenario('proportional rates, scope, ordinary focuses and 100% ceiling', () => {
  const c = fixture(['herbalism','foraging','fishing','navigation','woodcutting','woodworking']);
  for (const skill of c.skills.filter(Boolean)) {
    devSetSkillLevel(c,skill,100);
    assert.equal(SKILL_EFFECTS[skill.id].inherentShare,.4);
    assert.equal(refinementDefinitions(skill.id).length,skill.id==='navigation'?4:5);
  }
  const routes = skillEffects(c.skills[3]).benefits;
  assert.equal(routes.length,2);
  for (const benefit of routes) {
    assert.equal(benefit.stat,'efficiency');
    assert.deepEqual(benefit.actions,['followAnimalTrails','huntDeer']);
  }
  close(actionProfile(c,'followAnimalTrails').staminaCost,5/1.04);
  close(actionProfile(c,'huntDeer').staminaCost,12/1.04);
  close(actionProfile(c,'huntWildRabbit').staminaCost,5);
  const chance = id => actionProfile(c,id).successChance;
  close(chance('gatherMedicinalHerbs'),.80);
  close(chance('gatherMushrooms'),.875);
  close(chance('gatherEdibleRoots'),.975);
  close(chance('fishRiver'),.70);
  assert.equal(chance('prepareMedicinalHerbs'),null);
  assert.equal(chance('gatherWildBerries'),1);
  c.skills[1].refinements = [50,75].map(level=>({level,refinementId:'detection'}));
  close(chance('gatherMushrooms'),.953);
  assert.equal(chance('gatherEdibleRoots'),1);
  startAction(c,'gatherWildBerries');
  advanceSimulation(c,activeAction.profile.duration,()=>assert.fail('guaranteed outcome rolled'));
  assert.equal(c.inventory.wildBerry,3);
});

scenario('a pending roll survives sleep, recovery and multiple reloads without duplication', () => {
  let c = fixture();
  c.resources.Stamina = 4;
  let rolls = 0;
  const roll = () => { rolls++; return 0; };
  function reload(){
    const saved = decodeSave(encodeSave(c,42));
    applySession(saved.session);
    c = saved.character;
  }
  startAction(c,'gatherEdibleRoots');
  advanceSimulation(c,150,roll);
  c.fatigue = 30;
  c.autoSleep = true;
  advanceSimulation(c,1,roll);
  assert.equal(activeAction.id,'sleeping');
  reload();
  advanceSleep(c,activeAction.profile.duration);
  reload();
  assert.equal(activeAction.elapsed,150);
  assert.equal(rolls,0);
  c.resources.Stamina = 4;
  advanceSimulation(c,150,roll);
  assert.equal(suspendedAction.id,'gatherEdibleRoots');
  reload();
  assert.equal(c.inventory.edibleRoot,2);
  while (suspendedAction) advanceSimulation(c,60,roll);
  assert.equal(rolls,1);
  advanceSimulation(c,299,roll);
  stopAction('',c);
  reload();
  assert.equal(c.inventory.edibleRoot,2);
  assert.equal(rolls,1);
});

scenario('guaranteed harvesting, woodworking, herbs and navigation require no random draw', () => {
  const c = fixture();
  const place = c.locationId;
  function complete(id) {
    assert.ok(startAction(c,id),id);
    advanceSimulation(c,activeAction.profile.duration,()=>assert.fail(id));
    while(hasPendingDiscovery(c)) declineSkillDiscovery(c);
  }
  complete('fellTree');
  assert.equal(c.inventory.log,3);
  complete('sawLogs');
  complete('carveWoodenStaff');
  complete('collectDeadwood');
  complete('carveToolHandle');
  c.inventory.medicinalHerb = 2;
  complete('prepareMedicinalHerbs');
  assert.deepEqual(c.inventory,{log:1,woodenPlank:4,woodenStaff:1,branch:1,toolHandle:1,
    medicinalHerb:0,preparedHerb:1});
  assert.ok(acquireSkill(c,'navigation'));
  complete('exploreWoodlandTrails');
  assert.equal(c.locationId,place);
  assert.ok(c.skills[0].level > 1);
  assert.equal(c.actionStatistics.exploreWoodlandTrails.completedCycles,1);
});

scenario('legacy weapon orders stop safely, new jobs spend both inputs once', () => {
  const c = fixture();
  c.inventory = {ironIngot:6,ironSword:2,toolHandle:1};
  startAction(c,'forgeIronSword');
  advanceSimulation(c,300);
  const old = JSON.parse(encodeSave(c,10));
  delete old.session.active.successChance;
  delete old.state.inventory.toolHandle;
  const saved = decodeSave(JSON.stringify(old));
  assert.equal(saved.session.active,null);
  assert.match(saved.session.status,/Tool Handle/);
  assert.deepEqual(saved.character.inventory,{ironIngot:6,ironSword:2});
  advanceSimulation(c,1500);
  assert.equal(activeAction,null);
  assert.deepEqual(c.inventory,{ironIngot:3,ironSword:3,toolHandle:0});
});

test('compiler rejects malformed chances, invalid modifiers and duplicate ingredients', () => {
  for(const [path,id,mutate,reason] of [
    ['activities/woodland','fishRiver',d=>d.successChance=1.1,/successChance/],
    ['activities/woodland','fishRiver',d=>delete d.output,/output/],
    ['activities/woodland','sawLogs',d=>d.successChance=.5,/input-free/],
    ['activities/village','forgeIronSword',d=>d.inputs.push(d.inputs[0]),/Duplicate ingredient/],
    ['skills/fishing','fishing',d=>d.contexts[0].activityId='running',/probabilistic/],
  ]) {
    const files = readSources('content');
    const file = path+'.json';
    const mod = JSON.parse(files.get(file));
    mutate(mod.definitions.find(d=>d.id===id).data);
    files.set(file,JSON.stringify(mod));
    assert.throws(()=>compile(files), reason);
  }
});
