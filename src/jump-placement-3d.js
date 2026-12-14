import * as THREE from 'three';
import {hexWorld} from '../shared/map-camera.mjs';
import {jumpFacingHandles,jumpKey,pickJumpWorld,applyJumpPick} from './jump-placement-ui.mjs';
export function createJumpPlacementLayer(boardScene,boardY){
 const group=new THREE.Group();group.position.y=boardY+.04;boardScene.add(group);
 const clear=()=>{for(const obj of [...group.children]){group.remove(obj);obj.geometry.dispose();obj.material.dispose();}};
 function mesh(vertices,colour,opacity,order){
  if(!vertices.length)return;
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  const material=new THREE.MeshBasicMaterial({color:colour,transparent:true,opacity,side:THREE.DoubleSide,depthWrite:false});
  const obj=new THREE.Mesh(geometry,material);obj.renderOrder=order;group.add(obj);
 }
 const disc=(vertices,x,z,r,n=6,angle=-Math.PI/6)=>{for(let i=0;i<n;i++){const a=angle+i*2*Math.PI/n,b=angle+(i+1)*2*Math.PI/n;vertices.push(x,0,z,x+r*Math.cos(a),0,z+r*Math.sin(a),x+r*Math.cos(b),0,z+r*Math.sin(b));}};
 return {update(picker){clear();if(!picker)return;const cells=[],selected=[],handles=[],active=[];
  for(const p of picker.cells){const c=hexWorld(p.q,p.r);disc(jumpKey(p)===jumpKey(picker.chosen)?selected:cells,c.x,c.z,11.2);}
  mesh(cells,0x2ca6c7,.3,5);mesh(selected,0xffbf49,.65,6);
  for(const h of jumpFacingHandles(picker.chosen))disc(h.facing===picker.facing?active:handles,h.x,h.z,2.4,12,0);
  mesh(handles,0x153044,.95,7);mesh(active,0xffed99,1,8);
 },pick(ray,picker){if(!picker)return false;const plane=new THREE.Plane(new THREE.Vector3(0,1,0),-boardY),hit=ray.ray.intersectPlane(plane,new THREE.Vector3());return !!hit&&applyJumpPick(picker,pickJumpWorld(picker,hit.x,hit.z));},dispose(){clear();boardScene.remove(group);}};
}
