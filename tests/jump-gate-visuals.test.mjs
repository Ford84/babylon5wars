import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createJumpPointAnimator} from '../src/jump-point-effects-3d.js';

test('fixed gate reuses the vortex inside the struts only while active',()=>{
 const scene=new THREE.Scene(),parent=new THREE.Group();scene.add(parent);
 let time=0,frame;
 const animator=createJumpPointAnimator(scene,()=>{},{
  now:()=>time,schedule:cb=>(frame=cb,1),cancel:()=>{},reducedMotion:()=>true,
  loadTexture:()=>new THREE.Texture()
 });
 const point={id:'gate',fixedGate:true,status:'closed',vortexRole:'entry',destinationEnvironment:'hyperspace'};
 animator.syncFixedGate(parent,point);assert.equal(animator.size,0);
 animator.syncFixedGate(parent,{...point,status:'open'});assert.equal(animator.size,1);
 const aperture=parent.children[0];assert.equal(aperture.children[1].visible,false);
 assert.ok(Math.abs(aperture.rotation.x+Math.PI/2)<1e-10);
 assert.ok(aperture.scale.x>aperture.scale.y);
 assert.equal(animator.snapshot()[0].colour,'gold');
 animator.syncFixedGate(parent,point);time=1300;frame();assert.equal(animator.size,0);
 animator.syncFixedGate(parent,{...point,status:'open'});assert.equal(animator.size,1);
 animator.removeFixedGate(parent);assert.equal(animator.size,0);assert.equal(parent.children.length,0);
 animator.dispose();
});
