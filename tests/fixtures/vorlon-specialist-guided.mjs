import assert from 'node:assert/strict';
import {createBattle,battleView,requiredActors} from '../../shared/automated-battle.mjs';
import {hullProfile} from '../../shared/hull-registry.mjs';
import {fighterPurchase} from '../../shared/fleet-setup.mjs';
import {fighterShipPreview} from '../../shared/fighter-ship-combat.mjs';
import {fighterTargeting} from '../../shared/fighter-targeting.mjs';
import {defaultCommand,step} from './vorlon-heavy-fighter-guided.mjs';
export {step};
export const A='vorlon-assault-fighter-v2-2e-sf2',C='vorlon-light-carrier-v2-2e-sf',S='vorlon-scout-v2-2e-sf';
export function fixture(){
 const players=[{user_id:'p1'},{user_id:'p2'}];
 const rows=[['carrier0','p1','vorlon-heavy-carrier-v2-2e-sf',5,10,1],['scout','p1',S,4,9,1],['carrier1','p2',C,8,10,4]].map(([id,owner_id,libraryId,q,r,facing])=>{
  const h=hullProfile(libraryId),purchase=libraryId===C||id==='carrier0'?fighterPurchase(h,{[A]:1},{},{stagedAssault:true}):{flights:[]};
  // Existing internal prebuilt-complement seam, not a public purchase.
  return {id,owner_id,label:h.name+' '+id,q,r,facing,speed:0,private_state:{trial:{libraryId,shipDataRevision:h.dataRevision,firstOneEra:'primordial',fighterComplement:purchase.flights}}};
 });
 return createBattle(rows,players,'standard',{operations:true,combatFlow:'guided'});
}
export function planned(s,actor){
 let a=defaultCommand(s,actor);
 const f=s.fighterFlights.find(x=>x.owner_id===actor&&x.status==='deployed'),enemy=s.fighterFlights.find(x=>x.owner_id!==actor&&x.status==='deployed'),target=s.ships.find(x=>x.id==='carrier1');
 const v=battleView(s,actor);
 if(a.type==='power')a={...a,shutdown:false};
 if(a.type==='hangar'){
  const o=v.hangars[a.shipId];
  if(s.turn===1&&o?.fighterAboard.length)a={...a,launchFighters:[o.fighterAboard[0].id]};
  if(s.turn===3&&a.shipId==='carrier0'&&o?.fighterSupport.recover.length)a={...a,recoverFighters:[o.fighterSupport.recover[0].id]};
 }
 if(a.type==='self-repair'&&actor==='p1'){
  const opt=v.selfRepairOptions.find(x=>x.shipId===a.shipId);
  if(opt&&Object.hasOwn(opt,'petalsOpen'))a={...a,petalsOpen:s.turn===1};
 }
 if(a.type==='ew'&&actor==='p1'&&a.shipId==='scout'&&f)a={...a,offensive:{[f.id]:1,[target.id]:4},defensive:0,elint:{defensive:{},disruption:{},blanket:0}};
 if(a.type==='fighter-orders'&&f&&s.turn>=2){
  const modes=actor==='p1'?(s.turn===2?['primary','gun-1-shot-2','gun-2-shot-1','gun-2-shot-2']:['all-guns']):s.turn===2?['primary']:[];
  a={...a,orders:modes.flatMap(weaponId=>{
   const t=actor==='p1'?target:enemy;
   if(!t)return [];
   const p=t.kind==='fighter-flight'?fighterTargeting(f,t,{weaponId,turn:s.turn}):fighterShipPreview(f,t,{weaponId,turn:s.turn});
   return p.allowed?[{attackerId:f.id,targetId:t.id,weaponId}]:[];
  })};
 }
 return a;
}
export function startReceipt(){return {launches:0,recovery:0,petals:0,individualResults:0,loanedResults:0,orders:[],events:{},incomingDamage:0};}
export function observe(receipt,s,actor,a,next){
 if(actor==='p1'&&a.type==='fighter-orders')receipt.orders.push([s.turn,a.orders.map(o=>o.weaponId)]);
 if(a.type==='self-repair'&&a.petalsOpen===true)receipt.petals++;
 if(a.type==='fighter-attack-ok'&&s.fighterResultQueue?.[0]?.result?.individual){receipt.individualResults++;if(s.fighterResultQueue[0].presentation?.lines?.some(x=>/ELINT Offensive/i.test(x)))receipt.loanedResults++;}
 for(const e of next.journal??[]){receipt.events[e.type]=(receipt.events[e.type]??0)+1;if(e.type==='fighter_flight_launched')receipt.launches++;if(e.type==='fighter_exchange_resolved')receipt.incomingDamage+=e.damage?.filter(d=>d.targetId==='carrier0-flight-1').length??0;}
 if(a.recoverFighters?.length){const landed=next.fighterFlights.find(x=>x.owner_id==='p1'&&x.status==='aboard');assert.ok(landed);assert.equal(landed.fighters.length,1);receipt.recovery++;}
}
export function verify(s,r){
 assert.ok(s.turn>=4,JSON.stringify({turn:s.turn,phase:s.phase,r}));
 assert.equal(r.launches,2);assert.equal(r.recovery,1);assert.ok(r.petals>=2);assert.deepEqual(r.orders,[[2,['primary','gun-1-shot-2','gun-2-shot-1','gun-2-shot-2']],[3,['all-guns']]]);
 assert.ok(r.individualResults>=5);assert.ok(r.loanedResults>0,'Expected visible full-rate ELINT loan');assert.ok(r.incomingDamage>0,'Expected incoming damage on individual');
}
