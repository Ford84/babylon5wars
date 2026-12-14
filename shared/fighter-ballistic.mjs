// Kitchen Sink 6.4, 8.11.2, 8.11.6.4. A fighter's missiles/torpedoes
// are independent launches, never a ship's grouped saturation salvo.
import {fighterFlightData,fighterFlightStatus} from './centauri-combat-data.mjs';
import {navigatorGuidanceAvailable,navigatorGuidesTarget,tailGunnerGuidanceAvailable} from './fighter-navigators.mjs';
import {fighterOperationalStats,survivingFighter,fighterNavigatorActive} from './fighter-support.mjs';
import {spendFighterAmmunition} from './fighter-ammunition.mjs';
import {fighterAmmoRemainingThisTurn} from './fighter-ammo-cadence.mjs';
import {ballisticDistance} from './ballistic-weapons.mjs';
import {fighterBallisticProfile} from './ballistic-profiles.mjs';
import {standardFighterArc} from './fighter-targeting.mjs';
import {bearingDegrees,lineOfSight} from './weapon-targeting.mjs';
import {jammerBlocksLink} from './advanced-defences.mjs';
import {podFireBlock} from './breaching-pod-rules.mjs';
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg);};
export const lightTorpedoSalvo=s=>fighterBallisticProfile(s.weaponId)!==null;
const inArc=(f,t)=>standardFighterArc(f,t,bearingDegrees(f,t,{sameHexPrevious:f.sameHexPrevious?.[t.id]}));
export function fighterBallisticOptions(f,units,turn,{terrain='clear-space',blockingHexes=[]}={}){
 if(f.shadowCloud?.exposure?.consecutive>=3||f.shadowCloud?.disabled?.includes('ammunition')||turn<(f.shadowCloud?.rearm?.ammunition??0))return [];
 return fighterBallisticOptionsForInstallation(f,units,turn,fighterFlightData(f.flightType),{terrain,blockingHexes});
}
export function fighterBallisticOptionsForInstallation(f,units,turn,data,{terrain='clear-space',blockingHexes=[]}={}){
 if(f.shadowCloud?.exposure?.consecutive>=3||f.shadowCloud?.disabled?.includes('ammunition')||turn<(f.shadowCloud?.rearm?.ammunition??0))return [];
 if(f.status!=='deployed'||f.terrainLanded||f.ballisticCommittedTurn===turn)return [];
 const p=data.ammunitionWeapon;if(!p)return [];
 const slots=fighterFlightStatus(f).activeSlots,stored=f.fighters.filter(x=>slots.includes(x.slot)).reduce((n,x)=>n+fighterAmmoRemainingThisTurn(x,p,turn),0);
 if(!stored)return [];
 const nebula=terrain==='nebula',range=nebula?Math.floor(p.range/2):p.range,targets=units.filter(t=>t.owner_id!==f.owner_id&&!t.withdrawn&&!t.public_state?.condition?.shipDestroyed&&!t.private_state?.trial?.condition?.damage?.shipDestroyed&&(!t.kind||t.status==='deployed')&&!podFireBlock(f,t,{collateralSupported:true})&&inArc(f,t)&&lineOfSight({shooter:f,target:t,units,blockingHexes}).clear).flatMap(t=>{const distance=ballisticDistance(f,t),limit=jammerBlocksLink(f,t,turn)?Math.floor(range/2):range;return distance<=limit?[{id:t.id,label:t.label??t.id,kind:t.kind??'ship',distance,limit}]:[];});
 return targets.length?[{mountId:p.id,name:p.name,stored,capacity:p.launchIntervalTurns>1?stored:slots.length*p.launchRate,targets,independent:true,navigatorAvailable:navigatorGuidanceAvailable(f,data),tailGunnerAvailable:tailGunnerGuidanceAvailable(f,data)}]:[];
}
export function commitFighterBallistics(f,units,turn,orders,{terrain='clear-space',blockingHexes=[]}={}){
 return commitFighterBallisticsForInstallation(f,units,turn,orders,fighterFlightData(f.flightType),{terrain,blockingHexes});
}
// Assign each active craft to no more than one target. Search is bounded by the
// six craft in a flight; a greedy allocation can reject a legal split when
// partially loaded fighters have unequal remaining ammunition.
export function planSingleTargetFighterLaunches(craft,orders){
 const remaining=orders.map(o=>o.count),allocation=new Map(),failed=new Set();
 function search(i){
  if(remaining.every(n=>n===0))return true;
  if(i===craft.length||remaining.reduce((a,b)=>a+b,0)>craft.slice(i).reduce((n,c)=>n+c.capacity,0))return false;
  const key=JSON.stringify([i,remaining]);if(failed.has(key))return false;
  const c=craft[i];
  for(let j=0;j<remaining.length;j++){
   const count=Math.min(c.capacity,remaining[j]);if(!count)continue;
   remaining[j]-=count;allocation.set(c.slot,orders[j].targetId);
   if(search(i+1))return true;
   remaining[j]+=count;allocation.delete(c.slot);
  }
  if(search(i+1))return true;
  failed.add(key);return false;
 }
 if(!search(0))throw new RangeError('Each fighter must launch its missiles at one target per turn');
 return allocation;
}
export function commitFighterBallisticsForInstallation(f,units,turn,orders,data,{terrain='clear-space',blockingHexes=[]}={}){
 const [option]=fighterBallisticOptionsForInstallation(f,units,turn,data,{terrain,blockingHexes}),p=data.ammunitionWeapon;
 check(option&&Array.isArray(orders)&&orders.length<=1&&(!orders.length||orders[0].mountId===p.id&&Array.isArray(orders[0].salvos)),'Invalid fighter ballistic order');
 const n=structuredClone(f),salvos=[],seen=new Set();
 const requested=orders[0]?.salvos??[];
 // Validate the entire request before assigning individual Thunderbolt hardpoints.
 let assignments=null;
 if(p.oneTargetPerFighter){
  const ids=new Set();for(const o of requested){check(option.targets.some(t=>t.id===o.targetId)&&!ids.has(o.targetId)&&Number.isSafeInteger(o.count)&&o.count>0,'Invalid fighter ballistic target or count');ids.add(o.targetId);}
  assignments=planSingleTargetFighterLaunches(n.fighters.filter(x=>survivingFighter(x,data)).map(x=>({slot:x.slot,capacity:fighterAmmoRemainingThisTurn(x,p,turn)})).filter(x=>x.capacity>0),requested);
 }
 const navTarget=orders[0]?.navigatorTargetId??null;
 check(navTarget===null||option.navigatorAvailable&&orders[0].salvos.some(o=>o.targetId===navTarget&&o.count>0),'Choose one launched target for navigator guidance');
 n.navigatorGuidanceTarget=navTarget;n.navigatorGuidanceTurn=turn;
 for(const o of orders[0]?.salvos??[]){
  check(option.targets.some(t=>t.id===o.targetId)&&!seen.has(o.targetId)&&Number.isInteger(o.count)&&o.count>0,'Invalid fighter ballistic target or count');
  seen.add(o.targetId);
  check(o.count<=option.stored-salvos.length,'Insufficient ammunition');
  for(let i=0;i<o.count;i++){
   const x=n.fighters.find(x=>survivingFighter(x,data)&&(!assignments||assignments.get(x.slot)===o.targetId)&&fighterAmmoRemainingThisTurn(x,p,turn)>0);
   check(x,'Insufficient fighter ammunition or launch rate');Object.assign(x,spendFighterAmmunition(x,p,1,turn));
   const target=units.find(t=>t.id===o.targetId),seq=salvos.length;
   salvos.push({id:JSON.stringify([f.id,turn,p.id==='basic-fighter-missile'||p.snapFire?p.id:'light-torpedo',seq]),turn,sourceId:f.id,ownerId:f.owner_id,mountId:p.id+'-'+seq,weaponId:p.id,name:p.name,targetId:target.id,targetKind:target.kind??'ship',mode:'normal',count:1,maximumTravelRange:terrain==='nebula'?Math.floor((p.maximumTravelRange??p.range)/2):(p.maximumTravelRange??p.range),origin:{q:f.q,r:f.r},launchFacing:f.facing,targetAtLaunch:{q:target.q,r:target.r},launchApproach:f.sameHexPrevious?.[target.id]??null,sourceSnapshot:{id:f.id,kind:f.kind,label:f.label,owner_id:f.owner_id,flightType:f.flightType,q:f.q,r:f.r,facing:f.facing,status:'lost',fighters:[]}});
  }
 }
 n.ballisticCommittedTurn=turn;return {flight:n,salvos};
}
export function lightTorpedoGuidance(source,target,turn,{blockingHexes=[]}={}){
 return source.kind==='fighter-flight'&&source.status==='deployed'&&!source.terrainLanded&&fighterFlightStatus(source).activeCount>0&&(!source.skinDancing)&&(fighterNavigatorActive(source)||navigatorGuidesTarget(source,fighterFlightData(source.flightType),target.id,turn)||(!source.ballisticOtherFire&&inArc(source,target)))&&lineOfSight({shooter:source,target,blockingHexes}).clear&&!jammerBlocksLink(source,target,turn)?fighterOperationalStats(source).offensiveBonus:0;
}
