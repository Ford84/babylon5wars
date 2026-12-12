import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {SHADOW_FIGHTER_TRACKS,shadowFighterSheetMarkers} from '../shared/shadow-fighter-sheet.mjs';
import {fighterBombFlightSizes,fighterBombPurchaseCount,reviewedShadowFighterCarrier} from '../shared/shadow-fighter-bomb-carrier.mjs';
import {fighterFlightData,fighterPurchaseBoxCost,fighterPurchaseIsIndividual,fighterSelectionBoxes,fighterOptionsForCarrier} from '../shared/fighter-catalog.mjs';
import {fighterPurchase} from '../shared/fleet-setup.mjs';
import {newFighterFlight} from '../shared/centauri-combat-data.mjs';
import {recordFighterWeaponFire} from '../shared/fighter-weapons.mjs';
const id='shadow-medium-fighter-v2-2e-sf';
const h={faction:'Shadows',source:{sha256:'86ae9bec7c12802ec61aeeb85f0ace54634d14ed764f0664db3c966b46649343'},hangar:{fighters:6,shuttles:0},shadow:{fighterBomb:true,primaryOnly:true,diffusers:[{}]},scs:{systems:[{id:'s',kind:'structure',section:'primary',verified:true,boxes:40},{id:'h',kind:'hangar',verified:true,arc:{verified:true,start:300,end:60,coverageDegrees:120}}]}};
test('committed static and live artwork use the production URL convention and exact restored bytes',()=>{
 const f=fighterFlightData(id);assert.equal(f.selectable,false);assert.equal(f.scsImage,'/images/shadow-medium-fighter-v2-2e-sf-v1-schematic.svg');
 const live=f.scsImage.replace(/-v\d+-schematic\.svg$/,'-live.svg');assert.equal(live,'/images/shadow-medium-fighter-v2-2e-sf-live.svg');
 for(const [url,digest] of [[f.scsImage,'8a48e55f14dbc09459161d0bbdc5d2c4ed56a0855748726b74bc87555d61e4a6'],[live,'3b786fe9a9595e414103d947215f0948eb8a9b694736c2c9e907d6211b6a2b75']])assert.equal(createHash('sha256').update(readFileSync(new URL('../public'+url,import.meta.url))).digest('hex'),digest);
});
test('all 912 original fighter marker positions are distinct and bounded',()=>{
 const rects=SHADOW_FIGHTER_TRACKS.flatMap(t=>t.fighters.flatMap(f=>[...f.damageBoxes,...f.diffuserBoxes.flat(),f.destroyedRect]));
 assert.equal(rects.length,912);assert.equal(new Set(rects.map(JSON.stringify)).size,912);
 assert.ok(rects.every(([a,b,c,d])=>a>=0&&b>=0&&c<=612&&d<=792&&c>a&&d>b));
 assert.equal(fighterFlightData(id).flightTracks,SHADOW_FIGHTER_TRACKS);
});
test('live SCS marks individual damage, tendrils and destruction; no phantom missing fighters',()=>{
 const flight=newFighterFlight(id,2);flight.fighters[0].damage=5;flight.fighters[0].shadowDiffuser.tendrils=[2,1];flight.fighters[1].destroyed=true;
 const marks=shadowFighterSheetMarkers(flight,7);assert.equal(marks.length,38);assert.equal(marks.filter(m=>m.kind==='structure'&&m.marked).length,17);assert.equal(marks.filter(m=>m.kind==='diffuser'&&m.marked).length,3);assert.equal(marks.filter(m=>m.kind==='destroyed'&&m.marked).length,1);
 assert.deepEqual(shadowFighterSheetMarkers({...flight,flightType:'other'}),[]);
});
test('individual essence costs and partial flight grouping; no unreviewed purchase',()=>{
 const f=fighterFlightData(id);assert.equal(fighterPurchaseIsIndividual(f),true);assert.equal(fighterPurchaseBoxCost(f),1);assert.equal(fighterSelectionBoxes({[id]:5}),5);assert.deepEqual(fighterBombPurchaseCount(h,5),{count:5,points:750});
 for(let n=0;n<=24;n++){const sizes=fighterBombFlightSizes(n);assert.equal(sizes.reduce((a,b)=>a+b,0),n);assert.ok(sizes.every(x=>x>=1&&x<=6));}
 assert.deepEqual(fighterBombFlightSizes(13),[6,6,1]);assert.throws(()=>fighterBombFlightSizes(25));assert.equal(reviewedShadowFighterCarrier(h),false);assert.deepEqual(fighterOptionsForCarrier(h),[]);assert.throws(()=>fighterPurchase(h,{[id]:1}),/accepted carrier and fighter/);assert.equal(fighterPurchase(h,{}).count,0);
});
test('landed Shadow fighters cannot fire by direct authoritative recording',()=>{
 const f={...newFighterFlight(id,1),launchedTurn:1,terrainLanded:true};assert.throws(()=>recordFighterWeaponFire(fighterFlightData(id),f,2),/unavailable/);
});

import {setClientBattleHulls} from '../shared/hull-registry.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {initialiseShadowBombCarrier,shadowBombLaunchOptions,validateShadowBombOrder,settleShadowBombOrders,shadowRecoveryOptions,applyShadowFighterRecovery,reconcileShadowBombs} from '../shared/shadow-fighter-bomb-battle.mjs';
import {fighterWeaponReadiness} from '../shared/fighter-weapons.mjs';
import {physicalMountArc} from '../shared/weapon-targeting.mjs';
// Test-only carrier: canonical Patrol equipment plus a synthetic six-essence bay.
// Not a playable Cruiser or a substitute for the independent Cruiser import.
function carrierFixture(){
 const carrier=structuredClone(hullProfile('shadow-patrol-cruiser-v1-2e-wa'));
 carrier.id='custom-test:shadow-fighter-carrier';carrier.source={sha256:h.source.sha256};carrier.shadow.fighterBomb=true;carrier.hangar={fighters:6,shuttles:0};
 carrier.scs.systems.push({id:'hangar',kind:'hangar',section:'primary',verified:true,boxes:6,armour:5,arc:h.scs.systems[1].arc});
 setClientBattleHulls([carrier]);
 const u={id:'carrier',owner_id:'p1',q:12,r:12,facing:0,speed:0,private_state:{trial:{libraryId:carrier.id,condition:newCondition(carrier.id),fighterComplement:[newFighterFlight(id,3)],powerAllocation:{}}}};
 const s={ships:[u],fighterFlights:[],turn:1,phase:'fire_commit',operations:true,mapPreset:'standard',declarations:[],journal:[]};
 initialiseShadowBombCarrier(s,u);return {s,u};
}
function launch(s,u,count){
 const o=shadowBombLaunchOptions(s,u);assert.ok(o.ready);
 const target=[{q:12,r:11},{q:13,r:12},{q:11,r:12},{q:12,r:13},{q:13,r:11},{q:11,r:13}].find(t=>physicalMountArc({shooter:u,target:t,arc:o.arc}).allowed);
 const order=validateShadowBombOrder(s,u,{...target,count});s.declarations=[{fire:{fighterBomb:order}}];settleShadowBombOrders(s);return s.fighterFlights.at(-1);
}
test('authoritative launch, delayed firing, damaged diffuser recovery and reuse',()=>{
 try{const {s,u}=carrierFixture(),f=launch(s,u,2);assert.equal(f.fighters.length,2);assert.equal(f.launchedTurn,1);assert.equal(fighterWeaponReadiness(fighterFlightData(id),f,1).filter(w=>w.ready).length,0);assert.equal(shadowBombLaunchOptions(s,u).maximum,1);
 s.turn=2;s.phase='hangar';Object.assign(f,{q:u.q,r:u.r,speed:u.speed});f.fighters[0].damage=4;f.fighters[0].shadowDiffuser.tendrils=[2,1];
 const d=u.private_state.trial.condition.damage.specialist.diffusers;d.systems[0].repairLocked=true;
 const option=shadowRecoveryOptions(s,u).find(o=>o.slot===1);assert.equal(option.transfer,7);assert.ok(!option.devices.some(x=>x.systemId===d.systems[0].id));
 assert.throws(()=>applyShadowFighterRecovery(s,u,{shadowRecover:[{id:option.id,device:d.systems[0].id}]},()=>1),/online carrier diffuser/);
 applyShadowFighterRecovery(s,u,{shadowRecover:[{id:option.id,device:d.systems[1].id}]},()=>1);
 const after=u.private_state.trial.condition.damage;assert.equal(after.specialist.diffusers.segments.filter(x=>x.systemId===d.systems[1].id).reduce((n,x)=>n+x.stored,0),7);assert.equal(f.fighters.length,1);
 assert.equal(shadowBombLaunchOptions(s,u).maximum,1);s.turn=3;s.phase='fire_commit';assert.equal(shadowBombLaunchOptions(s,u).maximum,2);
 }finally{setClientBattleHulls([]);}
});
test('fighter loss marks linked structure exactly once; severance prevents recovery',()=>{
 try{const {s,u}=carrierFixture(),f=launch(s,u,2);let d=u.private_state.trial.condition.damage;f.fighters[0].destroyed=true;reconcileShadowBombs(s);assert.equal(d.tracks.primary_structure.marked,1);reconcileShadowBombs(s);assert.equal(d.tracks.primary_structure.marked,1);
 d.tracks.primary_structure.marked=2;reconcileShadowBombs(s);assert.equal(f.fighters[1].shadowSevered,true);s.turn=2;s.phase='hangar';Object.assign(f,{q:u.q,r:u.r});assert.equal(shadowRecoveryOptions(s,u).length,0);
 }finally{setClientBattleHulls([]);}
});
