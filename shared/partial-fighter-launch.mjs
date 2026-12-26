import {hullProfile as launchHullProfile} from './hull-registry.mjs';
import {inheritJumpApproach} from './jump-point-placement.mjs';
import {fighterPetalsOpen} from './vorlon-fighter-petals.mjs';
// Kitchen Sink 10.1.2: a launch may contain fewer than six fighters.
// Missing slots do not count as active fighters; no airframe is duplicated or marked destroyed.
import {fighterFlightStatus,fighterFlightData} from './centauri-combat-data.mjs';
import {fighterRepairOccupants} from './fighter-repair.mjs';
import {movementHeading} from './movement-rules.mjs';
const fail=m=>{throw new RangeError(m);};
const unique=a=>Array.isArray(a)&&new Set(a).size===a.length;
const key=(f,x)=>f.id+':'+x.slot;
const root=f=>f.partialFlightRoot??f.id;
const active=f=>new Set(fighterFlightStatus(f).activeSlots);
const heading=x=>Math.abs(x.speed)===0?null:movementHeading(x);
export function planFighterLaunches(o,{launchFighters=[],launchFighterSlots=[],loss=[]}={}){
 if(!unique(launchFighters)||!unique(launchFighterSlots)||!unique(loss))fail('Invalid fighter launch selection');
 const byId=new Map((o.fighterAboard??[]).map(f=>[f.id,f]));
 const eligible=new Map((o.fighterAboard??[]).flatMap(f=>(f.activeSlots??[]).map(slot=>[f.id+':'+slot,{flightId:f.id,slot}])));
 // Whole-flight command is retained for old clients, including old loss selections.
 const selected=[];
 for(const id of launchFighters){const f=byId.get(id);if(!f)fail('Fighter flight is not eligible for launch');if(o.bays&&o.fighterSlots.filter(x=>x.flightId===id).length!==f.activeSlots.length)fail('A flight containing repairing fighters cannot launch as a whole');for(const slot of f.activeSlots){const k=id+':'+slot;if(!loss.includes(k))selected.push(k);}}
 for(const id of launchFighterSlots){const x=eligible.get(id);if(!x||loss.includes(id)||launchFighters.includes(x.flightId))fail('Fighter is not eligible for individual launch');selected.push(id);}
 if(!unique(selected))fail('Duplicate fighter launch');
 return {slots:selected,groups:[...new Set(selected.map(id=>eligible.get(id).flightId))].map(flightId=>({flightId,slots:selected.filter(id=>eligible.get(id).flightId===flightId).map(id=>eligible.get(id).slot)}))};
}
export function launchFighterGroup(s,ship,group,log){
 const f=s.fighterFlights.find(x=>x.id===group.flightId),ready=active(f),slots=new Set(group.slots);
 if(f.status!=='aboard'||!slots.size||[...slots].some(n=>!ready.has(n)))fail('Fighter launch changed');
 const moving=f.fighters.filter(x=>slots.has(x.slot));
 const stays=f.fighters.filter(x=>!slots.has(x.slot));
 const partial=stays.some(x=>ready.has(x.slot)||fighterRepairOccupants(f).includes(x));
 let launched=f;
 if(partial){let i=1,id;do{id=ship.id+'-flight-launch-'+s.turn+'-'+i++;}while(s.fighterFlights.some(x=>x.id===id));f.partialFlightRoot=root(f);launched={...structuredClone(f),id,fighters:moving};f.fighters=stays;s.fighterFlights.push(launched);}
 Object.assign(launched,{...(ship.private_state.trial.campaignReadiness?.ambushAdvantage===true?{campaignAmbushAdvantage:true}:{}),normalExternalRailLaunch:!!launchHullProfile(ship.private_state.trial.libraryId)?.hangar?.bays?.find(b=>b.systemId===f.hangarBayId)?.fighterInstallation?.startsWith('external-'),status:'deployed',q:ship.q,r:ship.r,facing:ship.facing,motionFacing:ship.private_state.trial.movement?.state.motionFacing??ship.facing,speed:ship.speed,launchedTurn:s.turn,movement:null});
 // Retain launch bay as recovery provenance; only aboard flights occupy bay capacity.
 inheritJumpApproach(s,launched,ship);
 log(s,'fighter_flight_launched',{shipId:ship.id,flightId:launched.id,from:group.flightId,count:fighterFlightStatus(launched).activeCount,slots:group.slots,partial,q:launched.q,r:launched.r,facing:launched.facing,speed:launched.speed});
 return launched;
}
function compatible(a,b){
 return !fighterFlightData(a.flightType).specialRules?.individualCombat&&a!==b&&!a.tractorHeld&&!b.tractorHeld&&a.status==='deployed'&&b.status==='deployed'&&a.owner_id===b.owner_id&&a.carrierId===b.carrierId&&a.flightType===b.flightType&&fighterPetalsOpen(a,fighterFlightData(a.flightType))===fighterPetalsOpen(b,fighterFlightData(b.flightType))&&root(a)===root(b)&&a.q===b.q&&a.r===b.r&&fighterFlightStatus(a).activeCount>0&&fighterFlightStatus(b).activeCount>0&&a.fighters.length+b.fighters.length<=6&&!a.fighters.some(x=>b.fighters.some(y=>x.slot===y.slot));
}
function rendezvous(a,b){return compatible(a,b)&&Math.abs(a.speed)===Math.abs(b.speed)&&heading(a)===heading(b);}
export function fighterRendezvousOptions(s,ship){
 const fs=(s.fighterFlights??[]).filter(f=>f.status==='deployed'&&f.carrierId===ship.id&&f.owner_id===ship.owner_id);
 return fs.flatMap((a,i)=>fs.slice(i+1).filter(b=>rendezvous(a,b)).map(b=>({id:JSON.stringify([a.id,b.id]),flightIds:[a.id,b.id],label:a.label+' + '+b.label+' · '+(fighterFlightStatus(a).activeCount+fighterFlightStatus(b).activeCount)+' Fighters'})));
}
export function validateFighterRendezvous(o,ids){
 if(!unique(ids))fail('Invalid fighter rendezvous');
 const orders=ids.map(id=>(o.rejoinFlights??[]).find(x=>x.id===id));
 if(orders.some(x=>!x)||!unique(orders.flatMap(x=>x.flightIds)))fail('Invalid or conflicting fighter rendezvous');
 return orders;
}
function unite(s,a,b,log){
 const history={...a.weaponHistory};for(const [id,turn] of Object.entries(b.weaponHistory??{}))history[id]=Math.max(history[id]??0,turn);
 const ac=a.flightCriticals??{},bc=b.flightCriticals??{};
 a.fighters=[...a.fighters,...b.fighters].sort((x,y)=>x.slot-y.slot);
 a.weaponHistory=history;a.lastWeaponTurn=Math.max(a.lastWeaponTurn??0,b.lastWeaponTurn??0);
 a.flightCriticals={thrustLoss:Math.max(ac.thrustLoss??0,bc.thrustLoss??0),offensiveLoss:Math.max(ac.offensiveLoss??0,bc.offensiveLoss??0),rechargeLoss:Math.max(ac.rechargeLoss??0,bc.rechargeLoss??0),specialLost:!!(ac.specialLost||bc.specialLost)};
 a.launchedTurn=Math.max(a.launchedTurn??0,b.launchedTurn??0);a.jinking=Math.max(a.jinking??0,b.jinking??0);
 b.fighters=[];b.status='disbanded';
 log(s,'fighter_fragments_rejoined',{flightId:a.id,from:b.id,count:fighterFlightStatus(a).activeCount});
 return a;
}
export function applyFighterRendezvous(s,orders,log){
 for(const o of orders){const [a,b]=o.flightIds.map(id=>s.fighterFlights.find(f=>f.id===id));if(!a||!b||!rendezvous(a,b))fail('Fighter rendezvous geometry changed');unite(s,a,b,log);}
}
export function collectLaunchedFighters(s,ship,launched,log){
 // Explicit player opt-in. Section 10.1.2 also permits collecting newly launched
 // missing elements when the original fragment is at the carrier's hex and facing.
 const target=s.fighterFlights.find(f=>f.owner_id===ship.owner_id&&f.facing===ship.facing&&compatible(f,launched));
 if(target)return unite(s,target,launched,log);
 return launched;
}

 // Rejoin after both elements have moved, before the current element locks its
 // movement. The already moved unit cannot act again; the moving unit retains
 // its movement expenditure and initiative rather than gaining a fresh move.
export function movementRendezvousOptions(s,mover){
 if(s.phase!=='movement'||mover?.kind!=='fighter-flight'||mover.movement?.remaining!==0)return [];
 return (s.fighterFlights??[]).filter(b=>s.unitLocks?.[b.id]&&b.movement?.remaining===0&&rendezvous(mover,b)).map(b=>({id:b.id,label:b.label,count:fighterFlightStatus(b).activeCount}));
}
export function rejoinDuringMovement(s,mover,targetId,log){
 const option=movementRendezvousOptions(s,mover).find(o=>o.id===targetId);
 if(!option)fail('Both matching fighter fragments must finish moving in the same hex at matching speed and heading');
 const target=s.fighterFlights.find(f=>f.id===targetId);
 return unite(s,mover,target,log);
}
