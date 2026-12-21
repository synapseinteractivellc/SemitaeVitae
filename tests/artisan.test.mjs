import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compile, readSources } from '../tools/compiler.mjs';
import harness from './growth-harness.cjs';

test('invalid item metadata and travel references fail publication checks', () => {
  for(const [file,change,expected] of [
    ['world/gwendon/artisan.json', d=>d.travel.from='missingSite',/missingSite/],
    ['world/gwendon/artisan.json', d=>d.travel.from='farmlands',/distinct locations/],
    ['world/gwendon/artisan.json', d=>d.travel.seconds=-1,/seconds/],
    ['items/artisan.json', d=>d.rarity='unknownTier',/unknownTier/],
    ['items/artisan.json', d=>delete d.rarity,/rarity/],
  ]) {
    const files=readSources('content');
    const mod=JSON.parse(files.get(file));
    change(mod.definitions[0].data);
    files.set(file,JSON.stringify(mod));
    assert.throws(()=>compile(files),expected);
  }
});

const scenario = (name, fn) => test(name, () => harness.run(fn));

scenario('all Artisan skills and their contexts follow Common progression', () => {
  assert.equal(SemitaeContent.byPrimary('crafting').length,8);
  assert.equal(SemitaeContent.byPrimary('gathering').length,9);
  const ids = ['leatherworking','tailoring','cooking','alchemy','enchanting','jewelcrafting','farming','skinning','butchering'];
  const c=fixture(ids);
  for (const id of ids) {
    const skill=SKILLS[id];
    assert.equal(skill.rarity,'Common');
    assert.equal(skill.discoveryThreshold,150);
    assert.equal(skill.allocation.inherentShare,.4);
    assert.equal(refinementDefinitions(id)[0].id,'balanced');
    assert.ok(skill.refinements.length>=3 && skill.refinements.every(r=>!r.exceptional));
    for (const a of WORLD.offeringsForSkill(id)) {
      assert.equal(a.experience[id],10);
      assert.equal(a.discovery[id],10);
      assert.ok(actionProfile(c,a.id).duration<a.duration);
      assert.equal(a.familiarityFloor,.2);
      for(const other of Object.keys(a.discovery).filter(k=>k!==id)) {
        assert.equal(a.experience[other],3);
        assert.equal(a.discovery[other],4);
      }
    }
  }
  close(actionProfile(c,'skinAnimal').staminaCost,5/1.0001);
  close(actionProfile(c,'cookFish').staminaCost,2);
  assert.equal(actionProfile(c,'cookFish').inputs[0].quantity,1);
});

scenario('five round trips advance world time once per leg while preserving interrupted work', () => {
  const c=fixture();
  c.resources.Mana=0;
  c.resources.Focus=0;
  assert.ok(startAction(c,'harvestWheat'));
  advanceSimulation(c,37);
  const bank=c.timeBank;
  for (const [id,min] of Object.entries({farmlands:5,tannery:4,tailorsWorkshop:3,tavern:2,jewelersWorkshop:3})) {
    const t=c.elapsedWorldTime;
    assert.ok(travelTo(c,id));
    assert.equal(decodeSave(encodeSave(c,20)).character.locationId,id);
    assert.ok(travelTo(c,'gwendon'));
    assert.equal(c.elapsedWorldTime,t+min*120);
    assert.equal(activeAction.elapsed,37);
    assert.deepEqual(c.inventory,{});
  }
  assert.equal(c.timeBank,bank);
  close(c.resources.Mana,c.elapsedWorldTime*.2/60);
  close(c.resources.Focus,c.elapsedWorldTime*.15/60);
  assert.ok(!travelTo(c,'outskirts'));
});

scenario('all 33 new items are obtainable from an empty ledger, persist and support examination', () => {
  // Independent oracle. Each row describes one completed batch and the exact material debit.
  const recipes = {
    wheat:['harvestWheat',5,10,8], vegetables:['harvestVegetables',3,5,4],
    plantFiber:['harvestFiberCrops',5,10,6], flour:['millWheat',3,5,3,{wheat:5}],
    rawHide:['skinAnimal',1,10,5], rawMeat:['butcherAnimal',3,10,5],
    leather:['tanHide',1,30,5,{rawHide:1}], leatherGloves:['craftLeatherGloves',1,15,4,{leather:2}],
    leatherBoots:['craftLeatherBoots',1,25,6,{leather:3}], leatherArmor:['craftLeatherArmor',1,60,12,{leather:6}],
    thread:['spinThread',2,10,2,{plantFiber:3}], cloth:['weaveCloth',1,15,3,{thread:4}],
    clothShirt:['sewClothShirt',1,20,3,{cloth:2}], clothTrousers:['sewClothTrousers',1,20,3,{cloth:2}],
    paddedArmor:['craftPaddedArmor',1,45,6,{cloth:5}],
    bread:['bakeBread',1,15,2,{flour:2}], cookedFish:['cookFish',1,10,2,{freshwaterFish:1}],
    roastedMeat:['roastMeat',1,10,2,{rawMeat:1}], vegetableStew:['cookVegetableStew',1,15,3,{vegetables:3,edibleRoot:1}],
    berryPreserve:['makeBerryPreserve',1,10,2,{wildBerry:5}],
    heartyStew:['cookHeartyStew',1,20,4,{rawMeat:2,vegetables:2,mushroom:1}],
    minorHealingSalve:['prepareMinorHealingSalve',1,10,1,{preparedHerb:2},3],
    minorStaminaPotion:['prepareMinorStaminaPotion',1,15,1,{preparedHerb:1,wildBerry:2},4],
    minorManaPotion:['prepareMinorManaPotion',1,20,1,{preparedHerb:2,mushroom:1},5],
    minorFocusPotion:['prepareMinorFocusPotion',1,15,1,{preparedHerb:1,edibleRoot:2},4],
    copperOre:['mineCopperOre',1,5,7], roughGemstone:['searchGemstones',1,10,8],
    copperIngot:['smeltCopperOre',1,10,3,{copperOre:2}],
    polishedGemstone:['polishGemstone',1,10,1,{roughGemstone:1},3],
    copperRing:['craftCopperRing',1,15,2,{copperIngot:1},3],
    copperPendant:['craftCopperPendant',1,15,2,{copperIngot:1},3],
    gemstoneRing:['craftGemstoneRing',1,20,2,{copperRing:1,polishedGemstone:1},4],
    gemstonePendant:['craftGemstonePendant',1,20,2,{copperPendant:1,polishedGemstone:1},4],
  };
  assert.equal(Object.keys(recipes).length,33);
  for(const [item,[id,n,min,sp,inputs={},focus=0]] of Object.entries(recipes)) {
    const a=ACTIONS[id], d=SemitaeContent.get('item',item).data;
    assert.deepEqual(a.output,{item,quantity:n});
    assert.deepEqual(Object.fromEntries((a.inputs??[]).map(i=>[i.item,i.quantity])),inputs);
    assert.deepEqual([a.duration,a.staminaCost,a.focusCost,a.manaCost],[min*60,sp,focus,0]);
    assert.ok(d.classification && d.rarity==='common' && d.properties.length===2);
    const c=fixture();
    function make(product, count, depth=0) {
      assert.ok(depth<8,product);
      const action=Object.values(ACTIONS).find(a=>a.output?.item===product);
      assert.ok(action,product);
      while ((c.inventory[product]??0)<count) {
        for(const input of action.inputs??[]) make(input.item,input.quantity,depth+1);
        assert.ok(startAction(c,action.id),action.id);
        const before=c.inventory[product]??0;
        advanceSimulation(c,action.duration,()=>0);
        assert.equal(c.inventory[product],before+action.output.quantity);
        stopAction();
        while(hasPendingDiscovery(c)) declineSkillDiscovery(c);
      }
    }
    make(item,n);
    assert.ok(startAction(c,'examineItem','examineItem',item));
    advanceSimulation(c,120);
    const restored=decodeSave(encodeSave(c,200)).character;
    assert.equal(restored.examinations[item],1);
    assert.equal(restored.inventory[item],n);
    stopAction();
  }
});

scenario('limiting ingredient, atomic multi-input completion and saved preview stay independent', () => {
  const c=fixture();
  c.inventory={rawMeat:7,vegetables:4,mushroom:3};
  assert.equal(materialLimit(c,ACTIONS.cookHeartyStew.inputs),2);
  assert.ok(startAction(c,'cookHeartyStew'));
  advanceSimulation(c,1199);
  stopAction();
  assert.deepEqual(c.inventory,{rawMeat:7,vegetables:4,mushroom:3});
  assert.ok(startAction(c,'cookHeartyStew'));
  advanceSimulation(c,1199);
  c.selections.cooking='bakeBread';
  const save=decodeSave(encodeSave(c,123));
  applySession(save.session);
  const p=save.character;
  assert.equal(p.selections.cooking,'bakeBread');
  assert.equal(activeAction.id,'cookHeartyStew');
  advanceSimulation(p,1);
  assert.deepEqual(p.inventory,{rawMeat:5,vegetables:2,mushroom:2,heartyStew:1});
  while(hasPendingDiscovery(p)) declineSkillDiscovery(p);
  advanceSimulation(p,1200);
  assert.deepEqual(p.inventory,{rawMeat:3,vegetables:0,mushroom:1,heartyStew:2});
  assert.equal(activeAction,null);
  assert.equal(materialLimit(p,ACTIONS.cookHeartyStew.inputs),0);
  assert.equal(p.actionStatistics.cookHeartyStew.completedCycles,2);
});

scenario('alchemy resumes the original suspended recipe through sleep and reload', () => {
  const c=fixture(['meditation','manaSense']);
  c.resources.Focus=3;
  c.focusThreshold=25;
  c.inventory={preparedHerb:4};
  assert.ok(startAction(c,'prepareMinorHealingSalve'));
  advanceSimulation(c,600);
  assert.equal(activeAction.id,'meditation');
  assert.equal(suspendedAction.id,'prepareMinorHealingSalve');
  c.selections.alchemy='prepareMinorManaPotion';
  assert.ok(beginSleep(c,60));
  const save=decodeSave(encodeSave(c,123));
  applySession(save.session);
  const p=save.character;
  advanceSleep(p,60);
  for(let i=0;i<20 && suspendedAction;i++) advanceSimulation(p,activeAction.profile.duration);
  assert.equal(activeAction.id,'prepareMinorHealingSalve');
  assert.equal(p.selections.alchemy,'prepareMinorManaPotion');
  advanceSimulation(p,600);
  assert.deepEqual(p.inventory,{preparedHerb:0,minorHealingSalve:2});
  assert.equal(activeAction,null);
});

scenario('enchanting spends only the authored resources and keeps possessions untouched', () => {
  for (const [id,min,mana,focus] of [['runeInscription',5,5,3],['magicalBinding',10,15,5],['gemstoneEnchantment',10,20,5]]) {
    const c=fixture();
    c.inventory={gemstoneRing:1,polishedGemstone:2};
    assert.ok(startAction(c,id));
    advanceSimulation(c,min*60);
    close(c.resources.Mana,80-mana+.2*min);
    close(c.resources.Focus,100-focus+.15*min);
    close(c.resources.Stamina,100);
    assert.deepEqual(c.inventory,{gemstoneRing:1,polishedGemstone:2});
    assert.equal(c.discoveryProgress.enchanting,min*10);
    stopAction();
  }
});
