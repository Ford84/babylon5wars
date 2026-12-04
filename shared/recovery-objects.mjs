// Recovery objects are non-combat contacts, not fighter flights or shuttles.
// Kitchen Sink 10.1.5.4 and Appendix A (p.286): derelicts drift before ordered movement.
// The scenario supplies escape pods; do not assume every destroyed fighter creates one.
import {advanceHex,movementHeading} from './movement-rules.mjs';
import {MAP_PRESETS,boardContains} from './battle-setup.mjs';
import {fighterFlightData} from './fighter-catalog.mjs';
const int=n=>Number.isSafeInteger(n);
export function initialiseRecoveryObjects(s,objects=[]){
 if(!Array.isArray(objects)||objects.length>200)throw new RangeError('Invalid scenario recovery objects');
 const ids=new Set([...s.ships,...(s.shuttles??[]),...(s.fighterFlights??[])].map(x=>x.id)),owners=new Set(s.ships.map(x=>x.owner_id));
 s.recoveryObjects=objects.map(x=>{
  if(!x||typeof x.id!=='string'||!x.id||ids.has(x.id)||!['escape-pod','derelict-fighter'].includes(x.kind)||!owners.has(x.owner_id)||!int(x.q)||!int(x.r)||!boardContains(MAP_PRESETS[s.mapPreset],x)||!int(x.speed)||Math.abs(x.speed)>100||!int(x.facing)||x.facing<0||x.facing>5||x.motionFacing!==undefined&&(!int(x.motionFacing)||x.motionFacing<0||x.motionFacing>5))throw new RangeError('Invalid recovery object');
  ids.add(x.id);
  const out={id:x.id,label:typeof x.label==='string'?x.label.slice(0,120):x.kind==='escape-pod'?'Escape Pod':'Derelict Fighter',kind:x.kind,owner_id:x.owner_id,q:x.q,r:x.r,speed:x.speed,facing:x.facing,motionFacing:x.motionFacing??x.facing,status:'adrift'};
  if(x.kind==='derelict-fighter'){
   const p=fighterFlightData(x.flightType);
   if(!int(x.damage)||x.damage<0||x.damage>=p.structureBoxes)throw new RangeError('Invalid derelict fighter damage');
   Object.assign(out,{flightType:x.flightType,damage:x.damage,pilot:'killed'});
  }
  return out;
 });
}
export function detachDerelictFighter(s,f,slot){
 const x=f.fighters.find(x=>x.slot===slot);
 if(!x||x.destroyed||x.pilot!=='killed'||x.damage>=fighterFlightData(f.flightType).structureBoxes)return null;
 s.recoveryObjects??=[];
 const id=f.id+':derelict:'+slot+':'+s.turn;
 if(s.recoveryObjects.some(c=>c.id===id))return null;
 const d={id,kind:'derelict-fighter',label:f.label+' · Derelict Fighter '+slot,owner_id:f.owner_id,originalCarrierId:f.carrierId,flightType:f.flightType,damage:x.damage,pilot:'killed',fighter:structuredClone(x),q:f.q,r:f.r,facing:f.facing,motionFacing:f.motionFacing??f.facing,speed:f.speed,status:'adrift',createdTurn:s.turn};
 f.fighters=f.fighters.filter(y=>y!==x);
 if(!f.fighters.length)f.status='disbanded';
 s.recoveryObjects.push(d);return d;
}
export function driftRecoveryObjects(s,current=null){
 for(const d of s.recoveryObjects??[]){
  if(d.status!=='adrift'||d.lastDriftTurn===s.turn)continue;
  // Normal-space inertial drift only; specialist hyperspace contact effects are deferred.
  if(s.mapEnvironment==='hyperspace')continue;
  d.lastDriftTurn=s.turn;
  const heading=movementHeading(d);
  for(let i=0;i<Math.abs(d.speed);i++){
   Object.assign(d,advanceHex(d,heading));
   if(!boardContains(MAP_PRESETS[s.mapPreset],d)){d.status='lost';break;}
  }
  s.journal.push({turn:s.turn,phase:s.phase,type:'recovery_object_drifted',craftId:d.id,q:d.q,r:d.r,status:d.status});
 }
}
export function loseRecoveredObjects(s,ship){
 for(const d of s.recoveryObjects??[])if(d.recoveredBy===ship.id&&d.status==='recovered')d.status='lost';
 // Uncrewed recovered fighters cannot participate in a carrier escape roll.
 for(const f of s.fighterFlights??[])if(f.carrierId===ship.id&&f.status==='aboard'){
  for(const x of f.fighters)if(x.derelictRecovered&&!x.destroyed){x.destroyed=true;x.damage=fighterFlightData(f.flightType).structureBoxes;}
  if(f.fighters.every(x=>x.destroyed))f.status='destroyed';
 }
}
