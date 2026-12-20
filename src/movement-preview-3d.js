import * as THREE from 'three';
import {hexWorld} from '../shared/map-camera.mjs';
import {facingYawRadians} from '../shared/ship-facing.mjs';

export function createMovementPreviewLayer(scene,boardY){
 const group=new THREE.Group();group.position.y=boardY+.35;scene.add(group);
 const clear=()=>{for(const child of [...group.children]){
  group.remove(child);child.traverse(o=>{o.geometry?.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material]){if(m){m.map?.dispose();m.dispose();}}});
 }};
 const point=p=>{const w=hexWorld(p.q,p.r);return new THREE.Vector3(w.x,0,w.z);};
 function update(preview,cells=[]){
  clear();if(!preview)return;
  const points=[point(preview.origin),...preview.points.map(point)];
  if(points.length>1){
   const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineDashedMaterial({color:0x87ddff,dashSize:3,gapSize:2,depthTest:false}));
   line.computeLineDistances();group.add(line);
  }
  const terrain=new Set(cells.filter(c=>c.category).map(c=>c.q+','+c.r));
  preview.points.forEach((p,i)=>{
   const v=point(p),canvas=document.createElement('canvas');canvas.width=64;canvas.height=64;
   const ctx=canvas.getContext('2d');ctx.fillStyle='#10273b';ctx.beginPath();ctx.arc(32,32,27,0,Math.PI*2);ctx.fill();
   ctx.strokeStyle=terrain.has(p.q+','+p.r)?'#ffc45c':'#87ddff';ctx.lineWidth=5;ctx.stroke();
   ctx.font='bold 32px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff';ctx.fillText(String(i+1),32,33);
   const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(canvas),depthTest:false}));
   sprite.position.copy(v);sprite.scale.set(7,7,1);group.add(sprite);
  });
  const shape=new THREE.Shape();shape.moveTo(0,-10);shape.lineTo(5,-2);shape.lineTo(3,8);shape.lineTo(0,4);shape.lineTo(-3,8);shape.lineTo(-5,-2);shape.closePath();
  const ghost=new THREE.Mesh(new THREE.ShapeGeometry(shape),new THREE.MeshBasicMaterial({color:0xa8e7ff,transparent:true,opacity:.55,side:THREE.DoubleSide,depthTest:false}));
  ghost.rotation.x=Math.PI/2;
  const pivot=new THREE.Group();pivot.position.copy(point(preview.ghost));pivot.rotation.y=facingYawRadians(preview.ghost.facing);pivot.add(ghost);group.add(pivot);
 }
 return {update,dispose(){clear();scene.remove(group);}};
}
