import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compile, readSources } from '../tools/compiler.mjs';
import harness from './growth-harness.cjs';

const scenario = (title, fn) => test(title, () => harness.run(fn));

scenario('each of the 53 skills is discoverable from an open offering and fits the ordinary gates', () => {
  const ids = 'basicSwordsmanship unarmedCombat footwork running observation meditation concentration manaSense mining smithing lifting exercise scavenge breathing balance woodcutting woodworking herbalism foraging fishing navigation basicSpearmanship basicAxemanship basicDaggerWielding basicArchery basicShieldHandling basicStaves basicThrowing flexibility sprinting climbing swimming jumping stealth visualization listening manaControl manaInfusion ritualism soulAwareness identify leatherworking tailoring cooking alchemy enchanting jewelcrafting farming skinning butchering tracking hunting trapping'.split(' ');
  assert.deepEqual(Object.keys(SKILLS).sort(), ids.sort());
  for (const id of ids) {
    const c = fixture();
    const action = WORLD.offeringsForSkill(id).find(a => a.discovery[id] && canLearn(c,a,id) && offeringAvailable(c, a));
    assert.ok(action, id);
    processSkillDiscovery(c, action.id, 60 * Math.ceil(SKILLS[id].discoveryThreshold / action.discovery[id]), action);
    assert.ok(c.pendingDiscoveries.includes(id), id);
    while (getPendingDiscovery(c) !== id) declineSkillDiscovery(c);
    assert.ok(acceptSkillDiscovery(c));
    const skill = c.skills[0];
    for (const level of [50, 75]) {
      devSetSkillLevel(c, skill, level);
      devSetDedication(skill, dedicationTarget(skill));
      assert.ok(resolveRefinement(c, id, 'Balanced'), id);
    }
    devSetSkillLevel(c, skill, 99);
    skill.experience = skillXPRequired(99) - .01;
    processGrowth(c, action.id, action.duration);
    assert.equal(c.skillHistory[id].highestLevel, 100);
  }
  const full = fixture(ids.slice(0, 10));
  queueSkillDiscovery(full, ids[10]);
  assert.equal(acceptSkillDiscovery(full), false);
  assert.ok(declineSkillDiscovery(full));
  assert.equal(getDiscoveryThreshold(full, ids[10]), SKILLS[ids[10]].discoveryThreshold / 2);
});

scenario('collection, stone and ore grant only completed units and restore partial work', () => {
  for (const [id, item, duration, cost] of [
    ['mineIronOre','ironOre',300,8], ['breakStone','stone',180,6], ['gatherBranches','branch',120,2],
  ]) {
    const c = fixture();
    assert.ok(startAction(c,id));
    assert.equal(activeAction.profile.duration,duration);
    assert.equal(activeAction.profile.staminaCost,cost);
    advanceSimulation(c,duration - 1);
    assert.deepEqual(c.inventory,{});
    const loaded = decodeSave(encodeSave(c,123));
    applySession(loaded.session);
    advanceSimulation(loaded.character,duration + 2);
    stopAction('Stopped',loaded.character);
    assert.equal(decodeSave(encodeSave(loaded.character,124)).character.inventory[item],2);
  }
});

scenario('all four recipes repeat, stop on shortages and settle once across interruptions', () => {
  for (const [id, from, n, to, count, duration, cost] of [
    ['smeltIronOre','ironOre',2,'ironIngot',1,600,3],
    ['forgeIronNails','ironIngot',1,'ironNails',10,300,4],
    ['forgeIronDagger','ironIngot',1,'ironDagger',1,900,8],
    ['forgeIronSword','ironIngot',3,'ironSword',1,1800,15],
  ]) {
    const c = fixture();
    c.inventory[from] = n - 1;
    assert.equal(startAction(c,id),false);
    c.inventory[from] = 3 * n - 1;
    const handles = quantity => ['ironDagger','ironSword'].includes(to) ? {toolHandle:quantity} : {};
    if (handles(2).toolHandle) assert.equal(startAction(c,id),false);
    Object.assign(c.inventory,handles(2));
    assert.ok(startAction(c,id));
    assert.equal(activeAction.profile.duration,duration);
    assert.equal(activeAction.profile.staminaCost,cost);
    advanceSimulation(c,duration / 2);
    stopAction('Stop',c);
    assert.deepEqual(c.inventory,{[from]:3*n-1,...handles(2)});
    startAction(c,id);
    advanceSimulation(c,duration-1);
    const loaded = decodeSave(encodeSave(c,123));
    applySession(loaded.session);
    const player = loaded.character;
    assert.deepEqual(player.inventory,c.inventory);
    advanceSimulation(player,1);
    assert.deepEqual(player.inventory,{[from]:2*n-1,[to]:count,...handles(1)});
    while (hasPendingDiscovery(player)) declineSkillDiscovery(player);
    const next = decodeSave(encodeSave(player,124));
    applySession(next.session);
    advanceSimulation(next.character,duration+100);
    assert.equal(activeAction,null);
    assert.equal(suspendedAction,null);
    assert.deepEqual(next.character.inventory,{[from]:n-1,[to]:2*count,...handles(0)});
    assert.equal(next.character.actionStatistics[id].completedCycles,2);
  }
});

scenario('automatic recovery and automatic sleep preserve work without extra rewards', () => {
  const c = fixture();
  c.resources.Stamina = 4;
  c.inventory.ironIngot = 2;
  startAction(c,'forgeIronNails');
  advanceSimulation(c,300);
  assert.equal(suspendedAction.id,'forgeIronNails');
  c.autoSleep = true;
  c.fatigue = 30;
  advanceSimulation(c,1);
  assert.equal(activeAction.id,'sleeping');
  const saved = decodeSave(encodeSave(c,12));
  applySession(saved.session);
  const p = saved.character;
  advanceSleep(p,activeAction.profile.duration);
  assert.equal(p.inventory.ironNails,10);
  for(let i=0;i<60 && suspendedAction;i++) advanceSimulation(p,60);
  assert.equal(activeAction.id,'forgeIronNails');
  advanceSimulation(p,300);
  assert.equal(p.inventory.ironIngot,0);
  assert.equal(p.inventory.ironNails,20);
  assert.equal(activeAction,null);
});

scenario('Exercise improves attribute training independently of XP and discovery', () => {
  const c = fixture(['exercise']);
  startAction(c,'physicalExercise');
  advanceSimulation(c,300);
  close(c.skills[0].experience,50-skillXPRequired(1));
  close(c.discoveryProgress.balance,20);
  close(c.attributeSources.Endurance.effort,5 * (1 + 0.6 * 0.001));
  assert.equal(SKILL_EFFECTS.exercise.inherentShare,.4);
  assert.equal(skillEffects({id:'balance',level:99}).benefits.length,0);
});

scenario('invalid inventory and impossible production inputs fail validation', () => {
  const c = fixture();
  for(const inventory of [{ironOre:-1},{stone:0.5},{unknown:2},{ironSword:1e18},null,undefined]){
    c.inventory = inventory;
    assert.throws(()=>encodeSave(c,1),/inventory/);
  }
  c.inventory = {ironOre:2};
  startAction(c,'smeltIronOre');
  c.inventory.ironOre = 0;
  assert.throws(()=>encodeSave(c,1),/inventory/);
  advanceSimulation(c,600);
  assert.equal(activeAction,null);
  assert.equal(c.inventory.ironIngot,undefined);
});

test('Foundations saves keep slots, history, gate credit and partial branch progress', () => {
  const old = harness.runFoundations(() => {
    const c = fixture(['conditioning','gathering','unarmedCombat']);
    for(const skill of c.skills.slice(0,2)){
      devSetSkillLevel(c,skill,50);
      devSetDedication(skill,600);
      assert.ok(resolveRefinement(c,skill.id,REFINEMENTS[skill.id][0].name));
    }
    startAction(c,'gatherBranches');
    advanceSimulation(c,activeAction.profile.duration/2);
    const doc = JSON.parse(encodeSave(c,1));
    delete doc.state.inventory;
    delete doc.session.active.attributeTraining;
    return JSON.stringify(doc);
  });
  harness.run(raw => {
    const saved = decodeSave(raw);
    const c = saved.character;
    applySession(saved.session);
    assert.deepEqual(c.skills.slice(0,3).map(s=>s.id),['exercise','scavenge','unarmedCombat']);
    for(const id of ['exercise','scavenge']){
      assert.equal(c.skillHistory[id].highestLevel,50);
      assert.equal(c.skillHistory[id].refinements[0].refinementId,'balanced');
    }
    close(activeAction.elapsed / activeAction.profile.duration,.5);
    advanceSimulation(c,activeAction.elapsed);
    assert.equal(decodeSave(encodeSave(c,2)).character.inventory.branch,1);
  },old);
});

test('invalid item references, amounts and missing outputs fail compilation', () => {
  for (const change of [d=>d.inputs[0].item='missing',d=>d.inputs[0].quantity=0,d=>d.output.quantity=.5,d=>delete d.output]) {
    const files = readSources('content');
    const path = 'activities/village.json';
    const mod = JSON.parse(files.get(path));
    change(mod.definitions.find(a=>a.id==='smeltIronOre').data);
    files.set(path,JSON.stringify(mod));
    assert.throws(()=>compile(files),/village.json.*smeltIronOre.*(input|output)/);
  }
});
