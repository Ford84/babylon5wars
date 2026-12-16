import {crewQuality,crewJumpDelay} from './crew-rules.mjs';
// Rules Compendium, Jump Delay Times; Kitchen Sink 10.3.5.
// No voluntary shutdown in the current scenarios unless >50% damaged.
export function jumpDeactivationStatus(hull,trial){
 const engine=hull.scs.systems.find(s=>s.kind==='jump-engine');
 if(!engine)return {allowed:false,reason:'No Jump Engine'};
 const damage=trial.condition?.damage?.tracks?.[engine.id]?.marked??0;
 if(damage>=engine.boxes)return {allowed:false,reason:'Jump Engine Destroyed'};
 if(trial.jump?.maintaining)return {allowed:false,reason:'Maintaining A Jump Point'};
 if(hull.voluntaryJumpShutdown===true)return {allowed:true,reason:null};
 return damage>engine.boxes/2?{allowed:true,reason:null}:{allowed:false,reason:'Only Permitted When More Than 50% Damaged'};
}
export const jumpRechargeAfterShutdown=(hull,turn)=>turn+10*crewJumpDelay(hull.jumpDelay,crewQuality(hull));

// Identical server/UI conventional maintenance shutdown set. Free movement,
// sensors and the jump drive remain operational; all other powered equipment
// and weapon mounts must be inactive regardless of available surplus.
export function jumpMaintenanceDeactivations(hull,systemPower,destroyed=[]){
 const protectedKinds=new Set(['sensor','sensors','jump-engine','engine','reactor','command','c&c','thruster']);
 return [...new Set([...hull.weaponMounts.map(x=>x.id),...hull.scs.systems.filter(x=>!protectedKinds.has(x.kind)&&(systemPower[x.id]??0)>0).map(x=>x.id)])].filter(id=>Object.hasOwn(systemPower,id)&&!destroyed.includes(id));
}
