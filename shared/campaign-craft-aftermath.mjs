import {copy} from './campaign-state.mjs';
import {effectiveCondition} from './ship-condition.mjs';
import {hullProfile} from './hull-registry.mjs';
import {fighterFlightData,fighterAllowedInHangar,fighterHangarBoxCost} from './fighter-catalog.mjs';
import {configuredCarrierHull,hasIndependentBays,hangarBayStates,bayFits} from './hangar-bays.mjs';
import {carrierBayOccupants} from './carrier-bay-operations.mjs';
import {hangarOptions} from './carrier-operations.mjs';
const trial=x=>x.private_state.trial;
const sorted=xs=>[...xs].sort((a,b)=>a.id.localeCompare(b.id));
const captured=x=>x.status==='captured'||!!x.capturedBy;
const escaped=x=>x.withdrawn===true||x.escaped===true;
const eligible=(x,winner,owner)=>x.owner_id===owner&&(escaped(x)||owner===winner);
export function campaignCarrierRoom(b,ship,f){
 const t=trial(ship),h=configuredCarrierHull(hullProfile(t.libraryId),t.hangarConversions),d=fighterFlightData(f.flightType),cost=fighterHangarBoxCost(d);
 if(!fighterAllowedInHangar(h,d))return null;
 if(hasIndependentBays(h)){
  const e=effectiveCondition(t,b.turn),occupants=carrierBayOccupants(b,ship);
  const bay=hangarBayStates(h,t,{destroyedSystems:e.destroyedSystems}).find(x=>x.capacity>0&&bayFits(h,x,[...occupants.filter(y=>y.bayId===x.systemId),{id:'incoming',kind:'fighter',flightType:f.flightType,fighterClass:d.class}]));
  return bay?{bayId:bay.systemId}:null;
 }
 const o=hangarOptions(b,ship),used=o.fighterSlots.reduce((n,x)=>n+(x.boxes??1),0);
 return used+cost<=o.fighterSupport.capacity&&(o.occupiedBoxes??o.lossOptions.length)+cost<=o.capacity?{}:null;
}
// A recovered aircraft retains all finite ammunition and damage, but not
// old targeting/geometry or an unresolved dropout-recovery order.
export function recoveredCampaignFlight(f,x,ship,space,turn,id){
 const fighter=copy(x);delete fighter.recovery;
 if(fighter.droppedOut){fighter.repairing=true;fighter.repairLandedTurn=turn;fighter.repairTurns=0;}
 const recovered={...copy(f),id,carrierId:ship.id,owner_id:ship.owner_id,status:'aboard',fighters:[fighter]};
 for(const key of ['campaignIndependent','campaignReadiness','campaignAmbushAdvantage','hangarBayId','capturedBy','tractorHeld','podAttachment','movement','originalCarrierId','partialFlightRoot','terrainHazardEffects','hyperspaceCurrent','sameHexPrevious'])delete recovered[key];
 if(space.bayId)recovered.hangarBayId=space.bayId;
 return recovered;
}
// Kitchen Sink §6.9: dropped craft recovered by field holder or compatible
// surviving escape carrier. Never make additional fighters from purchase data.
export function settleCampaignCraft(b,survivors,winner,spaceFor=campaignCarrierRoom){
 const results=[],byId=new Map(survivors.map(x=>[x.id,x]));
 const flights=sorted(b.fighterFlights??[]),shuttles=sorted(b.shuttles??[]);
 b.fighterFlights=[];b.shuttles=[];
 for(const c of shuttles){
  const carrier=byId.get(c.carrierId),keep=c.status==='aboard'&&carrier?.owner_id===c.owner_id&&!captured(c)&&!c.podAttachment&&!c.tractorHeld;
  if(keep)b.shuttles.push(c);
  results.push({ownerId:c.owner_id,craftId:c.id,kind:'shuttle',disposition:keep?'aboard':captured(c)?'captured':c.status==='destroyed'?'destroyed':c.status==='escaped'?'escaped-awaiting-transport':'unrecovered'});
 }
 // Reserve existing aboard slots before assigning recovered fighters.
 for(const f of flights){
  const carrier=byId.get(f.carrierId);
  if(f.status==='aboard'&&carrier?.owner_id===f.owner_id&&!captured(f)&&!f.podAttachment&&!f.tractorHeld){
   const xs=f.fighters.filter(x=>!x.destroyed&&!x.lost&&(!x.droppedOut||x.repairing||x.derelictRecovered)&&x.damage<fighterFlightData(f.flightType).structureBoxes);
   if(xs.length)b.fighterFlights.push({...copy(f),fighters:xs.map(x=>{const y=copy(x);delete y.recovery;return y;})});
   for(const x of f.fighters)results.push({ownerId:f.owner_id,craftId:f.id,slot:x.slot,kind:'fighter',disposition:xs.includes(x)?'aboard':x.destroyed?'destroyed':'unrecovered'});
  }
 }
 for(const f of flights){
  const carrier=byId.get(f.carrierId);
  if(f.status==='disbanded'||f.status==='aboard'&&carrier?.owner_id===f.owner_id&&!captured(f)&&!f.podAttachment&&!f.tractorHeld)continue;
  const d=fighterFlightData(f.flightType);
  for(const x of f.fighters){
   let disposition='unrecovered',destination=null;
   if(x.destroyed||x.lost||x.damage>=d.structureBoxes||f.status==='destroyed')disposition='destroyed';
   else if(captured(f))disposition='captured';
   else if(!f.tractorHeld&&!f.podAttachment&&x.pilot!=='killed'){
    const candidates=sorted(survivors.filter(y=>eligible(y,winner,f.owner_id))).sort((a,b)=>Number(b.id===f.carrierId)-Number(a.id===f.carrierId));
    for(const ship of candidates){
     const space=spaceFor(b,ship,f);if(!space)continue;
     const recovered=recoveredCampaignFlight(f,x,ship,space,b.turn,f.id+'-aftermath-'+x.slot);
     b.fighterFlights.push(recovered);disposition='recovered';destination=ship.id;break;
    }
    if(!destination&&f.owner_id===winner&&candidates.length)disposition='recovered-awaiting-transport';
    else if(!destination&&candidates.some(escaped))disposition='pilot-rescued';
   }
   results.push({ownerId:f.owner_id,craftId:f.id,slot:x.slot,kind:'fighter',disposition,...(destination?{carrierId:destination}:{}),...(disposition==='recovered-awaiting-transport'?{flightType:f.flightType,fighter:copy(x),sourceTurn:b.turn,flight:{...copy(f),fighters:[]}}:{})});
  }
 }
 for(const party of b.boardingParties??[])results.push({ownerId:party.ownerId,craftId:party.id,kind:'boarding-party',disposition:party.status==='garrison'?'garrison':party.status==='killed'?'destroyed':party.status==='aboard'?'unresolved-boarding-party':party.status});
 return results;
}
