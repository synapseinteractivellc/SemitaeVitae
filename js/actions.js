'use strict';
const STAMINA_RECOVERY={strenuous:.1,light:.5,idle:1,resting:2.5,sleeping:4};
const ACTIONS={
 swordPractice:{name:'Practice Swordsmanship',description:'Practice fundamental strikes with a wooden training sword.',location:'Training Yard',duration:60,staminaCost:1.7,exertion:'strenuous'},
 unarmedPractice:{name:'Practice Unarmed Strikes',description:'Develop familiarity with unarmed fighting.',location:'Training Yard',duration:60,staminaCost:1.5,exertion:'strenuous'},
 running:{name:'Run Laps',description:'Build physical endurance around the training yard.',location:'Training Yard',duration:120,staminaCost:4,exertion:'strenuous'},
 gatherBranches:{name:'Gather Fallen Branches',description:'Search the forest floor for usable wood.',location:'Woodlands',duration:30,staminaCost:.5,exertion:'light'},
 meditation:{name:'Meditate',description:'Quiet your thoughts and focus your mind.',location:'Your Home',duration:120,staminaCost:0,exertion:'light'},
 resting:{name:'Rest',description:'Allow your body to recover from exertion.',location:'Your Home',duration:60,staminaCost:0,exertion:'resting'}
};
const GAME_UPDATE_INTERVAL=100,MAX_STAMINA=100,RESOURCE_EPSILON=.000001;
let activeAction=null, suspendedAction=null, actionStatus='';
function getLocationActions(location){return Object.entries(ACTIONS).filter(([,a])=>a.location===location);}
function actionProfile(c,id){const a=ACTIONS[id],b=contextualBenefits(c,id);return {...a,duration:a.duration/(1+b.speed),staminaCost:a.staminaCost/(1+b.efficiency),recoveryRate:STAMINA_RECOVERY[a.exertion]*(1+b.recovery),training:b.training};}
function canPerformAction(c,a){const id=Object.keys(ACTIONS).find(k=>ACTIONS[k]===a);return c.resources.Stamina+RESOURCE_EPSILON >= (id?actionProfile(c,id).staminaCost:a.staminaCost);}
function makeSession(c,id){return {id,elapsed:0,completedCycles:0,profile:actionProfile(c,id)};}
function startAction(c,id){if(hasPendingDiscovery(c)||growthBlocked(c)||!ACTIONS[id])return false;if(activeAction?.id===id&&!suspendedAction)return true;if(!canPerformAction(c,ACTIONS[id]))return false;stopAction('Switched activity.',c);activeAction=makeSession(c,id);actionStatus='';addSystemLog(c,`Started: ${ACTIONS[id].name}.`);return true;}
function stopAction(reason='',c=null){if(c&&activeAction){const s=suspendedAction||activeAction;addSystemLog(c,`${ACTIONS[s.id].name} ended. ${s.completedCycles} cycles completed. ${reason}`.trim());}activeAction=null;suspendedAction=null;actionStatus=reason;}
function beginRecovery(c){if(c.autoRecovery===false||!ACTIONS.resting||activeAction.id==='resting')return false;suspendedAction=activeAction;activeAction=makeSession(c,'resting');actionStatus=`Recovering before resuming ${ACTIONS[suspendedAction.id].name}.`;addSystemLog(c,actionStatus);return true;}
function resumeAction(c){activeAction=suspendedAction;suspendedAction=null;activeAction.profile=actionProfile(c,activeAction.id);actionStatus='';addSystemLog(c,`Stamina restored. Resumed: ${ACTIONS[activeAction.id].name}.`);}
function regenerateStamina(c,seconds,exertion){c.resources.Stamina=Math.min(MAX_STAMINA,c.resources.Stamina+STAMINA_RECOVERY[exertion]*seconds/60);}
function getActionStatistics(c,id){c.actionStatistics??={};return c.actionStatistics[id]??={completedCycles:0,totalWorldSeconds:0};}
function recordActionCompletion(c,id){getActionStatistics(c,id).completedCycles++;if(!c.history.some(e=>e.type==='firstSteps'))c.history.push({type:'firstSteps',age:c.age,worldTime:c.elapsedWorldTime,actionId:id});}
function advanceSimulation(c,seconds){if(!c||seconds<=0||hasPendingDiscovery(c)||growthBlocked(c))return 0;const start=c.elapsedWorldTime;let remaining=seconds;while(remaining>RESOURCE_EPSILON){if(!activeAction){regenerateStamina(c,remaining,'idle');c.elapsedWorldTime+=remaining;break;}const s=activeAction,a=s.profile;const dt=Math.min(remaining,a.duration-s.elapsed);c.resources.Stamina=Math.max(0,Math.min(MAX_STAMINA,c.resources.Stamina+(a.recoveryRate/60-a.staminaCost/a.duration)*dt));s.elapsed+=dt;c.elapsedWorldTime+=dt;remaining-=dt;getActionStatistics(c,s.id).totalWorldSeconds+=dt;if(s.elapsed+RESOURCE_EPSILON<a.duration)continue;s.completedCycles++;s.elapsed=0;recordActionCompletion(c,s.id);processGrowth(c,s.id,ACTIONS[s.id].duration,a.training);processSkillDiscovery(c,s.id,ACTIONS[s.id].duration);if(suspendedAction&&c.resources.Stamina>=MAX_STAMINA-RESOURCE_EPSILON)resumeAction(c);else {s.profile=actionProfile(c,s.id);if(!canPerformAction(c,ACTIONS[s.id])&&!beginRecovery(c))stopAction('Insufficient stamina.',c);}if(hasPendingDiscovery(c)||growthBlocked(c))break;}return c.elapsedWorldTime-start;}
