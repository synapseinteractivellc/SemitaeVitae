import { test } from 'node:test';
import harness from './growth-harness.cjs';

const scenario = (name, fn) => test(name, () => harness.run(fn));

scenario('all study subjects use only mental skills and cost the selected amount', () => {
  const c = fixture();
  assert.equal(SemitaeContent.list('classification').length, 11);
  assert.ok(SemitaeContent.byPrimary('mental').some(s=>s.id==='meditation'));
  for (const id of ['library','magesWorkshop','temple']) assert.ok(locationAvailable(c,WORLD.location(id)));
  const choices = Object.values(ACTIONS).filter(a=>a.selection?.id==='libraryStudy');
  assert.equal(choices.length,18);
  assert.equal(new Set(choices.map(a=>a.selection.subject)).size,6);
  for (const a of choices) {
    const [minutes, cost, first] = { Read:[10,3,'concentration'], Study:[20,8,'concentration'],
      Visualize:[15,6,'visualization'] }[a.selection.focus];
    assert.ok(startAction(c,a.id));
    assert.equal(a.duration,minutes*60);
    assert.equal(a.focusCost,cost);
    assert.equal(a.discovery[first],10);
    assert.deepEqual(Object.keys(a.discovery).sort(),a.selection.focus==='Read' ?
      ['concentration'] : ['concentration','visualization']);
  }
  startAction(c,'readMagicalTheory');
  advanceSimulation(c,600);
  close(c.resources.Focus,98.5);
  assert.deepEqual(Object.keys(c.discoveryProgress),['concentration']);
});

scenario('fractional regeneration and sleep use world minutes, offline time only banks opportunity', () => {
  const c = fixture();
  c.resources.Mana = c.resources.Focus = 0;
  accumulateOfflineTime(c,3600);
  close(c.resources.Focus,0);
  close(c.resources.Mana,0);
  assert.equal(c.attributes.Focus,10);
  advanceSimulation(c,30);
  close(c.resources.Mana,.1);
  close(c.resources.Focus,.075);
  assert.ok(beginSleep(c,120));
  advanceSleep(c,120);
  close(c.resources.Mana,.7);
  close(c.resources.Focus,1.575);
  assert.ok(startAction(c,'manaRecovery'));
  advanceSimulation(c,300);
  close(c.resources.Mana,4.7);
  close(c.resources.Focus,2.325);
  assert.deepEqual(c.discoveryProgress,{});
  c.resources.Focus=0;
  assert.ok(startAction(c,'meditation','templeMeditation'));
  advanceSimulation(c,60);
  close(c.resources.Focus,1.5);
  close(c.resources.Mana,4.9);
  stopAction();
  advanceSimulation(c,60000);
  close(c.resources.Focus,100);
  close(c.resources.Mana,80);
});

scenario('dual shortage keeps the original infusion through save, sleep and ordered recovery', () => {
  let c = fixture(['meditation','manaSense']);
  c.resources.Mana=15;
  c.resources.Focus=3;
  c.manaThreshold=c.focusThreshold=25;
  c.inventory={ironIngot:4};
  assert.ok(startAction(c,'infuseIron'));
  advanceSimulation(c,150);
  close(c.resources.Mana,8);
  close(c.resources.Focus,1.875);
  advanceSimulation(c,150);
  close(c.resources.Mana,1);
  close(c.resources.Focus,.75);
  assert.equal(activeAction.id,'manaRecovery');
  assert.deepEqual(suspendedAction.recovering,['Mana','Focus']);
  assert.ok(beginSleep(c,60));
  advanceSleep(c,30);
  const saved=decodeSave(encodeSave(c,123));
  applySession(saved.session);
  c=saved.character;
  advanceSleep(c,30);
  advanceSimulation(c,1500);
  assert.equal(activeAction.id,'meditation');
  assert.equal(suspendedAction.id,'infuseIron');
  for (let i=0;i<20 && suspendedAction;i++) advanceSimulation(c,activeAction.profile.duration);
  assert.equal(activeAction.id,'infuseIron');
  assert.equal(c.selections.infusion,'infuseIron');
  assert.equal(activeAction.completedCycles,1);
  assert.ok(c.resources.Focus>=25 && c.resources.Mana>=20);
  assert.deepEqual(c.inventory,{ironIngot:4});
});

scenario('practice uses free samples, rejects short starts and stops explicitly without automation', () => {
  for (const [id,mana,focus] of [['infuseStone',10,2],['infuseWood',5,2],['infuseIron',15,3]]) {
    const c=fixture();
    c.autoRecovery=false;
    c.resources.Mana=0;
    c.resources.Focus=0;
    assert.ok(!startAction(c,id));
    assert.ok(startAction(c,'manaRecovery'));
    c.resources.Mana=mana;
    c.resources.Focus=focus;
    assert.ok(startAction(c,id));
    advanceSimulation(c,300);
    assert.equal(activeAction,null);
    assert.match(actionStatus,/Insufficient Mana and Focus/);
    assert.deepEqual(c.inventory,{});
    close(c.resources.Mana,1);
    close(c.resources.Focus,.75);
  }
});

scenario('unskilled examination leads to Identify and preserves item facts, quantity and target', () => {
  const c=fixture();
  assert.ok(!startAction(c,'examineItem','examineItem','ironNails'));
  c.inventory={ironNails:5};
  assert.ok(startAction(c,'examineItem','examineItem','ironNails'));
  advanceSimulation(c,120);
  close(c.resources.Focus,98.3);
  assert.equal(c.examinations.ironNails,1);
  advanceSimulation(c,840);
  assert.equal(getPendingDiscovery(c),'identify');
  assert.ok(acceptSkillDiscovery(c));
  advanceSimulation(c,1700);
  assert.equal(c.examinations.ironNails,2);
  assert.ok(c.skills[0].level>1);
  assert.ok(activeAction.profile.duration<120);
  const saved=decodeSave(encodeSave(c,234));
  applySession(saved.session);
  assert.equal(activeAction.itemId,'ironNails');
  assert.deepEqual(saved.character.examinations,{ironNails:2});
  assert.deepEqual(saved.character.inventory,{ironNails:5});
  assert.deepEqual(Object.keys(SemitaeContent.get('item','ironNails').data),['properties']);
  c.examinations.ironNails=3;
  assert.throws(()=>encodeSave(c,123),/examinations/);
});

scenario('contextual efficiency has a positive cost and no unrelated bonus', () => {
  const c=fixture(['manaControl','concentration','manaInfusion','visualization','breathing']);
  const p=actionProfile(c,'infuseIron');
  assert.ok(p.manaCost>0 && p.manaCost<15 && p.focusCost>0 && p.focusCost<3);
  assert.ok(p.duration<300);
  close(actionProfile(c,'examineItem').focusCost,2);
  close(actionProfile(c,'manipulateMana').manaCost,5/(1+.025/100));
  assert.ok(actionProfile(c,'mentalRehearsal').training>0);
  close(actionProfile(fixture(['visualization']),'swordPractice').training,0);
  close(actionProfile(c,'meditation').manaCost,0);
});

scenario('accelerated time debits the same partial cycle and clamps both pools', () => {
  const c=fixture();
  c.timeBank=60;
  assert.ok(startAction(c,'manipulateMana'));
  assert.ok(setTimeSpeed(c,5));
  tick(c,1.2);
  close(c.elapsedWorldTime,60);
  close(c.resources.Mana,77.7);
  close(c.resources.Focus,99.65);
  c.resources.Mana=c.resources.Focus=0;
  advanceMentalResources(c,60,activeAction.profile);
  close(c.resources.Mana,0);
  close(c.resources.Focus,0);
});

scenario('low Focus triggers meditation and resumes the selected Library approach', () => {
  const c=fixture(['meditation','concentration','manaSense','visualization']);
  c.focusThreshold=25;
  c.resources.Focus=8;
  assert.ok(startAction(c,'studyAnatomy'));
  advanceSimulation(c,1200);
  assert.equal(activeAction.id,'meditation');
  assert.equal(suspendedAction.id,'studyAnatomy');
  assert.ok(activeAction.profile.focusRecovery>1);
  for(let i=0;i<15 && suspendedAction;i++) advanceSimulation(c,activeAction.profile.duration);
  assert.equal(activeAction.id,'studyAnatomy');
  assert.equal(c.selections.libraryStudy,'studyAnatomy');
  assert.ok(c.resources.Focus>=25);
});

scenario('disabling automatic recovery while asleep cancels the interrupted recovery', () => {
  const c=fixture();
  c.resources.Mana=5;
  assert.ok(startAction(c,'manipulateMana'));
  advanceSimulation(c,120);
  assert.equal(activeAction.id,'manaRecovery');
  assert.ok(beginSleep(c,60));
  c.autoRecovery=false;
  advanceSleep(c,60);
  assert.equal(activeAction,null);
  assert.equal(suspendedAction,null);
  assert.match(actionStatus,/disabled/);
});
