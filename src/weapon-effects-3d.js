import * as THREE from 'three';
import {sampleWeaponEffect,weaponPlaybackDuration} from '../shared/weapon-effects.mjs';
export function createWeaponAnimator(scene,render,xy){
 let frame=0,objects=[],disposed=false;
 const clear=()=>{cancelAnimationFrame(frame);for(const o of objects){scene.remove(o.group);o.group.traverse(x=>{x.geometry?.dispose();x.material?.dispose();});}objects=[];};
 function play(volley){
  clear();if(!volley||disposed)return;
  objects=volley.effects.map(effect=>{
   const group=new THREE.Group(),geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(6),3));
   const line=new THREE.Line(geometry,new THREE.LineBasicMaterial({color:effect.colour,depthTest:false}));
   const rock=['meteor','meteor-fragment'].includes(effect.effect);
   const head=new THREE.Mesh(rock?new THREE.IcosahedronGeometry(effect.effect==='meteor-fragment'?.55:1,0):new THREE.SphereGeometry(effect.effect==='plasma'?.8:.45,8,6),new THREE.MeshBasicMaterial({color:effect.colour,depthTest:false}));
   if(rock){const a=head.geometry.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i),k=.82+.14*Math.sin(x*14+y*11+z*19);a.setXYZ(i,x*k,y*k,z*k);}head.geometry.computeVertexNormals();}
   const impact=new THREE.Mesh(new THREE.RingGeometry(.7,1.1,['em','harm','ionic','chaff'].includes(effect.specialist)?6:24),new THREE.MeshBasicMaterial({color:effect.colour,transparent:true,side:THREE.DoubleSide,depthTest:false}));impact.rotation.x=-Math.PI/2;
   let beam=null,core=null;if(effect.effect==='planet-cracker'){beam=new THREE.Mesh(new THREE.CylinderGeometry(2.4,2.4,1,12),new THREE.MeshBasicMaterial({color:0xff963d,transparent:true,depthTest:false,depthWrite:false}));core=new THREE.Mesh(new THREE.CylinderGeometry(.9,.9,1,12),new THREE.MeshBasicMaterial({color:0xfff0a1,transparent:true,depthTest:false,depthWrite:false}));beam.renderOrder=21;core.renderOrder=22;group.add(beam,core);}
   const formation=[];if(effect.effect==='ballistic'){for(let i=0;i<(effect.formationCount??1);i++){const mesh=new THREE.Mesh(effect.projectile==='torpedo'?new THREE.SphereGeometry(.65,8,6):new THREE.ConeGeometry(.45,2,6),new THREE.MeshBasicMaterial({color:effect.colour,depthTest:false}));formation.push(mesh);group.add(mesh);}}
   const extraImpacts=[];for(let i=1;i<(effect.impactCount??1);i++){const ring=new THREE.Mesh(new THREE.RingGeometry(.7,1.1,24),impact.material.clone());ring.rotation.x=-Math.PI/2;extraImpacts.push(ring);group.add(ring);}
   group.add(line,head,impact);group.renderOrder=20;scene.add(group);return {effect,group,line,head,impact,beam,core,rock,formation,extraImpacts};
  });
  const tick=()=>{
   if(disposed)return;const elapsed=performance.now()-volley.startedAt;
   for(const o of objects){const e=o.effect,s=sampleWeaponEffect(e,elapsed,window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches),a=xy(e.from.q,e.from.r),b=xy(e.to.q,e.to.r);o.group.visible=s.visible;
    const head={x:a.x+(b.x-a.x)*s.t,z:a.z+(b.z-a.z)*s.t},tailT=e.effect==='beam'?0:s.tail,tail={x:a.x+(b.x-a.x)*tailT,z:a.z+(b.z-a.z)*tailT};
    if(o.beam){const direction=new THREE.Vector3(head.x-a.x,0,head.z-a.z),length=direction.length();for(const mesh of [o.beam,o.core]){mesh.visible=length>0;mesh.position.set((a.x+head.x)/2,4,(a.z+head.z)/2);mesh.scale.y=Math.max(.001,length);if(length>0)mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());mesh.material.opacity=s.beamOpacity*(mesh===o.beam?.45:1);}o.line.visible=o.head.visible=o.impact.visible=false;continue;}
    o.line.geometry.attributes.position.array.set([tail.x,4,tail.z,head.x,4,head.z]);o.line.geometry.attributes.position.needsUpdate=true;o.line.geometry.computeBoundingSphere();o.line.visible=s.t<1&&!o.rock&&!['ballistic-defence','energy-mine-blast','energy-mine-fizzle'].includes(e.effect);
    o.head.position.set(head.x,4,head.z);if(o.rock)o.head.rotation.set(s.t*4,s.t*5,s.t*2);o.head.visible=s.t<1&&!o.formation.length&&!['ballistic-defence','energy-mine-blast','energy-mine-fizzle'].includes(e.effect);const dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz)||1;for(const [i,m] of o.formation.entries()){const offset=(i-(o.formation.length-1)/2)*1.6;m.position.set(head.x-dz/length*offset,4,head.z+dx/length*offset);m.visible=s.t<1;if(e.projectile==='torpedo'){m.scale.set(1,1,2);m.rotation.y=Math.atan2(dx,dz);}else if(Math.hypot(dx,dz)>0)m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(dx/length,0,dz/length));}o.impact.position.set(b.x,4,b.z);o.impact.visible=s.impact>0;o.impact.scale.setScalar(e.effect==='energy-mine-blast'?5+(1-s.impact)*8:e.effect==='energy-mine-fizzle'?1+(1-s.impact)*2:1+(1-s.impact)*(e.specialist==='flash'?9:e.specialist==='heavy'?7:5));o.impact.material.opacity=s.impact;for(const [i,ring] of o.extraImpacts.entries()){ring.position.copy(o.impact.position);ring.visible=o.impact.visible;ring.scale.setScalar(1+(1-s.impact)*5+(i+1)*1.5);ring.material.opacity=s.impact/(1+(i+1)*.4);}
   }
   render();if(elapsed<weaponPlaybackDuration(volley.effects))frame=requestAnimationFrame(tick);else{clear();render();}
  };tick();
 }
 return {play,dispose:()=>{disposed=true;clear();}};
}
