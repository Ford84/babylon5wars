import {vorlonAutonomous} from './vorlon-power.mjs';
import {bayFits,configuredCarrierHull} from './hangar-bays.mjs';
import {fighterAllowedInHangar,fighterHangarBoxCost} from './fighter-catalog.mjs';
// Kitchen Sink 6.11 (optional). Dropped-out airframes are recovered, never regenerated.
import {fighterFlightData} from './fighter-catalog.mjs';
import {hullProfile} from './hull-registry.mjs';
import {hexDistance} from './phases.mjs';
export const repairDropoutPenalty=x=>Math.ceil((x.repairedBoxes??0)/3);
const isRepairing=x=>x.repairing===true&&!x.destroyed;
export function recoverableDropout(f,x){
 return x.droppedOut&&!x.destroyed&&x.pilot!=='killed'&&(!f.flightType||x.damage<fighterFlightData(f.flightType).structureBoxes);
}
export function fighterRepairOccupants(f){return f.fighters.filter(x=>isRepairing(x)||x.derelictRecovered===true&&!x.destroyed);}
export function repairFighterTurn(x,turn,{hangarAvailable=true,autonomous=false,externalRail=false}={}){
 if(!isRepairing(x)||!hangarAvailable||turn<=(x.repairLandedTurn??turn)||x.lastRepairTurn===turn)return x;
 const progress=(x.repairHalfSteps??0)+(autonomous||externalRail?1:2),n={...x,lastRepairTurn:turn};
 if(progress<2)return {...n,repairHalfSteps:progress};
 if(progress%2)n.repairHalfSteps=progress%2;else delete n.repairHalfSteps;
 n.repairTurns=(x.repairTurns??0)+1;const repair=n.damage>0?1:0;
 n.damage-=repair;n.repairedBoxes=(n.repairedBoxes??0)+repair;
 if(n.repairTurns>=4||n.damage===0){n.repairing=false;n.droppedOut=false;}
 return n;
}
export function processFighterRepairs(s,{hangarOptions,live,record}){
 if(!s.scenario?.fighterRepair||s.fighterRepairTurn===s.turn)return;
 s.fighterRepairTurn=s.turn;
 const options=ship=>hangarOptions(s,ship);
 const repairBay=(ship,f,o)=>{const h=configuredCarrierHull(hullProfile(ship.private_state?.trial?.libraryId),ship.private_state?.trial?.hangarConversions);return o.bays?.find(b=>b.available&&b.rate>0&&!b.lossRequired&&bayFits(h,b,[...b.occupants,{id:'incoming-repair',kind:'fighter',flightType:f.flightType,fighterClass:fighterFlightData(f.flightType).class}]));};
 const incomingBoxes=f=>f.flightType?fighterHangarBoxCost(fighterFlightData(f.flightType)):1;
 const candidate=(ship,f)=>live(ship,s.turn)&&ship.owner_id===f.owner_id&&(()=>{const h=ship.private_state?.trial?.libraryId?configuredCarrierHull(hullProfile(ship.private_state.trial.libraryId),ship.private_state.trial.hangarConversions):null,o=options(ship);if(h&&f.flightType&&!fighterAllowedInHangar(h,fighterFlightData(f.flightType)))return false;if(o.bays)return !!repairBay(ship,f,o);return o.available&&o.fighterSupport.capacity>0&&o.fighterSlots.reduce((n,x)=>n+(x.boxes??1),0)+incomingBoxes(f)<=o.fighterSupport.capacity&&(o.occupiedBoxes??o.lossOptions.reduce((n,x)=>n+(x.boxes??1),0))+incomingBoxes(f)<=o.capacity;})();
 const possible=(ship,f)=>{
  if(!live(ship,s.turn)||ship.owner_id!==f.owner_id)return false;
  const h=ship.private_state?.trial?.libraryId?configuredCarrierHull(hullProfile(ship.private_state.trial.libraryId),ship.private_state.trial.hangarConversions):null,o=options(ship);
  if(h&&f.flightType&&!fighterAllowedInHangar(h,fighterFlightData(f.flightType)))return false;
  if(o.bays)return o.bays.some(b=>b.capacity>0&&bayFits(h,b,[{id:'incoming-repair',kind:'fighter',flightType:f.flightType,fighterClass:fighterFlightData(f.flightType).class}]));
  return o.fighterSupport.capacity>=incomingBoxes(f)&&o.capacity>=incomingBoxes(f);
 };
 const carriers=f=>s.ships.filter(ship=>possible(ship,f)).sort((a,b)=>hexDistance(a,f)-hexDistance(b,f));
 for(const f of s.fighterFlights??[])if(f.status==='aboard'){
  const ship=s.ships.find(x=>x.id===f.carrierId);
  if(!ship)continue;
  const o=options(ship),available=live(ship,s.turn)&&(o.bays?!!o.bays.find(b=>b.systemId===f.hangarBayId)?.available:o.available);
  for(let i=0;i<f.fighters.length;i++){const x=f.fighters[i],n=repairFighterTurn(x,s.turn,{hangarAvailable:available,externalRail:!!o.bays?.find(b=>b.systemId===f.hangarBayId)?.fighterInstallation?.startsWith('external-'),autonomous:vorlonAutonomous(hullProfile(ship.private_state?.trial?.libraryId),ship.private_state?.trial??{})});if(n!==x){f.fighters[i]=n;record(s,'fighter_repair',{flightId:f.id,slot:n.slot,damage:n.damage,ready:!n.repairing});}}
 }
 for(const f of [...(s.fighterFlights??[])])if(['deployed','dropped-out'].includes(f.status)){
  for(const x of [...f.fighters])if(recoverableDropout(f,x)){
   const choices=carriers(f);
   if(!choices.length){if(x.recovery){x.recovery=null;x.lost=true;x.destroyed=true;record(s,'fighter_recovery_lost',{flightId:f.id,slot:x.slot});}continue;}
   let carrier=choices.find(ship=>ship.id===x.recovery?.carrierId);
   if(!carrier){carrier=choices.find(ship=>candidate(ship,f));if(!carrier)continue;x.recovery={carrierId:carrier.id,arrival:s.turn+Math.max(1,Math.ceil(hexDistance(carrier,f)/10))};record(s,'fighter_recovery_scheduled',{flightId:f.id,slot:x.slot,...x.recovery});continue;}
   if(x.recovery.arrival>s.turn||!candidate(carrier,f)){delete x.recovery.hangarReadyTurn;continue;}
   if(vorlonAutonomous(hullProfile(carrier.private_state?.trial?.libraryId),carrier.private_state?.trial??{})){if(x.recovery.hangarReadyTurn!==s.turn){x.recovery.hangarReadyTurn=s.turn+1;continue;}}

   const o=options(carrier),bay=repairBay(carrier,f,o);if(o.bays&&!bay)continue;
   let i=1,id;do{id=carrier.id+'-repair-'+s.turn+'-'+i++;}while(s.fighterFlights.some(y=>y.id===id));
   const fighter={...x,slot:1,repairing:true,repairLandedTurn:s.turn,repairTurns:0};delete fighter.recovery;
   f.fighters=f.fighters.filter(y=>y.slot!==x.slot);
   if(incomingBoxes(f)===2&&!f.fighters.length)f.status='disbanded';
   s.fighterFlights.push({...f,id,label:f.label+' · Recovered Fighter',carrierId:carrier.id,status:'aboard',q:carrier.q,r:carrier.r,speed:carrier.speed,facing:carrier.facing,motionFacing:carrier.facing,fighters:[fighter],...(incomingBoxes(f)===2?{vorlonPetalsOpen:false}:{}),recoveredTurn:s.turn,hangarInterruptedTurns:0,movement:null,...(bay?{hangarBayId:bay.systemId}:{})});
   if(bay){const t=carrier.private_state.trial;if(t.automaticRecovery?.turn!==s.turn)t.automaticRecovery={turn:s.turn,bays:{}};t.automaticRecovery.bays[bay.systemId]=(t.automaticRecovery.bays[bay.systemId]??0)+1;t.hangarActionTurn=s.turn;}
   record(s,'fighter_recovered_for_repair',{flightId:id,carrierId:carrier.id,damage:fighter.damage});
  }
 }
}
