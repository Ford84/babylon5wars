import test from 'node:test';
import assert from 'node:assert/strict';
import {constellationTestHull} from '../shared/confederation-constellation-test.mjs';
import {confederationConstellationCards} from '../shared/confederation-weapon-profiles.mjs';
import {prepareAdvancedWeapon} from '../shared/advanced-weapon-profiles.mjs';
import {resolvePulse} from '../shared/pulse-fire.mjs';
import {interceptorPowerMode,interceptorAllowsRole} from '../shared/interceptor-rules.mjs';
import {beginSustainedTurn,initialSustainedState,sustainedShot,resolveSustainedShot,endSustainedWithoutShot} from '../shared/sustained-fire.mjs';

const hull=constellationTestHull(),{phaser,interceptor,heavyInterceptor}=confederationConstellationCards();
test('Constellation has 24 installed weapons with matching arcs and tracks',()=>{
 assert.equal(new Set(hull.weaponMounts.map(m=>m.id)).size,24);
 for(const [card,count,widths] of [[phaser,8,[90]],[interceptor,10,[180]],[heavyInterceptor,4,[180,360]],[hull.weapons.find(w=>w.id==='confederation-photon-torpedo'),2,[180]]]){
  const mounts=hull.weaponMounts.filter(m=>m.weaponId===card.id);
  assert.equal(mounts.length,count);
  assert.deepEqual([...new Set(mounts.map(m=>m.arc.coverageDegrees))],widths);
  for(const m of mounts){
   const track=hull.scs.systems.find(s=>s.id===m.id);
   assert.deepEqual([track.weaponCardId,track.boxes,track.powerRequired],[card.id,m.damageBoxes,card.powerRequired]);
  }
 }
});
test('light and heavy interceptors use distinct grouping, caps and mode timing',()=>{
 for(const [card,die,group,max,rating] of [[interceptor,3,3,4,-3],[heavyInterceptor,4,4,6,-4]]){
  const {pulse:profile}=prepareAdvancedWeapon(card);
  const count=margin=>resolvePulse({profile,targetNumber:margin+1,attackRoll:1,volleyRoll:die}).count;
  assert.deepEqual([count(group-1),count(group),count(30),card.intercept],[die,die+1,max,rating]);
  const old=interceptorPowerMode(null,1,'defensive');
  const next=interceptorPowerMode(old,2,'offensive',{heavyBattery:card.heavyInterceptor});
  assert.equal(next.mode,card.heavyInterceptor?'offensive':'switching');
  assert.equal(interceptorAllowsRole({mode:old.mode,role:'defensive',destroyed:true}),false);
  assert.equal(interceptorAllowsRole({mode:old.mode,role:'defensive',powered:false}),false);
 }
});
test('Mk XVIII requires three double-powered turns and a qualifying continuation',()=>{
 const cfg=prepareAdvancedWeapon(phaser).sustained;
 const conditions={targetId:'b',inArc:true,lineOfSight:true,movementQualified:true};
 let state=initialSustainedState();
 for(let turn=1;turn<=5;turn++){
  state=beginSustainedTurn(cfg,state,{turn,power:18});
  const shot=sustainedShot(cfg,state,conditions);
  assert.equal(shot.allowed,turn>=3);
  if(turn<3){state=endSustainedWithoutShot(state);continue;}
  assert.equal(shot.damageMode,'piercing');
  assert.equal(shot.automaticHit,turn>3);
  if(turn>3){
   for(const k of ['inArc','lineOfSight','movementQualified'])assert.equal(sustainedShot(cfg,state,{...conditions,[k]:false}).allowed,false);
   assert.throws(()=>sustainedShot(cfg,state,{...conditions,targetId:'c'}),/switch/);
  }
  state=resolveSustainedShot(cfg,state,conditions,true);
  if(turn===3){
   const offline=beginSustainedTurn(cfg,state,{turn:4,power:0,online:false});
   assert.equal(endSustainedWithoutShot(offline,{offlineEntireTurn:true}).active,null);
  }
 }
 assert.equal(state.cooldownTurn,6);
 assert.throws(()=>beginSustainedTurn(cfg,state,{turn:6,power:18}));
 assert.equal(beginSustainedTurn(cfg,state,{turn:6,power:0,online:false}).active,null);
});
