// Kitchen Sink 12.6–12.6.3, printed pp265–266.
// Server-owned dimensional topology. No client-supplied hull capabilities,
// drive readiness, dice, movement snapshots, or visibility flags are trusted.
import {MAP_PRESETS,boardContains,boardHexAt} from './battle-setup.mjs';
import {isFirstOneTechnology,hasFirstOneCapability} from './first-one-technology.mjs';
import {firstOneSupplementaryOptions,driveAvoidsScatter,jumpPointOriginVisible,canScanDimension} from './first-one-supplementary.mjs';
const fail=m=>{throw new RangeError(m)};
const check=(ok,m)=>{if(!ok)fail(m)};
const id=x=>typeof x==='string'&&x.length>0&&x.length<=128;
const own=(o,k)=>Object.hasOwn(o,k);
const dirs=n=>Number.isInteger(n)&&n>=0&&n<6;
const clone=x=>structuredClone(x);
const int=n=>Number.isSafeInteger(n);
const alive=u=>u.active===true&&!u.disengaged;
const lookup=(s,u)=>{const x=s.units.find(v=>v.id===u);check(x,'Unknown dimensional unit');return x};
const board=(s,k)=>{const x=s.locations.find(v=>v.id===k);check(x,'Unknown dimensional location');return x};
const event=(s,type,data)=>s.journal.push({turn:s.turn,phase:s.phase,type,...data});
const knownDrives=new Set(['standard','advanced','traveller','phasing','extra-dimensional']);
const specialDimension=d=>!['normal-space','hyperspace'].includes(d);
const permitted=(s,p,d)=>!specialDimension(d)||hasFirstOneCapability(p,'dimensionalCombat')&&s.extraDimensions.includes(d);
const centre=map=>boardHexAt(map,Math.floor((map.columns-1)/2),Math.floor((map.rows-1)/2));
function geometry(input,map){
 check(boardContains(map,input)&&dirs(input.facing)&&dirs(input.motionFacing??input.facing)&&int(input.speed)&&typeof(input.rolled??false)==='boolean','Invalid dimensional geometry');
 return {q:input.q,r:input.r,facing:input.facing,motionFacing:input.motionFacing??input.facing,speed:input.speed,rolled:input.rolled??false};
}
function location(s,dimension,{sfa=false,reserveOwner=null}={}){
 check(s.locations.length<s.maximumLocations,'Scenario location limit reached');
 const x={id:'location-'+s.nextLocation++,dimension,sfa,reserveOwner,mapPreset:s.mapPreset};
 s.locations.push(x);return x;
}
const presence=(s,owner,loc)=>s.units.some(u=>alive(u)&&u.ownerId===owner&&u.locationId===loc);
const observed=(s,owner,loc)=>s.observations.some(v=>v.ownerId===owner&&v.locationId===loc);
const beacon=(s,loc)=>s.beacons.includes(loc);
const knows=(s,owner,loc)=>presence(s,owner,loc)||observed(s,owner,loc)||beacon(s,loc);
const profileOf=(u,resolve)=>{const p=resolve(u.hullId);check(p,'Unverified dimensional hull');return p};
function capableScan(p,source,destination,s){
 return canScanDimension({sourceProfile:p,options:s.options,sourceDimension:source,targetDimension:destination,friendlyPresent:true})&&permitted(s,p,destination)&&permitted(s,p,source);
}
export function createDimensionalScenario({owners,units,mapPreset='standard',primaryDimension='normal-space',simultaneous=true,options={},maximumLocations=16,extraDimensions=[],beaconOnPrimary=false},resolveProfile){
 check(typeof resolveProfile==='function','Authoritative hull resolver required');
 check(Array.isArray(owners)&&owners.length===2&&owners.every(id)&&new Set(owners).size===2,'Two distinct owners required');
 check(own(MAP_PRESETS,mapPreset)&&['normal-space','hyperspace'].includes(primaryDimension)&&typeof simultaneous==='boolean','Invalid primary map');
 check(int(maximumLocations)&&maximumLocations>=2&&maximumLocations<=64,'Invalid location limit');
 check(Array.isArray(extraDimensions)&&extraDimensions.every(d=>id(d)&&specialDimension(d))&&new Set(extraDimensions).size===extraDimensions.length,'Invalid additional dimensions');
 const rules=firstOneSupplementaryOptions(options);
 check(!simultaneous||rules.simultaneousDimensions,'Simultaneous dimensions require scenario agreement');
 check(!rules.hyperspaceReserves||simultaneous&&primaryDimension==='normal-space','Hyperspace reserves require simultaneous normal-space primary scenario');
 check(Array.isArray(units)&&units.length>=2&&units.length<=128&&new Set(units.map(u=>u.id)).size===units.length,'Invalid dimensional fleet');
 const s={version:1,turn:1,phase:'jump_formation',status:'active',owners:[...owners],mapPreset,simultaneous,options:{...rules},maximumLocations,extraDimensions:[...extraDimensions],locations:[],nextLocation:1,units:[],observations:[],beacons:[],pending:[],absence:Object.fromEntries(owners.map(o=>[o,0])),journal:[]};
 const primary=location(s,primaryDimension);s.primaryLocationId=primary.id;
 if(beaconOnPrimary)s.beacons.push(primary.id);
 const reserves=new Map();
 for(const row of units){
  check(id(row.id)&&id(row.hullId)&&owners.includes(row.ownerId)&&[undefined,false,true].includes(row.reserve),'Invalid fleet member');
  const p=profileOf(row,resolveProfile);let loc=primary;
  if(row.reserve){
   check(rules.hyperspaceReserves&&isFirstOneTechnology(p),'Unreviewed hyperspace reserve');
   if(!reserves.has(row.ownerId))reserves.set(row.ownerId,location(s,'hyperspace',{sfa:true,reserveOwner:row.ownerId}));
   loc=reserves.get(row.ownerId);
  }
  const g=geometry(row,MAP_PRESETS[mapPreset]);
  s.units.push({id:row.id,hullId:row.hullId,ownerId:row.ownerId,locationId:loc.id,active:true,...g});
 }
 check(owners.every(o=>presence(s,o,primary.id)),'Each fleet must begin with a ship on the primary map');
 if(simultaneous)check(owners.every(o=>s.units.some(u=>u.ownerId===o&&hasFirstOneCapability(profileOf(u,resolveProfile),'advancedSensors'))),'Both fleets require advanced sensors for simultaneous dimensional combat');
 return s;
}
// A board slice is server-only. It must not be returned directly to clients.
export function dimensionalBoardUnits(s,locationId){
 board(s,locationId);return s.units.filter(u=>alive(u)&&u.locationId===locationId).map(clone);
}
export function sameDimensionalBoard(s,a,b){
 const x=s.units.find(u=>u.id===a),y=s.units.find(u=>u.id===b);
 return !!(x&&y&&alive(x)&&alive(y)&&x.locationId===y.locationId);
}
export function assertDimensionalTargets(s,sourceId,targetIds){
 check(Array.isArray(targetIds)&&targetIds.every(t=>sameDimensionalBoard(s,sourceId,t)),'Cannot target or interact across dimensional maps');
}
// The command layer supplies an already-authorised operational drive, not a
// drive type chosen by the player. Validation of power, damage, readiness,
// cost, phasing hazards, attachments etc. remains the existing drive engine.
export function announceDimensionalTransition(state,ownerId,unitId,request,{resolveProfile,authoriseDrive}={}){
 const s=clone(state);check(s.status==='active'&&s.phase==='jump_formation','Transitions are announced during Jump Point Formation');
 const u=lookup(s,unitId),from=board(s,u.locationId),p=profileOf(u,resolveProfile);
 check(u.ownerId===ownerId&&alive(u)&&!s.pending.some(v=>v.unitId===unitId),'Unit not available for transition');
 check(isFirstOneTechnology(p),'Advanced race transition rules required');
 check(request&&['proximity','sfa'].includes(request.mode)&&id(request.dimension)&&request.dimension!==from.dimension&&['normal-space','hyperspace',...s.extraDimensions].includes(request.dimension),'Invalid destination');
 check(permitted(s,p,request.dimension),'Hull cannot reach this dimension');
 check(typeof authoriseDrive==='function','Authoritative drive admission required');
 const drive=authoriseDrive(clone(u),clone(request),s.turn);
 check(drive?.ready===true&&knownDrives.has(drive.type),'Drive unavailable');
 if(specialDimension(request.dimension))check(drive.type==='extra-dimensional'&&s.options.dimensionalDisengagement,'Extra-dimensional transition unavailable');
 let destinationId=null,target=null;
 if(request.mode==='proximity'){
  check(s.simultaneous&&id(request.locationId),'Proximity requires a separate agreed map');
  const dest=s.locations.find(x=>x.id===request.locationId&&knows(s,ownerId,x.id));
  check(dest&&dest.dimension===request.dimension,'Destination is not a known local location');
  check(s.units.some(v=>alive(v)&&v.locationId===dest.id),'Proximity requires a vessel in destination');
  if(specialDimension(dest.dimension))check(hasFirstOneCapability(p,'dimensionalCombat'),'Cannot follow into this dimension');
  target=geometry({...request,speed:u.speed,rolled:u.rolled},MAP_PRESETS[dest.mapPreset]);destinationId=dest.id;
 }else{
  check(request.locationId===undefined&&request.q===undefined&&request.r===undefined&&request.facing===undefined,'SFA only announces destination dimension');
 }
 const observerOwners=s.owners.filter(o=>o!==ownerId&&presence(s,o,from.id));
 s.pending.push({unitId,ownerId,sourceId:from.id,dimension:request.dimension,mode:request.mode,destinationId,target,driveType:drive.type,observerOwners});
 event(s,'dimension_transition_announced',{unitId,ownerId,dimension:request.dimension,mode:request.mode});
 return s;
}
// Server-only phase bridge. Movement/combat engines own actual updates.
export function beginDimensionalMovement(state){
 const s=clone(state);check(s.status==='active'&&s.phase==='jump_formation','Invalid dimensional phase');s.phase='movement';s.boardCompletion=s.locations.filter(l=>s.units.some(u=>alive(u)&&u.locationId===l.id)).map(l=>({locationId:l.id,complete:false}));return s;
}
export function recordDimensionalUnitSnapshot(state,unitId,snapshot){
 const s=clone(state);check(s.status==='active'&&s.phase==='movement','Snapshots must come from current movement/combat phase');
 const u=lookup(s,unitId);check(alive(u)&&typeof snapshot.active==='boolean','Invalid unit snapshot');
 check(s.boardCompletion.some(b=>b.locationId===u.locationId&&!b.complete),'Board already completed or absent');
 Object.assign(u,geometry(snapshot,MAP_PRESETS[board(s,u.locationId).mapPreset]),{active:snapshot.active});return s;
}
// Internal controller hand-off; not a player command. All local movement,
// fire, damage and criticals must be completed before global closure.
export function completeDimensionalBoard(state,locationId,certify){
 const s=clone(state);check(s.status==='active'&&s.phase==='movement','Invalid dimensional phase');
 const entry=s.boardCompletion.find(x=>x.locationId===locationId);
 check(entry&&!entry.complete&&typeof certify==='function'&&certify({locationId,turn:s.turn,units:dimensionalBoardUnits(s,locationId)})===true,'Board combat not complete');
 entry.complete=true;return s;
}
export function beginDimensionalClosure(state){
 const s=clone(state);check(s.status==='active'&&s.phase==='movement','Invalid dimensional phase');check(s.boardCompletion.every(x=>x.complete),'All local boards must complete combat before global closure');s.phase='vortex_closure';return s;
}
// A standard/advanced jump MUST call the existing approved scatter resolver.
// Do not silently substitute an invented scatter table. Closure is atomic.
export function resolveDimensionalClosure(state,{scatter,confirmDrive,resolveProfile}={}){
 const s=clone(state);check(s.status==='active'&&s.phase==='vortex_closure','Arrival requires Jump Point Closure');
 check(typeof confirmDrive==='function','Authoritative drive confirmation required');
 const sfa=new Map(),departureSnapshot=clone(s.units);
 const decisions=s.pending.map(order=>{const u=lookup(s,order.unitId);return {order,confirmed:alive(u)&&confirmDrive(clone(u),clone(order),s.turn)===true};});
 for(const {order,confirmed} of decisions){
  const u=lookup(s,order.unitId);if(!confirmed){event(s,'dimension_transition_cancelled',{unitId:u.id,ownerId:u.ownerId});continue;}
  const from=board(s,order.sourceId);check(u.locationId===from.id,'Transition source changed');
  if(!s.simultaneous){u.disengaged=true;u.escapedTo=order.dimension;event(s,'dimension_refuge',{unitId:u.id,ownerId:u.ownerId,dimension:order.dimension});continue;}
  let dest,g,arrivalScatter=null;
  if(order.mode==='sfa'){
   const key=JSON.stringify([u.ownerId,order.dimension]);
   // Same-side SFA transitions in a closure share a new local map; initial
   // reserves are the default friendly gathering point for that dimension.
   dest=sfa.get(key)??s.locations.find(x=>x.dimension===order.dimension&&x.sfa&&x.reserveOwner===u.ownerId&&presence(s,u.ownerId,x.id));
   const first=!dest;
   if(!dest)dest=location(s,order.dimension,{sfa:true,reserveOwner:u.ownerId});
   sfa.set(key,dest);
   g={...centre(MAP_PRESETS[dest.mapPreset]),facing:u.facing,motionFacing:u.motionFacing,speed:u.speed,rolled:u.rolled};
   // SFA formation is deliberately centred; multi-ship relative geometry is
   // left to the agreed subsequent placement/normal movement rules.
   if(first)event(s,'dimension_location_created',{ownerId:u.ownerId,locationId:dest.id,dimension:dest.dimension});
  }else{
   dest=board(s,order.destinationId);
   g={...order.target,speed:u.speed,rolled:u.rolled,motionFacing:(order.target.facing+u.motionFacing-u.facing+6)%6};
   if(!driveAvoidsScatter(order.driveType,s.options)){
    check(typeof scatter==='function','Approved vortex scatter resolver required');
    const result=scatter({unit:clone(u),order:clone(order),arrival:clone(g),mapPreset:dest.mapPreset,turn:s.turn});
    g=geometry({...g,...result},MAP_PRESETS[dest.mapPreset]);
    if(result?.initiativePenalty!==undefined){check(int(result.initiativePenalty)&&result.initiativePenalty>=0,'Invalid vortex initiative penalty');arrivalScatter={turn:s.turn+1,penalty:result.initiativePenalty,details:result.scatter??null};}
   }
  }
  Object.assign(u,g,{locationId:dest.id});if(arrivalScatter)u.arrivalScatter=arrivalScatter;else delete u.arrivalScatter;
  // Witnesses at departure establish locality; arrival alone does not reveal
  // the hidden far end. Observation entries are never public journal fields.
  for(const ownerId of order.observerOwners){
   const eligible=departureSnapshot.some(v=>alive(v)&&v.ownerId===ownerId&&v.locationId===from.id); // witness establishes locality, sensor capability is checked at read time
   if(eligible&&!observed(s,ownerId,dest.id))s.observations.push({ownerId,locationId:dest.id});
  }
  event(s,'dimension_arrived',{unitId:u.id,ownerId:u.ownerId,sourceId:from.id,destinationId:dest.id,dimension:dest.dimension,...(arrivalScatter?{scatter:arrivalScatter}:{} )});
 }
 s.pending=[];delete s.boardCompletion;s.phase='adjust';return s;
}
export function finishDimensionalTurn(state){
 const s=clone(state);check(s.status==='active'&&s.phase==='adjust','Finish the complete dimensional turn first');
 // Evaluate primary absence once globally, not independently per board.
 for(const ownerId of s.owners)s.absence[ownerId]=presence(s,ownerId,s.primaryLocationId)?0:s.absence[ownerId]+1;
 const defeated=s.owners.filter(o=>!s.units.some(u=>alive(u)&&u.ownerId===o)||s.absence[o]>1);
 if(defeated.length){s.status='finished';s.winner=s.owners.find(o=>!defeated.includes(o))??null;event(s,'dimension_battle_finished',{winner:s.winner});}
 else{s.turn++;s.phase='jump_formation';}
 return s;
}
// Read model: no hidden location identifiers, hull IDs, labels, damage,
// speed, orders or opposing journal entries from unobserved maps.
export function dimensionalView(s,ownerId,resolveProfile,{sensorOperational=()=>true}={}){
 check(s.owners.includes(ownerId),'Unknown dimensional observer');
 const visible=s.locations.flatMap(loc=>{
  const local=presence(s,ownerId,loc.id);
  const scan=!local&&knows(s,ownerId,loc.id)&&s.units.some(u=>alive(u)&&u.ownerId===ownerId&&sensorOperational(u)&&capableScan(profileOf(u,resolveProfile),board(s,u.locationId).dimension,loc.dimension,s));
  if(!local&&!scan&&loc.id!==s.primaryLocationId)return [];
  return [{id:loc.id,dimension:loc.dimension,mapPreset:loc.mapPreset,local,scan,contacts:local||scan?s.units.filter(u=>alive(u)&&u.locationId===loc.id).map(u=>({id:u.ownerId===ownerId?u.id:undefined,ownerId:u.ownerId===ownerId?ownerId:undefined,class:profileOf(u,resolveProfile).class,q:u.q,r:u.r,facing:u.facing,...(u.ownerId===ownerId?{speed:u.speed,motionFacing:u.motionFacing,rolled:u.rolled}:{})})):[]}];
 });
 return {turn:s.turn,phase:s.phase,status:s.status,winner:s.winner??null,primaryLocationId:s.primaryLocationId,locations:visible,ownTransitions:s.pending.filter(p=>p.ownerId===ownerId).map(p=>({unitId:p.unitId,dimension:p.dimension,mode:p.mode,destinationId:p.destinationId})),absence:s.absence[ownerId]};
}
export function dimensionalJumpOrigin({observerProfile,creatorProfile,driveType,friendlyBothSides=false,options}){
 // Traveller/phasing/extra-dimensional drives do not expose a jump-point origin.
 if(!['standard','advanced'].includes(driveType))return false;
 if(friendlyBothSides)return true;
 if(options?.concealJumpPointOrigins&&isFirstOneTechnology(creatorProfile)&&driveType==='advanced')return false;
 return jumpPointOriginVisible({observerProfile,creatorProfile,driveType,options});
}
