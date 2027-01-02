import test from 'node:test';
import assert from 'node:assert/strict';
import {BALLISTIC_TORPEDO,ION_TORPEDO,LIGHT_ION_TORPEDO,ballisticSalvoProfile,shipBallisticProfile} from '../shared/ballistic-profiles.mjs';
import {newBallisticLauncher,updateBallisticPower,commitBallisticLaunch,rollBallisticDamage,ballisticImpact} from '../shared/ballistic-weapons.mjs';
import {initialiseBallisticLaunchers,launchOptions,commitShipBallistics,powerBallisticLaunchers} from '../shared/ballistic-battle.mjs';
import {purchaseFighterAmmunition,spendFighterAmmunition} from '../shared/fighter-ammunition.mjs';
import {lightTorpedoSalvo} from '../shared/fighter-ballistic.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {WEAPON_CATALOG,STAGED_WEAPON_CATALOG} from '../shared/weapon-catalog.mjs';
const p=ION_TORPEDO,source={id:'A',owner_id:'a',q:0,r:0},target={id:'B',owner_id:'b',q:50,r:0},geometry=()=>({arcAllowed:true,losClear:true,jammed:false});
const orders=[{targetId:'B',mode:'normal',count:1}];
const launch=(state,o=orders)=>commitBallisticLaunch({state,profile:p,turn:state.turn,source,mountId:'ion',orders:o,targets:[target],geometry});
test('generated ion charge, atomic single shot and two turn rearm survive saved state',()=>{
 let s=newBallisticLauncher({profile:p});
 assert.equal(s.stored,1);assert.throws(()=>launch(s,[{...orders[0],mode:'saturation'}]));
 const r=launch(s);assert.equal(r.salvos[0].weaponId,p.id);assert.equal(r.state.stored,0);assert.equal(r.state.chargedTurns,0);
 s=JSON.parse(JSON.stringify(r.state));assert.throws(()=>launch(s));
 s=updateBallisticPower(s,{turn:2,powered:true,profile:p});assert.equal(s.stored,0);
 assert.deepEqual(updateBallisticPower(s,{turn:2,powered:true,profile:p}),s);
 s=updateBallisticPower(s,{turn:3,powered:true,profile:p});assert.equal(s.stored,1);
 s=updateBallisticPower(s,{turn:3,powered:false,profile:p});assert.equal(s.stored,0);
 s=updateBallisticPower(s,{turn:4,powered:true,profile:p});assert.equal(s.stored,0);
 s=updateBallisticPower(s,{turn:5,powered:true,profile:p});assert.equal(s.stored,1);
});
test('fixed damage consumes no random damage roll; correct profiles and legacy fallback',()=>{
 const die=()=>{throw Error('no damage dice expected')};
 const ion={weaponId:p.id,count:1,origin:{q:0,r:0},targetId:'B'};
 assert.equal(rollBallisticDamage({salvo:ion,hitIndex:1,die}).damage,15);
 assert.equal(rollBallisticDamage({salvo:ion,hitIndex:1,die,damageLoss:2}).damage,13);
 assert.equal(ballisticImpact(ion,target,ballisticSalvoProfile(ion)).eligible,true);
 assert.equal(ballisticImpact(ion,{...target,q:51},ballisticSalvoProfile(ion)).eligible,false);
 const light={weaponId:LIGHT_ION_TORPEDO.id,count:1};assert.ok(lightTorpedoSalvo(light));
 assert.equal(ballisticSalvoProfile(light).maximumTravelRange,20);
 assert.equal(rollBallisticDamage({salvo:light,hitIndex:1,die}).damage,10);
 assert.equal(ballisticSalvoProfile({}).id,BALLISTIC_TORPEDO.id);
 assert.throws(()=>ballisticSalvoProfile({weaponId:'not-a-weapon'}));
 assert.deepEqual(newBallisticLauncher(),{turn:1,stored:6,online:true});
});
test('light ion ammunition is per fighter and charged separately',()=>{
 const a=LIGHT_ION_TORPEDO;
 assert.equal(purchaseFighterAmmunition(a,[4,4],2).points,80);
 const f=spendFighterAmmunition({ammunition:{[a.id]:4}},a,1,2);
 assert.equal(f.ammunition[a.id],3);assert.throws(()=>spendFighterAmmunition(f,a,1,2));
 assert.equal(spendFighterAmmunition(f,a,1,3).ammunition[a.id],2);
});
test('authoritative launcher phase accepts reviewed ion profile and keeps it staged for hull activation',()=>{
 const base=hullProfile('centauri-vorchan-v3-2e-sf'),mount={id:'ion_test',weaponId:p.id,arc:{verified:true,start:315,end:45,coverageDegrees:90}};
 const hull={...base,weaponMounts:[...base.weaponMounts,mount]};
 const make=(id,owner,q)=>({id,owner_id:owner,label:id,q,r:0,facing:1,public_state:{libraryId:base.id},private_state:{trial:{libraryId:base.id,condition:newCondition(base.id),powerAllocation:{turn:1,deactivated:[],reactorShutdown:false}}}});
 const a=make('A','a',0),t=make('B','b',50);a.private_state.trial.ballisticLaunchers=initialiseBallisticLaunchers(hull);
 assert.equal(shipBallisticProfile(p.id).capacity,1);
 assert.equal(launchOptions(a,[a,t],1,{hull}).find(x=>x.mountId===mount.id).stored,1);
 const r=commitShipBallistics(a,[a,t],1,[{mountId:mount.id,salvos:orders}],{hull});
 assert.equal(r.salvos[0].maximumTravelRange,50);
 assert.equal(powerBallisticLaunchers(r.trial,hull,2,{deactivated:[],reactorShutdown:false}).ballisticLaunchers[mount.id].stored,0);
 assert.equal(Object.hasOwn(WEAPON_CATALOG,p.id),true);
 assert.equal(STAGED_WEAPON_CATALOG[p.id].verification.readyForCombat,false);
});

import {aiMissileChoice,aiEnergyMineHex} from '../shared/ballistic-battle.mjs';
import {SHIP_MISSILE_TYPES,missileTargetAllowed,spendShipMissile,publicShipMissileSalvo} from '../shared/ship-missile-technology.mjs';
test('AI specialist warhead selection respects supplied stock and target compatibility',()=>{
 for(const code of Object.keys(SHIP_MISSILE_TYPES)){
  for(const kind of ['ship','fighter-flight','shuttle','combat-flyer']){
   const choice=aiMissileChoice({kind,missileChoices:[{code}]});
   assert.equal(choice?.code??null,missileTargetAllowed(code,kind)?code:null);
  }
  const spaces=SHIP_MISSILE_TYPES[code].spaces,stock={stored:spaces,missileCounts:{[code]:1}};
  assert.deepEqual(spendShipMissile(stock,'class-s-missile-rack',code),{stored:0,missileCounts:{}});
  assert.equal(stock.stored,spaces);
  const salvo={missileType:code,maximumTravelRange:30};
  assert.equal(publicShipMissileSalvo(salvo).missileType,code==='M'?code:undefined);
  assert.equal(publicShipMissileSalvo(salvo,{owner:true}).missileType,code);
 }
 assert.equal(aiMissileChoice({kind:'ship',missileChoices:[]}),null);
 assert.equal(aiMissileChoice({kind:'fighter-flight',missileChoices:[{code:'B'},{code:'A'}]}).code,'A');
});
test('AI energy mines select legal hexes, avoid direct friendly damage and prefer lower scatter risk',()=>{
 const s={turn:1},enemy={id:'enemy',owner_id:'b',q:10,r:10,speed:0},friend={id:'friend',owner_id:'a',q:10,r:11,speed:0};
 const centre={q:10,r:10};
 assert.deepEqual(aiEnergyMineHex(s,'a',[enemy],[centre]),centre);
 assert.equal(aiEnergyMineHex(s,'a',[enemy,friend],[centre]),null);
 assert.equal(aiEnergyMineHex(s,'a',[friend],[centre]),null);
 assert.equal(aiEnergyMineHex(s,'a',[enemy],[]),null);
 const moving={...enemy,facing:1,speed:3};
 assert.ok(aiEnergyMineHex(s,'a',[moving],[centre]));
});
