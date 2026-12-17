import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {JumpPointVisual} from '../shared/jump-point-visuals.mjs';
import {createJumpPointAnimator,jumpFunnelGeometry,createJumpSpiralTexture,jumpSpiralDensity} from '../src/jump-point-effects-3d.js';
import {reconcileSceneUnits,clearSceneUnits} from '../src/map-unit-scene.mjs';
import {tacticalModelYaw} from '../shared/ship-assets.mjs';
import {hexWorld} from '../shared/map-camera.mjs';
import {advanceHex} from '../shared/movement-rules.mjs';

test('formation never activates rules; open loops without a timer; stale snapshots do not restart',()=>{
 const v=new JumpPointVisual({status:'forming'},0);
 assert.equal(v.sample(0).scale,.001);assert.ok(v.sample(900).scale>.4);
 assert.equal(v.sample(1800).scale,1);assert.equal(v.status,'forming');
 v.sync({status:'open'},2000);const previous=v.sample(3000);
 v.sync({status:'open'},4000);v.sync({status:'forming'},5000);
 assert.equal(v.status,'open');assert.ok(v.sample(6000).time>previous.time);
 assert.equal(v.sample(86400000).scale,1);assert.equal(v.sample(86400000).finished,false);
 v.close(86400000);v.sync({status:'open'},86400001);assert.equal(v.sample(86401200).finished,true);
});

test('refreshing an already-open saved point shows it open without an ignition replay',()=>{
 const v=new JumpPointVisual({status:'open'},10000);
 assert.equal(v.sample(10000).scale,1);assert.equal(v.sample(10250).ignition,0);
 assert.equal(v.sample(11000,true).time,0);assert.equal(v.sample(11000,true).scale,1);
 v.close(11000);v.close(11800);assert.equal(v.sample(12200).finished,true);
});

test('reconciliation retains one independently animated vortex per point and fades removed points before disposal',()=>{
 const scene=new THREE.Scene(),texture=new THREE.Texture(),frames=new Map();let next=0,t=0,renders=0,textureDisposals=0;
 texture.addEventListener('dispose',()=>textureDisposals++);
 const a=createJumpPointAnimator(scene,()=>renders++,{now:()=>t,schedule:cb=>{frames.set(++next,cb);return next;},cancel:id=>frames.delete(id),reducedMotion:()=>false,loadTexture:()=>texture});
 const instances=new Map(),p={id:'jump-a',kind:'jump-point',status:'forming'};
 const cb={describe:u=>({key:'jump:gold-v1',asset:a,create:()=>a.create(u)}),create:(e,d)=>{const model=d.create();scene.add(model);return {model};},update:(e,l)=>a.sync(e.model,l.unit),remove:e=>a.retire(e.model)};
 const reconcile=points=>reconcileSceneUnits(instances,points.map(unit=>({unit})),cb);
 const tick=at=>{t=at;const current=[...frames.values()];frames.clear();for(const f of current)f();};
 reconcile([p]);const first=instances.get(p.id).model,material=first.children[0].material;let disposed=0;material.addEventListener('dispose',()=>disposed++);
 t=1900;reconcile([{...p,status:'open'},{...p,id:'jump-b',status:'open',vortexRole:'exit'}]);
 assert.equal(instances.get(p.id).model,first);assert.equal(a.size,2);
 const other=instances.get('jump-b').model;assert.notEqual(other.children[0].material,material);assert.equal(other.children[0].material.uniforms.exitVortex.value,1);assert.equal(material.uniforms.exitVortex.value,0);
 tick(100000);assert.equal(first.children[0].scale.x,1);assert.ok(material.uniforms.time.value>90);
 reconcile([{...p,id:'jump-b',status:'open',vortexRole:'exit'}]);assert.ok(scene.children.includes(first));assert.equal(a.size,2);
 tick(100600);assert.ok(first.children[0].scale.x<1);assert.equal(other.children[0].scale.x,1);
 tick(101200);assert.ok(!scene.children.includes(first));assert.equal(disposed,1);assert.equal(a.size,1);
 clearSceneUnits(instances,cb.remove);a.dispose();assert.equal(a.size,0);assert.equal(scene.children.length,0);assert.equal(frames.size,0);assert.equal(textureDisposals,1);assert.ok(renders>0);
});

test('funnel has a hollow throat and horizontal axis at both ends in every entry direction',()=>{
 const g=jumpFunnelGeometry(),p=g.attributes.position;assert.equal(p.count,97*33);assert.equal(g.index.count/3,96*32*2);
 for(let i=0;i<p.count;i++){assert.ok(Number.isFinite(p.getX(i)));assert.ok(Math.hypot(p.getX(i),p.getY(i))>.45);}
 g.dispose();
 const scene=new THREE.Scene(),a=createJumpPointAnimator(scene,()=>{},{now:()=>0,schedule:()=>1,cancel:()=>{},reducedMotion:()=>false,loadTexture:()=>new THREE.Texture()});
 try{
  for(const role of ['entry','exit'])for(let facing=0;facing<6;facing++){
   const group=a.create({id:role+facing,status:'open',vortexRole:role});
   const origin=hexWorld(5,5),edge=advanceHex({q:5,r:5},facing),target=hexWorld(edge.q,edge.r);
   group.position.set(origin.x,1,origin.z);group.rotation.y=tacticalModelYaw(facing);scene.add(group);group.updateMatrixWorld(true);
   const body=group.children[0],throat=body.localToWorld(new THREE.Vector3(0,0,-12)),mouth=body.localToWorld(new THREE.Vector3(0,0,0));
   const direction=new THREE.Vector3(target.x-origin.x,0,target.z-origin.z).normalize();
   assert.ok(Math.abs(mouth.y-throat.y)<1e-9,'both ends share the ship-level centreline');
   assert.equal(mouth.y,9,'preserve the original aperture elevation above the board');
   assert.ok(mouth.clone().sub(throat).normalize().dot(direction)>.999,'mouth retains the legal entry facing');
   assert.ok(Math.abs(mouth.x-origin.x)<1e-9&&Math.abs(mouth.z-origin.z)<1e-9,'aperture stays centred in its hex');
   const rim=body.localToWorld(new THREE.Vector3(0,11,0));
   assert.ok(Math.abs(rim.y-mouth.y)>10.99,'aperture plane is vertical');
   assert.ok(Math.abs(rim.x-mouth.x)<1e-9&&Math.abs(rim.z-mouth.z)<1e-9);
   const bounds=new THREE.Box3().setFromObject(body);assert.ok(bounds.min.y>-4,'funnel clears the board underlay');
  }
 }finally{a.dispose();}
});

test('real jump mechanics keep another ship transit open and schedule creator closure without client timers',async()=>{
 const {createBattle}=await import('../shared/automated-battle.mjs');
 const {newVorchanTrialState}=await import('../shared/vorchan-trial-library.mjs');
 const {openJumpPoint,enterJump,closePoint}=await import('../shared/jump-operations.mjs');
 const ships=[{id:'a',owner_id:'p1',label:'A',q:3,r:10,facing:0},{id:'b',owner_id:'p2',label:'B',q:6,r:7,facing:3}].map(s=>({...s,private_state:{trial:newVorchanTrialState(s.id,s.owner_id,s.q,s.r,s.facing)}}));
 const state=createBattle(ships,[{user_id:'p1'},{user_id:'p2'}],'standard',{operations:true});
 openJumpPoint(state,state.ships[0],{q:4,r:9,facing:3},()=>100);const point=state.jumpPoints[0],visual=new JumpPointVisual(point,0);
 point.status='open';state.turn=2;visual.sync(point,2000);
 for(const ship of [state.ships[1],state.ships[0]]){Object.assign(ship,{q:4,r:9});state.lastHexEntry[ship.id]={q:3,r:10};enterJump(state,ship,point.id);if(ship.id==='b'){assert.ok(!point.forcedClose);assert.equal(point.status,'open');}}
 assert.equal(point.forcedClose,true);assert.equal(point.status,'open'); // legal until authoritative end-turn closure
 visual.sync(point,3000);assert.equal(visual.sample(100000).finished,false);
 closePoint(state,point);visual.sync(point,100000);assert.equal(visual.sample(101200).finished,true);
});

test('blue completed arrivals form, swirl and finish, while gold departure points stay open',async()=>{
 const {jumpPointColour,ARRIVAL_VORTEX_MS}=await import('../shared/jump-point-visuals.mjs');
 assert.equal(jumpPointColour({vortexRole:'exit'}),'blue');assert.equal(jumpPointColour({}),'gold');
 assert.equal(jumpPointColour({destinationEnvironment:'normal-space'}),'blue');assert.equal(jumpPointColour({destinationEnvironment:'hyperspace'}),'gold');
 assert.equal(jumpPointColour({vortexRole:'entry',destinationEnvironment:'normal-space'}),'gold');
 const arrival=new JumpPointVisual({status:'open',vortexRole:'exit',arrivalComplete:true},0),departure=new JumpPointVisual({status:'open'},0);
 assert.equal(arrival.sample(0).scale,.001);assert.ok(arrival.sample(250).ignition>.9);assert.equal(arrival.sample(2200).scale,1);
 arrival.sync({status:'open'},3000);assert.equal(arrival.sample(ARRIVAL_VORTEX_MS).finished,true);assert.equal(arrival.sample(ARRIVAL_VORTEX_MS,true).finished,true);
 assert.equal(departure.sample(ARRIVAL_VORTEX_MS*1000).finished,false);
});

test('one deterministic seamless density sheet is shared across gold and blue vortices',()=>{
 const texture=createJumpSpiralTexture();
 assert.equal(texture.isDataTexture,true);assert.equal(texture.image.width,512);assert.equal(texture.image.height,256);
 assert.equal(texture.wrapS,THREE.RepeatWrapping);assert.equal(texture.wrapT,THREE.ClampToEdgeWrapping);
 assert.equal(texture.generateMipmaps,true);
 for(const v of [0,.13,.48,.81,1])for(const u of [-.37,0,.18,.92]){
  const n=jumpSpiralDensity(u,v);assert.ok(n>=0&&n<=1);
  assert.ok(Math.abs(n-jumpSpiralDensity(u+1,v))<1e-9,'circumferential seam must be continuous');
 }
 const values=Array.from({length:128},(_,i)=>jumpSpiralDensity(i/128,.5));
 assert.ok(Math.max(...values)-Math.min(...values)>.4,'density sheet has visible streak contrast');
 const scene=new THREE.Scene(),animator=createJumpPointAnimator(scene,()=>{},{now:()=>0,schedule:()=>1,cancel:()=>{},reducedMotion:()=>false,loadTexture:()=>texture});
 try{
  const a=animator.create({id:'gold',status:'open',destinationEnvironment:'hyperspace'}),b=animator.create({id:'blue',status:'open',destinationEnvironment:'normal-space'});
  const am=a.children[0].material,bm=b.children[0].material;
  assert.equal(am.uniforms.vortexTex.value,texture);assert.equal(bm.uniforms.vortexTex.value,texture);
  assert.equal(am.uniforms.exitVortex.value,0);assert.equal(bm.uniforms.exitVortex.value,1);
  assert.equal((am.fragmentShader.match(/texture2D\(/g)||[]).length,1,'one texture lookup, no independently animated layers');
  assert.equal(animator.snapshot()[0].textureKind,'continuous-spiral');
  assert.equal(animator.snapshot()[0].textureId,animator.snapshot()[1].textureId);
 }finally{animator.dispose();}
});

test('reverse exit mouth uses persistent blue, not timed arrival animation',async()=>{
 const {jumpPointColour}=await import('../shared/jump-point-visuals.mjs');const {jumpFormationDirection}=await import('../shared/jump-direction.mjs');
 const point={status:'open',...jumpFormationDirection('hyperspace',true)};assert.equal(jumpPointColour(point),'blue');assert.equal(new JumpPointVisual(point,0).sample(100000).finished,false);
});
