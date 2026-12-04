// Presentation-only allocation planner. Server options and applySelfRepair remain authoritative.
const key=(source,kind,id)=>JSON.stringify([source,kind,id]);
export function repairRows(option){
 return (option?.systems??[]).flatMap(s=>[
  ...s.targets.map(t=>({key:key(s.systemId,'boxes',t.systemId),repairSystemId:s.systemId,kind:'boxes',targetId:t.systemId,systemId:t.systemId,limit:t.boxes,available:s.available})),
  ...s.criticals.map(t=>({key:key(s.systemId,'critical',t.id),repairSystemId:s.systemId,kind:'critical',targetId:t.id,systemId:t.systemId,limit:t.remaining,available:s.available,label:t.label,paid:t.paid,cost:t.cost,turn:t.turn}))
 ]);
}
export function repairPlan(option,draft={}){
 const rows=repairRows(option),byKey=new Map(rows.map(r=>[r.key,r])),sources=new Map((option?.systems??[]).map(s=>[s.systemId,s.available]));
 const sourceUsed={},targetUsed={},allocations=[];
 let valid=true;
 for(const [k,n] of Object.entries(draft)){
  if(n===0)continue;
  const row=byKey.get(k);if(!row||!Number.isSafeInteger(n)||n<0){valid=false;continue;}
  const target=JSON.stringify([row.kind,row.targetId]);
  sourceUsed[row.repairSystemId]=(sourceUsed[row.repairSystemId]??0)+n;
  targetUsed[target]=(targetUsed[target]??0)+n;
  if(sourceUsed[row.repairSystemId]>sources.get(row.repairSystemId)||targetUsed[target]>row.limit)valid=false;
  allocations.push(row.kind==='boxes'?{repairSystemId:row.repairSystemId,systemId:row.targetId,boxes:n}:{repairSystemId:row.repairSystemId,criticalId:row.targetId,points:n});
 }
 const planned=Object.values(sourceUsed).reduce((a,b)=>a+b,0);
 return {valid,allocations,planned,sourceUsed,rows:rows.map(r=>{const amount=draft[r.key]??0;const total=targetUsed[JSON.stringify([r.kind,r.targetId])]??0;return {...r,amount,max:Math.max(0,Math.min(r.available-(sourceUsed[r.repairSystemId]??0)+amount,r.limit-total+amount))};})};
}
export function adjustRepairDraft(option,draft,rowKey,delta){
 const plan=repairPlan(option,draft),row=plan.rows.find(r=>r.key===rowKey);
 if(!plan.valid||!row||!Number.isSafeInteger(delta))return draft;
 const n=Math.max(0,Math.min(row.max,row.amount+delta));
 if(n===row.amount)return draft;
 const next={...draft};if(n)next[rowKey]=n;else delete next[rowKey];return next;
}
export function repairTrackState(option,draft,sourceId,systemId,index,marked){
 const plan=repairPlan(option,draft);
 const row=plan.rows.find(r=>r.kind==='boxes'&&r.repairSystemId===sourceId&&r.targetId===systemId);
 const planned=plan.valid?plan.rows.filter(r=>r.kind==='boxes'&&r.targetId===systemId).reduce((n,r)=>n+r.amount,0):0;
 return {key:row?.key,canAdd:plan.valid&&!!row&&row.amount<row.max,preview:planned>0&&index>=marked-planned};
}
