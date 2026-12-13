// Presentation only. Reuse the authoritative arming forecast and readiness checks.
export function chargeDisplay(overview,readiness){
 const rows=[...overview.rows].sort((a,b)=>a.turns-b.turns);
 const maximum=Math.max(0,...rows.map(o=>o.turns));
 const charged=overview.known?Math.max(0,...rows.map(o=>o.charged??0)):null;
 return {maximum,charged,rows:rows.map(o=>{
  const r=overview.known?readiness(o):null;
  const ready=!!(o.ready&&r?.ready);
  let status;
  if(!overview.known)status='Arming History Unavailable';
  else if(!overview.powered)status='Offline';
  else if(ready)status='Ready';
  else if(o.substituted)status='Consecutive Fire Uses One-Turn Option';
  else if(o.earliest>0&&o.charged<o.turns)status='Turn '+o.earliest;
  else status=r?.reasons?.length?r.reasons.join(' · '):'Not Ready';
  return {...o,ready,status};
 })};
}
