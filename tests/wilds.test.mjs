import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compile, readSources } from '../tools/compiler.mjs';
import harness from './growth-harness.cjs';

const scenario = (name, fn) => test(name, () => harness.run(fn));

test('reject unavailable wildlife, invalid targets and unsafe multi-output definitions', () => {
  for (const [id, mutate, reason] of [
    ['huntDeer',d=>d.wildlife='hornedRabbit',/Unavailable target/],
    ['trapPheasant',d=>d.wildlife='deer',/Unavailable target/],
    ['huntWildRabbit',d=>delete d.wildlife,/Missing wildlife/],
    ['huntDeer',d=>d.output.quantity=2,/Expected one/],
    ['skinDeer',d=>d.additionalOutputs[0].item='missingHide',/missingHide/],
    ['skinDeer',d=>d.additionalOutputs[0].item='rawHide',/Duplicate output/],
    ['skinDeer',d=>d.additionalOutputs[0].item='deerCarcass',/must differ/],
    ['skinWildRabbit',d=>d.additionalOutputs[0].quantity=.5,/integer/],
  ]) {
    const files=readSources('content'), path='activities/wilds.json', mod=JSON.parse(files.get(path));
    mutate(mod.definitions.find(d=>d.id===id).data);
    files.set(path,JSON.stringify(mod));
    assert.throws(()=>compile(files),reason);
  }
});

scenario('wilderness links and wildlife are local, open and restricted as authored', () => {
  const c=fixture();
  assert.equal(SemitaeContent.byPrimary('perceptual').length,3);
  assert.equal(SemitaeContent.byPrimary('survival').length,3);
  for (const id of ['hunting','trapping','tracking']) {
    assert.equal(SKILLS[id].allocation.inherentShare,.4);
    assert.equal(SKILLS[id].discoveryThreshold,150);
    assert.equal(SKILLS[id].rarity,'Common');
    assert.ok(SKILLS[id].refinements.every(r=>!r.exceptional));
  }
  assert.equal(SemitaeContent.list('wildlife').length,4);
  assert.deepEqual(SemitaeContent.get('wildlife','hornedRabbit').data.methods,[]);
  assert.equal(WORLD.offeringsAt('deepWoodlands').length,0);
  assert.ok(travelTo(c,'woodlandTrails'));
  assert.ok(!travelTo(c,'deepWoodlands'));
  for (const [site,minutes] of [['woodlandMeadows',5],['huntingGrounds',12]]) {
    const t=c.elapsedWorldTime;
    assert.ok(travelTo(c,site));
    const offered=WORLD.offeringsAt(site);
    assert.ok(offered.every(a=>canPerformAction(c,a)));
    const targets=method=>offered.filter(a=>a.selection?.id===method).map(a=>a.wildlife);
    assert.deepEqual(targets('huntWildlife'),site==='huntingGrounds'?['wildRabbit','pheasant','deer']:['wildRabbit','pheasant']);
    assert.deepEqual(targets('trapWildlife'),['wildRabbit','pheasant']);
    assert.ok(travelTo(c,'woodlandTrails'));
    close(c.elapsedWorldTime-t,minutes*120);
  }
});

scenario('track exercises require no tokens and give contextual feedback', () => {
  for(const [id,m,s,f] of [['searchAnimalTracks',5,2,2],['examineAnimalTracks',3,0,3],['followAnimalTrails',15,5,3]]) {
    const c=fixture();
    assert.ok(startAction(c,id));
    const a=activeAction.profile;
    assert.deepEqual([a.duration,a.staminaCost,a.focusCost,a.manaCost],[m*60,s,f,0]);
    advanceSimulation(c,m*60);
    assert.ok(actionStatus && actionStatus===a.feedback);
    assert.deepEqual(c.inventory,{});
    assert.equal(c.discoveryProgress.tracking,10*m);
    stopAction();
  }
});

scenario('all five targets pay normal costs and credit failed attempts, one roll per completion', () => {
  const rows=[
    ['huntWildRabbit',10,5,2,.65,'wildRabbitCarcass'],
    ['huntPheasant',15,6,3,.45,'pheasantCarcass'],
    ['huntDeer',30,12,5,.25,'deerCarcass'],
    ['trapWildRabbit',30,3,2,.60,'wildRabbitCarcass'],
    ['trapPheasant',45,4,3,.40,'pheasantCarcass'],
  ];
  assert.deepEqual(Object.keys(ACTIONS).filter(id=>ACTIONS[id].wildlife).sort(),rows.map(r=>r[0]).sort());
  for(const [id,m,s,f,chance,item] of rows) {
    const trapping=id.startsWith('trap'), primary=trapping?'trapping':'hunting';
    const c=fixture(['basicArchery']);
    c.inventory={woodenArrow:10};
    let rolls=0;
    const fail=()=>{rolls++;return chance};
    assert.ok(startAction(c,id));
    const a=activeAction.profile;
    assert.deepEqual([a.duration,a.staminaCost,a.focusCost,a.manaCost,a.successChance],[m*60,s,f,0,chance]);
    assert.equal(a.exertion,trapping?'light':'strenuous');
    assert.ok(a.discovery.tracking<10);
    advanceSimulation(c,m*60-1,fail);
    assert.equal(rolls,0);
    const save=decodeSave(encodeSave(c,100));
    applySession(save.session);
    const p=save.character;
    advanceSimulation(p,1,fail);
    assert.equal(rolls,1);
    assert.equal(p.actionStatistics[id].lastSuccess,false);
    assert.equal(p.discoveryProgress[primary],10*m);
    assert.ok(p.attributeSources.Perception.effort>0);
    close(p.resources.Stamina,Math.min(100,100-s+m*a.recoveryRate));
    close(p.resources.Focus,Math.min(100,100-f+.15*m));
    assert.deepEqual(p.inventory,{woodenArrow:10});
    assert.equal(p.skills[0].experience,0);
    while(hasPendingDiscovery(p)) declineSkillDiscovery(p);
    advanceSimulation(p,m*60,()=>{rolls++;return chance-.00001});
    assert.equal(rolls,2);
    assert.deepEqual(p.inventory,{woodenArrow:10,[item]:1});
    const stats=decodeSave(encodeSave(p,101)).character.actionStatistics[id];
    assert.deepEqual([stats.completedCycles,stats.successes],[2,1]);
    stopAction();
    const trained=fixture([primary]);
    assert.ok(startAction(trained,id));
    advanceSimulation(trained,activeAction.profile.duration,()=>.99);
    assert.ok(trained.skills[0].level>1);
    assert.deepEqual(trained.inventory,{});
    stopAction();
  }
});

scenario('contextual modifiers apply in scope and bound the combined probability', () => {
  const c=fixture(['tracking','hunting','observation','stealth','listening','navigation','trapping']);
  close(actionProfile(c,'huntDeer').successChance,.252475);
  close(actionProfile(c,'trapPheasant').successChance,.401575);
  close(actionProfile(c,'fishRiver').successChance,.50);
  close(actionProfile(c,'huntDeer').duration,1800/1.00025);
  close(actionProfile(c,'trapPheasant').duration,2700/1.0002);
  for(const s of c.skills.filter(Boolean)) devSetSkillLevel(c,s,100);
  close(actionProfile(c,'huntWildRabbit').successChance,.85);
  close(actionProfile(c,'huntDeer').successChance,.45);
  close(actionProfile(c,'trapWildRabbit').successChance,.7575);
  assert.ok(actionProfile(c,'huntDeer').staminaCost>0);
  assert.ok(actionProfile(c,'followAnimalTrails').duration<900);
});

scenario('whole and skinned items survive examination, interruption, reloading and processing', () => {
  for(const [method,species,hides,meat] of [
    ['hunt','WildRabbit',1,1],['trap','WildRabbit',1,1],['hunt','Deer',4,8],
    ['hunt','Pheasant',0,1],['trap','Pheasant',0,1]]) {
    let c=fixture();
    const whole=species[0].toLowerCase()+species.slice(1)+'Carcass', part='skinned'+species+'Carcass';
    const clear=()=>{while(hasPendingDiscovery(c)) declineSkillDiscovery(c);stopAction()};
    function reload(){
      const saved=decodeSave(encodeSave(c,100));
      applySession(saved.session);
      c=saved.character;
    }
    function run(id,target) {
      assert.ok(startAction(c,id,id,target),id);
      const before=JSON.stringify(c.inventory);
      advanceSimulation(c,activeAction.profile.duration-1);
      reload();
      assert.equal(JSON.stringify(c.inventory),before);
      advanceSimulation(c,1,()=>0);
      clear();
      reload();
    }
    const n=hides===1?2:1;
    for(let i=0;i<n;i++)run(method+species);
    run('examineItem',whole);
    assert.equal(c.examinations[whole],1);
    assert.equal(c.inventory[whole],n);
    if(hides){
      assert.ok(!startAction(c,'butcher'+species));
      assert.ok(startAction(c,'skin'+species));
      advanceSimulation(c,119);
      stopAction();
      assert.deepEqual(c.inventory,{[whole]:n});
      for(let i=0;i<n;i++)run('skin'+species);
      assert.deepEqual(c.inventory,{[whole]:0,rawHide:n*hides,[part]:n});
      assert.ok(!startAction(c,'skin'+species));
      run('examineItem',part);
      assert.equal(c.examinations[part],1);
      run('tanHide');run('tanHide');run('craftLeatherGloves');
      assert.equal(c.inventory.leatherGloves,1);
    }
    for(let i=0;i<n;i++)run('butcher'+species);
    assert.equal(c.inventory.rawMeat,meat*n);
    assert.ok(!startAction(c,'butcher'+species));
    run('roastMeat');
    assert.equal(c.inventory.roastedMeat,1);
  }
});

scenario('overflow blocks both outputs and facility processing leaves personal carcasses untouched', () => {
  const c=fixture();
  c.inventory={deerCarcass:1,skinnedDeerCarcass:Number.MAX_SAFE_INTEGER};
  assert.ok(!startAction(c,'skinDeer'));
  assert.equal(c.inventory.deerCarcass,1);
  assert.ok(startAction(c,'skinAnimal'));
  advanceSimulation(c,600);
  assert.ok(startAction(c,'butcherAnimal'));
  advanceSimulation(c,600);
  assert.deepEqual(c.inventory,{deerCarcass:1,skinnedDeerCarcass:Number.MAX_SAFE_INTEGER,rawHide:1,rawMeat:3});
});

scenario('meadow target and preview remain distinct through automatic recovery, sleep and reload', () => {
  const c=fixture(['meditation','manaSense','concentration']);
  c.resources.Stamina=5;
  c.resources.Focus=2;
  c.focusThreshold=c.recoveryThreshold=25;
  assert.ok(startAction(c,'huntWildRabbit','meadowHuntWildRabbit'));
  advanceSimulation(c,600,()=>0);
  assert.equal(suspendedAction.offeringId,'meadowHuntWildRabbit');
  c.selections.huntWildlife='huntPheasant';
  assert.ok(beginSleep(c,600));
  const saved=decodeSave(encodeSave(c,120));
  applySession(saved.session);
  const p=saved.character;
  advanceSleep(p,600);
  for(let i=0;i<20 && suspendedAction;i++)advanceSimulation(p,activeAction.profile.duration);
  assert.equal(activeAction.offeringId,'meadowHuntWildRabbit');
  assert.equal(p.selections.huntWildlife,'huntPheasant');
  assert.equal(activeAction.completedCycles,1);
  assert.deepEqual(p.inventory,{wildRabbitCarcass:1});
});
