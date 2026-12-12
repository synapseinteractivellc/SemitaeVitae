'use strict';
// Developer-only mutations. No production progression formulas are changed.
function devSetSkillLevel(c,s,level){
  if(!Number.isInteger(level)||level<1||level>100)return false;
  // Rewind the target skill's milestone history so barriers can be retested.
  s.refinements=(s.refinements||[]).filter(r=>r.level<level);
  s.breakthroughHistory=(s.breakthroughHistory||[]).filter(r=>r.level<level);
  delete s.breakthrough;
  c.pendingRefinements=(c.pendingRefinements||[]).filter(id=>id!==s.id);
  s.level=level;s.experience=0;
  rememberSkill(c,s);
  if(level===50||level===75)beginBreakthrough(c,s);
  return true;
}
function devSetNatural(c,name,value){
  const a=c.attributeSources[name];if(!a||!Number.isInteger(value)||value<0||value>3)return false;
  c.attributes[name]+=value-a.natural;a.natural=value;a.effort=0;
  if(value===3)a.maxedAt=c.elapsedWorldTime;else delete a.maxedAt;
  return true;
}
function devSetPermanent(c,name,value){
  const a=c.attributeSources[name];if(!a||!Number.isInteger(value)||value>10000||value<a.innate+a.natural+a.class)return false;
  const racial=value-a.innate-a.natural-a.class;c.attributes[name]+=racial-a.racial;a.racial=racial;return true;
}
function devSetDedication(s,value){if(!s||!skillBlocked(s)||!Number.isFinite(value)||value<0)return false;s.breakthrough.effort=value;s.breakthrough.announced=false;return true;}
function initializeDevGrowthTools(){
  const el=id=>document.getElementById(id);
  for(const [id,entries] of [['dev-skill',Object.entries(SKILLS).map(([id,s])=>[id,s.name])],['dev-attribute',Object.values(ATTRIBUTE_GROUPS).flat().map(n=>[n,n])]]){
    for(const [value,label] of entries){const option=document.createElement('option');option.value=value;option.textContent=label;el(id).append(option);}
  }
  const skill=()=>character.skills.find(s=>s?.id===el('dev-skill').value);
  const num=id=>el(id).value.trim()===''?NaN:Number(el(id).value);
  const bind=(id,operation)=>el(id).addEventListener('click',()=>{
    if(!character?.devView||!settleSimulation())return;
    if(activeAction?.id==='sleeping'){el('dev-growth-status').textContent='Wake up before editing progression.';return;}
    initializeGrowth(character);
    if(!operation()){el('dev-growth-status').textContent='Not applied: check input, skill ownership, slots or barrier status.';return;}
    // Stop active training to make the test state reproducible.
    stopAction('Developer progression edit.',character);resetSimulationClock();
    addSystemLog(character,'Developer: '+el(id).textContent+'.');
    lastGrowthView='';renderGrowthUI();updateActiveAction();updateBiologyUI();renderSystemLog();saveCharacter(true);
    el('dev-growth-status').textContent='Applied and saved. Training stopped.';
  });
  bind('dev-acquire',()=>!skill()&&acquireSkill(character,el('dev-skill').value));
  bind('dev-set-level',()=>!!skill()&&devSetSkillLevel(character,skill(),num('dev-level')));
  bind('dev-next-xp',()=>{const s=skill();if(!s||skillBlocked(s)||s.level>=100)return false;s.experience=skillXPRequired(s.level)-0.01;return true;});
  bind('dev-set-effort',()=>devSetDedication(skill(),num('dev-effort')));
  bind('dev-set-natural',()=>devSetNatural(character,el('dev-attribute').value,num('dev-natural')));
  bind('dev-set-total',()=>devSetPermanent(character,el('dev-attribute').value,num('dev-total')));
}
if(typeof document!=='undefined')initializeDevGrowthTools();
