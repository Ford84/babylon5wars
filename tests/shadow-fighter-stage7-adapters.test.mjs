import test from 'node:test';
import assert from 'node:assert/strict';
import {fighterFlightData,fighterAllowedInHangar,fighterOptionsForCarrier} from '../shared/fighter-catalog.mjs';
import {newFighterFlight,resolveFighterVolleys} from '../shared/centauri-combat-data.mjs';
import {fighterWeaponReadiness,recordFighterWeaponFire,fighterOrderKeys} from '../shared/fighter-weapons.mjs';
import {fighterDefensiveReserve} from '../shared/fighter-defensive-fire.mjs';
import {finishShadowFighterDiffusers} from '../shared/shadow-fighter-bombs.mjs';
import {fighterBombCarrierIssues,fighterBombPurchaseCount} from '../shared/shadow-fighter-bomb-carrier.mjs';
const id='shadow-medium-fighter-v2-2e-sf',fresh=()=>({...newFighterFlight(id,2),id:'f',kind:'fighter-flight',status:'deployed',launchedTurn:1,weaponHistory:{},lastWeaponTurn:0});
test('source profile disabled, separate three-slot cadence and reserve identities',()=>{
 const data=fighterFlightData(id),f=fresh();
 assert.equal(data.selectable,false);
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
