import test from 'node:test';
import assert from 'node:assert/strict';
import {CLASS_S_MISSILE_RACK,ballisticSalvoProfile} from '../shared/ballistic-profiles.mjs';
import {newBallisticLauncher,updateBallisticPower,commitBallisticLaunch,rollBallisticDamage,ballisticImpact} from '../shared/ballistic-weapons.mjs';
import {classSMagazineExplosion} from '../shared/missile-magazine.mjs';
const p=CLASS_S_MISSILE_RACK,source={id:'a',owner_id:'a',q:0,r:0},target={id:'b',owner_id:'b',q:15,r:0};
const orders=[{targetId:'b',mode:'normal',count:1}],geometry=()=>({arcAllowed:true,losClear:true,jammed:false});
const fire=(state,ordersOverride=orders)=>commitBallisticLaunch({state,profile:p,turn:state.turn,source,mountId:'rack',orders:ordersOverride,targets:[target],geometry});
test('Class-S magazine remains finite and survives deactivation and destruction',()=>{
 let s=newBallisticLauncher({profile:p});assert.equal(s.stored,20);
 assert.throws(()=>fire(s,[{...orders[0],mode:'saturation',count:2}]));
 const shot=fire(s);assert.equal(shot.state.stored,19);assert.equal(shot.state.chargedTurns,0);
 assert.equal(shot.salvos[0].ammunitionId,'basic-missile');
 s=updateBallisticPower(shot.state,{turn:2,powered:true,profile:p});assert.throws(()=>fire(s));
 s=updateBallisticPower(s,{turn:3,powered:true,profile:p});assert.equal(fire(s).state.stored,18);
 s=updateBallisticPower(s,{turn:3,powered:false,profile:p});assert.equal(s.stored,19);
 s=updateBallisticPower(s,{turn:4,powered:true,profile:p});assert.throws(()=>fire(s));
 s=updateBallisticPower(s,{turn:5,powered:true,profile:p,destroyed:true});assert.equal(s.stored,19);assert.equal(s.online,false);
});
test('Dag’Kur printed basic missile has separate launch and travel ranges and fixed damage',()=>{
 const r=fire(newBallisticLauncher({profile:p})),s=r.salvos[0],profile=ballisticSalvoProfile(s);
 assert.equal(profile.maximumLaunchRange,15);assert.equal(profile.maximumTravelRange,45);assert.equal(profile.missileAttackBonus,3);
 assert.equal(ballisticImpact(s,{...target,q:45},profile).eligible,true);
 assert.equal(ballisticImpact(s,{...target,q:46},profile).eligible,false);
 assert.equal(rollBallisticDamage({salvo:s,hitIndex:1,die:()=>{throw Error('No damage dice');}}).damage,20);
});
test('Natural 20 magazine critical consumes remaining missiles and plans normal raking armour',()=>{
 const state=newBallisticLauncher({profile:p,stored:12});
 assert.equal(classSMagazineExplosion({state,naturalRoll:19,section:'forward'}).explosion,null);
 const r=classSMagazineExplosion({state,naturalRoll:20,section:'forward'});
 assert.deepEqual(r.explosion.volleys,Array(6).fill(10));assert.equal(r.explosion.damage,60);
 assert.equal(r.explosion.shield,false);assert.equal(r.explosion.adaptiveArmour,false);
 assert.equal(r.state.stored,0);assert.equal(state.stored,12);
 const empty=classSMagazineExplosion({state:{...state,stored:0,missileCounts:{}},naturalRoll:20,section:'forward'});assert.deepEqual(empty.explosion.volleys,[]);
});
