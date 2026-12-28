import {InstancedMesh,Matrix4,Vector3} from 'three';

const standard='raider-delta-v-v2-2e-rpp';
const double='raider-double-v-v1-2e-rpp';
const supported=new Set([standard,'raider-delta-v-beam-v2-2e-rpp',double]);

// Work only with the current player's battle projection. A missing flight is
// not evidence of a launch. Reserve assigned bays before placing split flights.
export function deckInventory(docks,flights,previous=new Map()){
 const occupied=new Map(),deployed=new Set(),pending=[];
 for(const f of [...flights].sort((a,b)=>String(a.id).localeCompare(String(b.id)))){
  if(!supported.has(f.flightType))continue;
  for(const x of f.fighters??[]){
   if(x.destroyed||x.droppedOut)continue;
   const id=f.id+':'+x.slot;
   if(f.status==='deployed')deployed.add(id);
   if(f.status==='aboard')pending.push({id,type:f.flightType,bay:f.hangarBayId,slot:x.slot});
  }
 }
 function place(c,choices){
  const first=choices.findIndex(d=>!occupied.has(d));
  if(first===-1)return false;
  const preferred=choices[c.slot-1];
  occupied.set(preferred&&!occupied.has(preferred)?preferred:choices[first],c);
  return true;
 }
 const overflow=pending.filter(c=>!place(c,docks.filter(d=>d.userData.systemId===c.bay)));
 // Keep unassigned survivors on their prior berths when a neighbouring flight launches.
 const remaining=new Map(overflow.map(c=>[c.id,c]));
 for(const [dock,old] of previous){
  const c=remaining.get(old.id);
  if(c&&!c.bay&&!occupied.has(dock)){occupied.set(dock,c);remaining.delete(c.id);}
 }
 for(const c of remaining.values()){
  if(!c.bay)place(c,docks);
  else if(['rail_4','rail_5'].includes(c.bay))place(c,docks.filter(d=>['rail_4','rail_5'].includes(d.userData.systemId)));
 }
 return {occupied,deployed};
}

// The loader leases the same Delta geometry and material as the flight viewer.
// Only the instance buffer belongs to the individual carrier.
export function mountDeck(root){
 const template=root.getObjectByName('RaiderTemplate');
 if(!template)return null;
 const docks=template.parent.children.filter(o=>/^Dock_\d+$/.test(o.name))
  .sort((a,b)=>a.userData.berth-b.userData.berth);
 const batch=new InstancedMesh(template.geometry,template.material,docks.length*2);
 batch.name='External fighters';
 batch.count=0;
 batch.frustumCulled=false;
 template.parent.add(batch);
 template.removeFromParent();
 const upper=new Matrix4().makeTranslation(0,0,.95/.53);
 const lower=new Matrix4().makeRotationY(Math.PI).setPosition(0,0,.237/.53);
 const matrix=new Matrix4(),radial=new Vector3();
 let state=null;
 const moves=new Map();
 function write(d,type,t=0){
  matrix.compose(d.position,d.quaternion,d.scale);
  if(t){
   radial.set(d.position.x,0,d.position.z).normalize().multiplyScalar(t*12+t*t*24);
   radial.y=-78*t*t;
   matrix.setPosition(radial.add(d.position));
   matrix.scale(radial.setScalar(Math.min(1,(1-t)*3)));
  }
  if(type===double){
   batch.setMatrixAt(batch.count++,matrix.clone().multiply(upper));
   batch.setMatrixAt(batch.count++,matrix.multiply(lower));
  }else batch.setMatrixAt(batch.count++,matrix);
 }
 function paint(now,instant){
  batch.count=0;
  for(const d of docks){
   const move=moves.get(d);
   if(move){
    const t=instant?1:Math.min(1,Math.max(0,(now-move.start)/move.duration));
    if(t<1){write(d,move.type,move.out?t:1-t);continue;}
    moves.delete(d);
   }
   if(state.occupied.has(d))write(d,state.occupied.get(d).type);
  }
  batch.instanceMatrix.needsUpdate=true;
  batch.boundingSphere=null;
 }
 return {
  batch,
  preview(){state={occupied:new Map(docks.map(d=>[d,{type:standard}]))};paint(0,true);},
  sync(flights,now,mode){
   const next=deckInventory(docks,flights,state?.occupied);
   for(const d of docks){
    const before=state?.occupied.get(d),after=next.occupied.get(d);
    if(before?.id===after?.id){
     const move=moves.get(d);
     if(move?.out&&!next.deployed.has(move.id))moves.delete(d);
     continue;
    }
    moves.delete(d);
    const out=before&&!after&&next.deployed.has(before.id);
    const incoming=after&&!before&&state?.deployed.has(after.id);
    if(out||incoming)moves.set(d,{...(before??after),out,start:now,duration:mode==='fast' ? .38 : .85});
   }
   state=next;
   paint(now,mode==='instant');
  },
  get active(){return moves.size>0;},
  tick(now,instant){if(moves.size)paint(now,instant);},
  dispose(){moves.clear();batch.removeFromParent();batch.dispose();}
 };
}
