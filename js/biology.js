'use strict';
// All durations are world seconds unless explicitly converted to real time.
const BIO_TIERS={Red:1,Orange:.75,Yellow:.5,Green:.25,Blue:0,Indigo:0,Violet:0,White:0,Divinity:0};
const RESTED_HOURS={Red:12,Orange:12,Yellow:12,Green:12,Blue:24,Indigo:48,Violet:72,White:120,Divinity:168};
const FATIGUE_RATES={intense:3.5,strenuous:2.25,moderate:1.5,light:1,sedentary:.75,idle:.5,resting:-.5,meditation:-.15,sleeping:-4.5};
const SLEEP_SPEED=96;
function initializeBiology(c){c.fatigue??=0;c.sleepHistory??=[];c.wellRested??=null;c.recoveryActivity??='resting';c.recoveryThreshold??=100;c.autoSleep??=false;c.sleepThreshold??=90;c.sleepMode??='full';c.devView??=false;}
function biologicalFactor(c){const e=Math.max(10,c.attributes.Endurance+(c.equipmentBonuses?.Endurance||0));return (BIO_TIERS[c.raceTier]??1)/(1+.005*(e-10));}
function fatigueEffect(c){const f=c.fatigue||0;return f<=16?1:f<=18?1-(f-16)*.05:f<=24?.9-(f-18)*.4/6:Math.max(.1,.5-(f-24)*.4/12);}
function fatigueStatus(c){const f=c.fatigue||0;return f>=36?'Exhausted':f>=24?'Fatigued':f>=18?'Tired':f>16?'Weary':'Normal';}
function fullSleep(c){return 28800*Math.max(.25,BIO_TIERS[c.raceTier]??1);}
function sleepCap(c){return Math.max(fullSleep(c),36000*biologicalFactor(c));}
function sleepAllowance(c){const now=c.elapsedWorldTime,cut=now-86400;c.sleepHistory=c.sleepHistory.filter(x=>x.end>cut);return Math.max(0,sleepCap(c)-c.sleepHistory.reduce((sum,x)=>sum+Math.max(0,x.end-Math.max(x.start,cut)),0));}
function restedBonus(c){const b=c.wellRested;if(!b)return 0;const fraction=(c.elapsedWorldTime-b.start)/b.duration;return b.strength*Math.max(0,Math.min(1,(1-fraction)/.75));}
function updateFatigue(c,tag,dt){const rate=FATIGUE_RATES[tag]??1;const factor=biologicalFactor(c);const adjusted=rate>=0?rate*factor:tag==='sleeping'?rate/Math.max(.0001,factor||.25):rate;c.fatigue=Math.max(0,Math.min(36,c.fatigue+adjusted*dt/3600));}
function sleepReason(c){if(hasPendingDiscovery(c)||growthBlocked(c))return 'Resolve the System notification first.';if(activeAction?.id==='sleeping')return 'Already sleeping.';if(sleepAllowance(c)<1)return 'No sleep allowance remaining.';if((BIO_TIERS[c.raceTier]??1)>0&&c.fatigue<=1e-8&&c.resources.Stamina>=MAX_STAMINA-RESOURCE_EPSILON)return 'Already fully recovered.';return '';}
let beforeSleep=null;
function beginSleep(c,seconds){if(sleepReason(c)||!Number.isFinite(seconds)||seconds<=0)return false;const duration=Math.min(seconds,sleepAllowance(c));beforeSleep={active:activeAction,suspended:suspendedAction};activeAction={id:'sleeping',elapsed:0,completedCycles:0,profile:{name:'Sleeping',location:'Recovery',duration,staminaCost:0,recoveryRate:4}};suspendedAction=null;actionStatus='Sleeping · no Time Bank cost';addSystemLog(c,'Began sleeping.');return true;}
function finishSleep(c){const s=activeAction;if(s?.id!=='sleeping')return;const ratio=Math.min(1,s.elapsed/fullSleep(c));if(c.fatigue<=1e-8&&ratio>=.5){const strength=.2*ratio,duration=(RESTED_HOURS[c.raceTier]??12)*3600*ratio;if(strength>=restedBonus(c)){c.wellRested={start:c.elapsedWorldTime,strength,duration};addSystemLog(c,'Well Rested acquired.');}}activeAction=beforeSleep?.active||null;suspendedAction=beforeSleep?.suspended||null;beforeSleep=null;actionStatus='Awake.';if(activeAction&&activeAction.elapsed===0)activeAction.profile=actionProfile(c,activeAction.id);}
function advanceSleep(c,seconds){const s=activeAction;if(s?.id!=='sleeping')return 0;const dt=Math.min(seconds,s.profile.duration-s.elapsed,sleepAllowance(c));if(dt>0){const start=c.elapsedWorldTime;c.elapsedWorldTime+=dt;s.elapsed+=dt;updateFatigue(c,'sleeping',dt);c.resources.Stamina=Math.min(MAX_STAMINA,c.resources.Stamina+4*dt/60);const last=c.sleepHistory.at(-1);if(last&&Math.abs(last.end-start)<1e-6)last.end=c.elapsedWorldTime;else c.sleepHistory.push({start,end:c.elapsedWorldTime});}if(s.elapsed>=s.profile.duration-1e-6||dt<=0||sleepAllowance(c)<=1e-6)finishSleep(c);return dt;}
// Full sleep must be available before automatic sleep starts. Manual naps remain allowed.
function autoSleepWaiting(c){return c.autoSleep && c.sleepMode==='full' && fatigueEffect(c)*100<=c.sleepThreshold+1e-8 && sleepAllowance(c)<fullSleep(c);}
function maybeAutoSleep(c){if(autoSleepWaiting(c))return false;if(!c.autoSleep||fatigueEffect(c)*100>c.sleepThreshold+1e-8||sleepReason(c))return false;const duration=c.sleepMode==='fatigue'?c.fatigue/4.5*Math.max(.0001,biologicalFactor(c)||.25)*3600:fullSleep(c);return beginSleep(c,duration);}
