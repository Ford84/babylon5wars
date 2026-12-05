// Stable unit identity: reconcile visible models without recreating a WebGL renderer.
export function reconcileSceneUnits(instances,layout,{describe,create,update,remove}){
 const live=new Set();
 layout.forEach((entry,i)=>{
  const id=entry.unit.id??i,descriptor=describe(entry.unit);
  if(live.has(id))throw Error('Duplicate tactical unit ID: '+id);
  live.add(id);
  let current=instances.get(id);
  if(current&&(current.key!==descriptor.key||current.asset!==descriptor.asset)){
   remove(current);instances.delete(id);current=undefined;
  }
  if(!current){
   current={...create(entry,descriptor,id),key:descriptor.key,asset:descriptor.asset};
   instances.set(id,current);
  }
  update(current,entry,id);
 });
 for(const [id,current] of instances)if(!live.has(id)){remove(current);instances.delete(id);}
}
export function clearSceneUnits(instances,remove){
 for(const current of instances.values())remove(current);
 instances.clear();
}
