// Local draft for the separate structure-only repair step.
const key=t=>JSON.stringify([t.targetUnitId,t.systemId??null,t.slot??null]);
export function structureRepairPlan(option,draft={}){
 const rows=option.systems.flatMap(s=>s.targets.map(t=>({...t,repairSystemId:s.systemId,available:s.available,sourceLabel:s.label,key:JSON.stringify([s.systemId,key(t)]),targetKey:key(t)})));
 const sourceUsed={},targetUsed={},allocations=[];let valid=true;
 for(const [k,n] of Object.entries(draft)){
  if(n===0)continue;
  const r=rows.find(r=>r.key===k);
  if(!r||!Number.isSafeInteger(n)||n<0){valid=false;continue;}
  sourceUsed[r.repairSystemId]=(sourceUsed[r.repairSystemId]??0)+n;targetUsed[r.targetKey]=(targetUsed[r.targetKey]??0)+n;
  if(sourceUsed[r.repairSystemId]>r.available||targetUsed[r.targetKey]>r.boxes)valid=false;
  allocations.push({repairSystemId:r.repairSystemId,targetUnitId:r.targetUnitId,...(r.systemId!==undefined?{systemId:r.systemId}:{}),...(r.slot!==undefined?{slot:r.slot}:{}),boxes:n});
 }
 return {valid,allocations,rows:rows.map(r=>({...r,amount:draft[r.key]??0,max:Math.max(0,Math.min(r.available-(sourceUsed[r.repairSystemId]??0)+(draft[r.key]??0),r.boxes-(targetUsed[r.targetKey]??0)+(draft[r.key]??0)))}))};
}
