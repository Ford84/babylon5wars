import {tirrithStationHex,tirrithGateHex} from './tirrith-layout.mjs';
import {hexDistance} from './phases.mjs';
import {TFS_FIGHTER_IDS,fighterFlightData} from './fighter-catalog.mjs';
import {newFighterFlight} from './centauri-combat-data.mjs';
import {npcAttackAllowed} from './battle-ai-scenario.mjs';

export const TIRRITH_PATROL_SPEED=4;
export const TIRRITH_CONTACT_RADIUS=12;
export const TIRRITH_CARRIER_ID='raider-strike-carrier';
const [delta,doubleV,gorith,starSnake]=TFS_FIGHTER_IDS;
const flights=(id,n)=>Array.from({length:n},()=>id);
export const TIRRITH_PATROL_ROSTER=Object.freeze([
 Object.freeze({id:'carrier',label:'Carrier Patrol',carrier:TIRRITH_CARRIER_ID,
  // The RPG specifies 24 aboard without identifying their type. Scenario default.
  carried:Object.freeze({[delta]:4}),escorts:Object.freeze([...flights(gorith,1),...flights(starSnake,1)])}),
 Object.freeze({id:'fighter',label:'Fighter Patrol',carrier:null,
  carried:Object.freeze({}),escorts:Object.freeze([...flights(gorith,1),...flights(doubleV,1),...flights(starSnake,1)])})
]);

function roundHex(q,r){
 let x=Math.round(q),z=Math.round(r),y=Math.round(-q-r);
 const dx=Math.abs(x-q),dz=Math.abs(z-r),dy=Math.abs(y+q+r);
 if(dx>dy&&dx>dz)x=-y-z;
 else if(dz>dy)z=-x-y;
 return {q:x,r:z};
}
// The same axial line is used for placement and every subsequent movement.
export function tirrithPatrolRoute(){
 const a=tirrithStationHex(),b=tirrithGateHex(),n=hexDistance(a,b);
 return Array.from({length:n+1},(_,i)=>roundHex(a.q+(b.q-a.q)*i/n,a.r+(b.r-a.r)*i/n));
}
const pick=(n,random)=>Math.min(n-1,Math.max(0,Math.floor(random()*n)));
function facing(a,b){
 const dq=b.q-a.q,dr=b.r-a.r;
 const dirs=[[1,-1],[1,0],[0,1],[-1,1],[-1,0],[0,-1]];
 return dirs.findIndex(([q,r])=>q===dq&&r===dr);
}
function position(route,index,direction){
 const next=Math.max(0,Math.min(route.length-1,index+direction));
 const f=facing(route[index],route[next]);
 return {...route[index],facing:f<0?0:f};
}
export function generateTirrithPatrols(ownerId,random=Math.random){
 if(typeof ownerId!=='string'||!ownerId)throw new RangeError('Tirrith patrols require the Freedom Station owner');
 const route=tirrithPatrolRoute(),both=pick(2,random)===1;
 const active=both?new Set([0,1]):new Set([pick(2,random)]);
 return {ownerId,speed:TIRRITH_PATROL_SPEED,contactRadius:TIRRITH_CONTACT_RADIUS,patrols:TIRRITH_PATROL_ROSTER.map((r,i)=>{
  const moving=active.has(i),index=moving?4+pick(route.length-8,random):1+pick(3,random);
  const direction=moving?(pick(2,random)?1:-1):0;
  return {id:'tirrith-patrol-'+r.id,rosterId:r.id,mode:moving?'patrol':'standby',index,direction,
   status:'en-route',...position(route,index,direction||1)};
 })};
}
export function advanceTirrithPatrols(state){
 const route=tirrithPatrolRoute();
 for(const p of state.patrols){
  if(p.status!=='en-route'||p.mode!=='patrol')continue;
  for(let step=0;step<state.speed;step++){
   const next=p.index+p.direction;
   // Keep the station and gate hexes clear and reverse at the end of the lane.
   if(next<1||next>=route.length-1)p.direction*=-1;
   p.index+=p.direction;
  }
  Object.assign(p,position(route,p.index,p.direction));
 }
 return state;
}
export function tirrithPatrolMarkers(state){
 if(!state)return [];
 return state.patrols.filter(p=>p.status==='en-route').map(p=>{
  const r=TIRRITH_PATROL_ROSTER.find(x=>x.id===p.rosterId);
  return {id:p.id,label:r.label+' · '+(p.awaitingCarrier?'Carrier unavailable':p.mode==='standby'?'Standby':'Patrol'),kind:'patrol-marker',
   q:p.q,r:p.r,facing:p.facing,visualOnly:true};
 });
}
// Only actual attacks trigger a handover. Attack positions are evaluated from
// authoritative current units, never client-supplied coordinates.
export function tirrithPatrolContacts(state,battle){
 if(!state)return [];
 const units=new Map([...(battle.ships??[]),...(battle.fighterFlights??[]),...(battle.shuttles??[])].map(u=>[u.id,u]));
 const attacks=[...(battle.attacks??[]),...(battle.declarations??[]).flatMap(d=>(d.fire?.shots??[]).filter(x=>x.role==='offensive'))];
 const sites=attacks.flatMap(a=>{
  const from=units.get(a.shipId??a.attackerId),to=units.get(a.targetId);
  if(!from||!to||from.owner_id===to.owner_id||!npcAttackAllowed(battle,from.owner_id,to.owner_id)||![from.owner_id,to.owner_id].includes(state.ownerId))return [];
  return [from,to];
 });
 return state.patrols.filter(p=>p.status==='en-route'&&sites.some(u=>hexDistance(p,u)<=state.contactRadius));
}
export function createTirrithEscortFlights(p,ownerId,speed=TIRRITH_PATROL_SPEED){
 const roster=TIRRITH_PATROL_ROSTER.find(r=>r.id===p.rosterId);
 if(!roster)throw new RangeError('Unknown Tirrith patrol');
 return roster.escorts.map((id,i)=>{
  const flight=newFighterFlight(id),ammo=fighterFlightData(id).ammunitionWeapon;
  if(ammo)for(const fighter of flight.fighters)fighter.ammunition={[ammo.id]:ammo.capacity};
  return {...flight,id:p.id+'-escort-'+(i+1),
  kind:'fighter-flight',owner_id:ownerId,carrierId:null,label:fighterFlightData(id).name+' · '+p.rosterId+' '+(i+1),
  status:'deployed',scenarioDeployed:true,q:p.q,r:p.r,facing:p.facing,motionFacing:p.facing,speed:p.mode==='patrol'?speed:0,launchedTurn:0,weaponHistory:{},lastWeaponTurn:0,movement:null};
 });
}

// Call once at the end of a completed turn, before attack records are cleared.
// The carrier patrol must remain intact until its actual hull is registered.
export function finishTirrithPatrolTurn(battle){
 const state=battle.tirrithPatrols;
 if(!state)return;
 for(const p of tirrithPatrolContacts(state,battle)){
  const roster=TIRRITH_PATROL_ROSTER.find(r=>r.id===p.rosterId);
  if(roster.carrier){
   if(!p.awaitingCarrier){p.awaitingCarrier=true;battle.journal.push({turn:battle.turn,phase:battle.phase,type:'tirrith_patrol_carrier_pending',patrolId:p.id});}
   continue;
  }
  const flights=createTirrithEscortFlights(p,state.ownerId,state.speed);
  battle.fighterFlights??=[];
  if(flights.some(f=>battle.fighterFlights.some(x=>x.id===f.id)))throw new RangeError('Duplicate Tirrith patrol flight');
  battle.fighterFlights.push(...flights);
  p.status='transferred';
  battle.journal.push({turn:battle.turn,phase:battle.phase,type:'tirrith_patrol_transferred',patrolId:p.id,ownerId:state.ownerId});
 }
 advanceTirrithPatrols(state);
}
