// Compendium PDF pp87–88. State effects, separate from targeting and dice.
const validTurn=t=>Number.isSafeInteger(t)&&t>0;
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg);};
// Use the actual hit location and power-icon map, never a client-reported
// power amount. EM shield selection is resolved by the battle's shield UI.
export function applyBurstBeamHit({trial,hull,turn,systemId,systemPower,activeEmShieldId=null,reactorCapacity,jumpDelay,deactivationTurnOffset=1}){
 check(validTurn(turn)&&(deactivationTurnOffset===0||deactivationTurnOffset===1)&&trial?.condition?.damage&&hull?.scs?.systems&&systemPower&&Number.isSafeInteger(reactorCapacity)&&reactorCapacity>=0,'Invalid burst beam target');
 const n=structuredClone(trial),d=n.condition.damage;
 const id=activeEmShieldId??systemId,system=hull.scs.systems.find(x=>x.id===id);
 check(system&&d.tracks[id]&&d.tracks[id].marked<system.boxes,'Unverified burst beam location');
 const state=d.burstBeam??={permanentLoss:0,hitsTurn:0,poweredHits:{},criticalTurn:0,criticals:{}};
 if(system.kind==='structure'){
  const available=Math.max(0,reactorCapacity-(n.condition.effects.reactorLoss??0)-(d.shockPowerLoss??0)-state.permanentLoss);
  const loss=Math.min(available,1);state.permanentLoss+=loss;return {trial:n,effect:{kind:'permanent-power-loss',powerLoss:loss,systemId:id}};
 }
 if(system.kind==='jump-engine'){
  check(n.jump&&Number.isSafeInteger(jumpDelay)&&jumpDelay>0,'Missing jump recharge data');
  n.jump.readyTurn=turn+jumpDelay;return {trial:n,effect:{kind:'jump-recharge-reset',systemId:id,readyTurn:n.jump.readyTurn}};
 }
 if(Object.hasOwn(systemPower,id)){
  const power=systemPower[id];check(Number.isSafeInteger(power)&&power>=0,'Invalid printed system power');
  if(state.hitsTurn!==turn){state.hitsTurn=turn;state.poweredHits={};}
  if(Object.hasOwn(state.poweredHits,id))return {trial:n,effect:{kind:'duplicate',systemId:id}};
  const alreadyOff=n.powerAllocation?.turn===turn&&(n.powerAllocation?.reactorShutdown||n.powerAllocation?.deactivated?.includes(id));
  state.poweredHits[id]={forceTurn:turn+deactivationTurnOffset,brownout:alreadyOff?0:power};
  return {trial:n,effect:{kind:'force-deactivate',systemId:id,turn:turn+deactivationTurnOffset,brownout:state.poweredHits[id].brownout}};
 }
 if(state.criticalTurn!==turn){state.criticalTurn=turn;state.criticals={};}
 state.criticals[id]=(state.criticals[id]??0)+4;
 d.criticalCandidates??=[];if(!d.criticalCandidates.includes(id))d.criticalCandidates.push(id);
 return {trial:n,effect:{kind:'critical-modifier',systemId:id,modifier:state.criticals[id]}};
}
export function burstPowerConstraints(trial,turn,destroyedSystems=[]){
 const s=trial?.condition?.damage?.burstBeam;
 if(!s)return {permanentLoss:0,brownout:0,forced:[]};
 const entries=Object.entries(s.poweredHits??{}).filter(([id,x])=>x.forceTurn===turn&&!destroyedSystems.includes(id));
 return {permanentLoss:s.permanentLoss??0,brownout:entries.reduce((n,[,x])=>n+x.brownout,0),forced:entries.map(([id])=>id)};
}
export function burstCriticalModifier(trial,turn,systemId){
 const s=trial?.condition?.damage?.burstBeam;return s?.criticalTurn===turn?s.criticals?.[systemId]??0:0;
}
export function burstFighterChoices({activeSlots,alreadyForced=[],superHeavy=false}){
 if(superHeavy)return [];
 check(Array.isArray(activeSlots)&&Array.isArray(alreadyForced),'Invalid burst fighter slots');
 return activeSlots.filter(x=>!alreadyForced.includes(x));
}
