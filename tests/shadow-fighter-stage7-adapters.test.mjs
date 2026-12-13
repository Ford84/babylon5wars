import test from 'node:test';
import assert from 'node:assert/strict';
import {fighterFlightData,fighterAllowedInHangar,fighterOptionsForCarrier} from '../shared/fighter-catalog.mjs';
import {newFighterFlight,resolveFighterVolleys} from '../shared/centauri-combat-data.mjs';
import {fighterWeaponReadiness,recordFighterWeaponFire,fighterOrderKeys} from '../shared/fighter-weapons.mjs';
import {fighterDefensiveReserve} from '../shared/fighter-defensive-fire.mjs';
import {finishShadowFighterDiffusers} from '../shared/shadow-fighter-bombs.mjs';
import {fighterBombCarrierIssues,fighterBombPurchaseCount} from '../shared/shadow-fighter-bomb-carrier.mjs';
const id='shadow-medium-fighter-v2-2e-sf',fresh=()=>({...newFighterFlight(id,2),id:'f',kind:'fighter-flight',status:'deployed',launchedTurn:1,weaponHistory:{},lastWeaponTurn:0});
test('source profile enabled for reviewed carriers only, separate three-slot cadence and reserve identities',()=>{
 const data=fighterFlightData(id),f=fresh();
 assert.equal(data.selectable,true);
 assert.equal(fighterAllowedInHangar({faction:'Shadows',hangar:{fighters:6}},data),false);
 assert.equal(fighterOptionsForCarrier({faction:'Shadows',hangar:{fighters:6}}).some(x=>x.id===id),false);
 assert.equal(fighterWeaponReadiness(data,f,1).filter(w=>w.ready).length,0);
 assert.equal(fighterWeaponReadiness(data,f,2).filter(w=>w.ready).length,2);
 assert.equal(fighterWeaponReadiness(data,f,3).filter(w=>w.ready).length,3);
 assert.equal(new Set(['primary','secondary','tertiary'].flatMap(w=>fighterOrderKeys(f,data,w))).size,3);
 assert.equal(new Set(['primary','secondary','tertiary'].flatMap(w=>fighterDefensiveReserve(f,3,w).groups.map(x=>x.id))).size,6);
 assert.equal(fighterDefensiveReserve(f,3,'tertiary').total,-2);
 assert.equal(fighterWeaponReadiness(data,recordFighterWeaponFire(data,f,2,'primary'),2).filter(w=>w.ready).length,1);
});
test('individual tendril absorption occurs after armour and before structure',()=>{
 let f=fresh();const hit=resolveFighterVolleys(f,{slot:1,direction:'forward',volleys:[9],turn:2});
 assert.equal(hit.results[0].diffuserAbsorbed,3);
 assert.equal(hit.flight.fighters[0].damage,2);
 assert.deepEqual(hit.flight.fighters[0].shadowDiffuser.tendrils,[3,0]);
 assert.deepEqual(hit.flight.fighters[1].shadowDiffuser.tendrils,[0,0]);
 const next=resolveFighterVolleys(hit.flight,{slot:1,direction:'forward',volleys:[7],turn:2});
 assert.deepEqual(next.flight.fighters[0].shadowDiffuser.tendrils,[3,3]);
 assert.equal(next.flight.fighters[0].damage,2);
 const discharged=finishShadowFighterDiffusers(next.flight,2,{1:1,2:null});
 assert.deepEqual(discharged.fighters[0].shadowDiffuser.tendrils,[3,2]);
 assert.deepEqual(finishShadowFighterDiffusers(discharged,2),discharged);
});
test('defender may accept post-armour damage instead of storing it',()=>{
 const hit=resolveFighterVolleys(fresh(),{slot:1,direction:'forward',volleys:[9],turn:2,shadowTendrilChoices:[null]});
 assert.equal(hit.flight.fighters[0].damage,5);assert.deepEqual(hit.flight.fighters[0].shadowDiffuser.tendrils,[0,0]);
});
test('source-locked carrier and points, rejects missing arc and excess complement',()=>{
 const h={source:{sha256:'86ae9bec7c12802ec61aeeb85f0ace54634d14ed764f0664db3c966b46649343'},hangar:{fighters:6,shuttles:0},shadow:{fighterBomb:true,primaryOnly:true,diffusers:[{}]},scs:{systems:[{id:'s',kind:'structure',section:'primary',verified:true,boxes:12},{id:'h',kind:'hangar',verified:true,arc:{verified:true,start:300,end:60,coverageDegrees:120}}]}};
 assert.deepEqual(fighterBombCarrierIssues(h),[]);assert.deepEqual(fighterBombPurchaseCount(h,5),{count:5,points:750});assert.throws(()=>fighterBombPurchaseCount(h,7));
 h.scs.systems[1].arc.verified=false;assert.throws(()=>fighterBombPurchaseCount(h,1));
});

test('manual Shadow fighter tendril prompt leaves the flight untouched and replays exact defender choice',()=>{
 const f=fresh(),args={slot:1,direction:'forward',volleys:[9],turn:2,requireShadowTendrilChoice:true};
 const pending=resolveFighterVolleys(f,args);
 assert.deepEqual(pending.choices,['damage','tendril:0','tendril:1']);assert.equal(pending.netDamage,5);
 assert.deepEqual(f.fighters[0].shadowDiffuser.tendrils,[0,0]);assert.equal(f.fighters[0].damage,0);
 const done=resolveFighterVolleys(f,{...args,shadowTendrilChoices:[1]});
 assert.deepEqual(done.flight.fighters[0].shadowDiffuser.tendrils,[0,3]);assert.equal(done.flight.fighters[0].damage,2);
 assert.throws(()=>resolveFighterVolleys(f,{...args,shadowTendrilChoices:[2]}),/available fighter tendril/);
});

import {replayPulseAllocation} from '../shared/pulse-allocation.mjs';
import {replayFlashAttack} from '../shared/flash-damage.mjs';
test('pulse target then tendril journals replay each hit independently',()=>{
 const f={...fresh(),owner_id:'p2',label:'Shadow fighters'},units=[f],states={f};
 const stack={defenderId:'p2',eligibleIds:['f'],candidates:[{targetId:'f',direction:'forward'}]};
 const damage={pulse:true,pulseCount:2,pulseVolleys:[9,9]},key=JSON.stringify(['f',1]);
 const run=(assignments,shadowTendrils)=>replayPulseAllocation({stack,units,states,damage,assignments,shadowTendrils,playerId:'p2',turn:2});
 const a=run([key],{});assert.equal(a.pending.kind,'fighterTendril');assert.equal(a.pending.actorId,'p2');assert.equal(a.states.f.fighters[0].damage,0);
 const b=run([key],{0:'tendril:1'});assert.equal(b.pending.index,2);assert.deepEqual(b.states.f.fighters[0].shadowDiffuser.tendrils,[0,3]);
 const c=run([key,key],{0:'tendril:1'});assert.equal(c.pending.kind,'fighterTendril');assert.deepEqual(c.pending.choices.map(x=>x.key),['damage','tendril:0']);
 const d=run([key,key],{0:'tendril:1',1:'damage'});assert.equal(d.complete,true);assert.equal(d.states.f.fighters[0].damage,7);assert.equal(states.f.fighters[0].damage,0);
 assert.throws(()=>run([key],{0:'tendril:'}),/Invalid Shadow fighter/);
});
test('Flash replay offers and persists defender tendril decisions after armour',()=>{
 const f={...fresh(),owner_id:'p2',label:'Shadow fighters',q:4,r:6,facing:3},source={id:'a',owner_id:'p1',q:4,r:3,facing:0,public_state:{libraryId:'centauri-vorchan-v3-2e-sf'}};
 const attack={id:'test-flash',shipId:'a',targetId:'f',mountId:'plasma_forward',hit:true};
 const args={units:[source,f],states:{f},attack,weapon:{id:'ship-missile-F'},turn:2,missileFlash:{damage:12,origin:{q:4,r:3,facing:0}},incoming:'forward'};
 let journal=[],r=replayFlashAttack({...args,journal});
 for(let n=0;n<6&&!r.complete&&r.pending.type!=='fighter-tendril';n++){const p=r.pending;journal.push({type:p.type,targetId:p.targetId,value:p.choices[0]});r=replayFlashAttack({...args,journal});}
 assert.equal(r.pending.type,'fighter-tendril');assert.equal(r.pending.actorId,'p2');
 const prefix=[...journal,{type:r.pending.type,targetId:r.pending.targetId,value:'tendril:1'}];
 const result=replayFlashAttack({...args,journal:prefix});
 assert.ok(result.trace.some(t=>t.diffuserAbsorbed===3));assert.deepEqual(result.states.f.fighters[0].shadowDiffuser.tendrils,[0,3]);assert.equal(f.fighters[0].damage,0);
});

import {advanceFighterExchange,fighterExchangePrompt} from '../shared/fighter-combat.mjs';
import {aiShadowRendezvous} from '../shared/battle-ai-shadow.mjs';
test('fighter exchange requires defender-owned per-volley tendril choices and resumes after persistence',()=>{
 const f={...fresh(),owner_id:'red'};
 const start={flights:[f],turn:2,attacks:[{attackId:'hit',attackerId:'enemy',targetId:f.id,defenderId:'red',direction:'forward',result:{linked:true},volleys:[[9,9]]}],attackIndex:0,volleyIndex:0,damageLog:[]};
 const a=advanceFighterExchange(start,'red',1);
 assert.equal(fighterExchangePrompt(a).shadowTendril.volleyIndex,0);
 assert.deepEqual(a.flights[0].fighters[0].shadowDiffuser.tendrils,[0,0]);
 assert.throws(()=>advanceFighterExchange(a,'blue',1,'tendril:0'));
 assert.throws(()=>advanceFighterExchange(a,'red',2,'tendril:0'));
 assert.throws(()=>advanceFighterExchange(a,'red',1,'bogus'));
 const b=advanceFighterExchange(JSON.parse(JSON.stringify(a)),'red',1,'tendril:1');
 assert.equal(fighterExchangePrompt(b).shadowTendril.volleyIndex,1);
 assert.deepEqual(fighterExchangePrompt(b).shadowTendril.choices,['damage','tendril:0']);
 const c=advanceFighterExchange(JSON.parse(JSON.stringify(b)),'red',1,'damage');
 assert.equal(fighterExchangePrompt(c),null);
 assert.deepEqual(c.flights[0].fighters[0].shadowDiffuser.tendrils,[0,3]);
 assert.equal(c.flights[0].fighters[0].damage,7);
 assert.equal(start.flights[0].fighters[0].damage,0);
});
test('AI rendezvous uses only the original carrier, intact link and sufficient single diffuser capacity',()=>{
 const f={...fresh(),owner_id:'red',carrierId:'c'};f.fighters[0]={...f.fighters[0],shadowBombLink:'link',damage:4,shadowDiffuser:{tendrils:[1,0],dischargedTurn:0}};
 const position={id:'c',q:4,r:5,speed:2,facing:1},c={id:'c',owner_id:'red',available:true,activeLinks:['link'],capacity:5,position};
 assert.deepEqual(aiShadowRendezvous(f,[c]),position);
 for(const bad of [{id:'other'},{owner_id:'blue'},{activeLinks:[]},{capacity:4},{available:false}])assert.equal(aiShadowRendezvous(f,[{...c,...bad}]),null);
 f.fighters[0].shadowSevered=true;assert.equal(aiShadowRendezvous(f,[c]),null);
});

import {mergeShadowPolarityHistory} from '../shared/shadow-fighter-bombs.mjs';
import {resolveFlightAttack} from '../shared/centauri-combat-data.mjs';
test('individual polarity histories retain idle fighter charge and merge reservations safely',()=>{
 const data=fighterFlightData(id),f=fresh();
 const a=recordFighterWeaponFire(data,f,2,'primary',[1]);
 const b=recordFighterWeaponFire(data,f,2,'secondary',[2]);
 const m=structuredClone(f);mergeShadowPolarityHistory(m,a);mergeShadowPolarityHistory(m,a);
 assert.deepEqual(fighterWeaponReadiness(data,m,3).find(w=>w.id==='tertiary').readySlots,[2]);
 assert.deepEqual(fighterDefensiveReserve(m,3,'tertiary').groups.map(g=>g.slot),[2]);
 const w=fighterWeaponReadiness(data,m,3).find(w=>w.id==='tertiary');
 assert.equal(resolveFlightAttack(m,20,1,w).activeCount,1);
 const fired=recordFighterWeaponFire(data,JSON.parse(JSON.stringify(m)),3,'tertiary');
 assert.deepEqual(fighterWeaponReadiness(data,fired,4).find(w=>w.id==='tertiary').readySlots,[1]);
 mergeShadowPolarityHistory(m,b);
 assert.equal(fighterWeaponReadiness(data,m,3).find(w=>w.id==='tertiary').ready,false);
 assert.throws(()=>recordFighterWeaponFire(data,a,3,'tertiary',[1]));
 assert.deepEqual(fighterWeaponReadiness(data,{...f,lastWeaponTurn:2,weaponHistory:{primary:2}},3).find(w=>w.id==='tertiary').readySlots,[]);
});

import {shadowFighterDischargeOptions,shadowFighterDischargeActors,commitShadowFighterDischarge} from '../shared/shadow-fighter-bomb-battle.mjs';
test('end-turn discharge is owner-only, atomic, optional and cannot be repeated after save',()=>{
 const f={...fresh(),owner_id:'red'},b={...fresh(),id:'b',owner_id:'blue'};
 for(const x of [f,b]){x.fighters[0].shadowDiffuser.tendrils=[2,3];x.fighters[1].shadowDiffuser.tendrils=[1,1];}
 const s={phase:'shadow_fighter_discharge',turn:2,fighterFlights:[f,b],journal:[]};
 assert.deepEqual(shadowFighterDischargeActors(s),['red','blue']);
 assert.equal(shadowFighterDischargeOptions(s,'red').length,2);
 const orders=[{flightId:'f',slot:1,tendril:1},{flightId:'f',slot:2,tendril:null}];
 assert.throws(()=>commitShadowFighterDischarge(s,'blue',orders));
 assert.throws(()=>commitShadowFighterDischarge(s,'red',[orders[0],orders[0]]));
 assert.deepEqual(f.fighters[0].shadowDiffuser.tendrils,[2,3]);
 commitShadowFighterDischarge(s,'red',orders);
 assert.deepEqual(f.fighters[0].shadowDiffuser.tendrils,[2,2]);
 assert.deepEqual(f.fighters[1].shadowDiffuser.tendrils,[1,1]);
 const saved=JSON.parse(JSON.stringify(s));
 assert.deepEqual(shadowFighterDischargeActors(saved),['blue']);
 assert.throws(()=>commitShadowFighterDischarge(saved,'red',orders));
});
