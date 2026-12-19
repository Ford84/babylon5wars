// Strategic cleanup of a settled, single-battle field. Asset recovery and
// ownership remain separate adjudications.
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg);};
const key=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,100}$/.test(x);
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const link=(s,id)=>s.tacticalRecords?.links.find(l=>l.id===id);
function evidence(s,j){
 const l=link(s,j.linkId);
 check(l?.status==='settled'&&l.finalRevision===j.sourceRevision&&l.result?.battles.length===1&&
  l.result.battles[0].gameId===j.gameId&&l.result.battles[0].revision===j.battleRevision,
  'Single settled battlefield evidence required');
 const wrecks=l.result.outcomes.filter(o=>o.disposition==='abandoned');
 check(wrecks.length>0&&j.derelicts.length===wrecks.length&&
  wrecks.every(o=>j.derelicts.some(d=>d.unitId===o.unitId)),'Complete derelict inventory required');
 return l;
}
export function validateGrandBattlefieldCleanup(s){
 const c=s.battlefieldCleanup;
 check(c?.version===1&&nat(c.turn)&&c.turn===s.economy?.turn&&Array.isArray(c.jobs)&&
  Array.isArray(c.receipts),'Invalid battlefield cleanup');
 const ids=new Set(),games=new Set(),receipts=new Set();
 for(const j of c.jobs){
  check(key(j.id)&&!ids.has(j.id)&&key(j.gameId)&&!games.has(j.gameId)&&
   s.empires.some(e=>e.id===j.empireId)&&key(j.authorityRef)&&nat(j.startTurn)&&
   nat(j.dueTurn)&&j.startTurn<=c.turn&&Array.isArray(j.derelicts)&&
   new Set(j.derelicts.map(d=>d.unitId)).size===j.derelicts.length&&
   j.derelicts.every(d=>key(d.unitId)&&nat(d.combatPoints)&&key(d.evidenceRef))&&
   ['working','completed'].includes(j.status),'Invalid cleanup job');
  const total=j.derelicts.reduce((n,d)=>n+d.combatPoints,0);
  check(nat(total)&&j.dueTurn===j.startTurn+1+Math.floor(total/4000)&&
   (j.status==='completed'?c.turn>=j.dueTurn:c.turn<j.dueTurn),'Invalid cleanup timing');
  const l=evidence(s,j);
  check(l.result.outcomes.some(o=>o.empireId===j.empireId),'Cleanup operator outside battlefield');
  ids.add(j.id);games.add(j.gameId);
 }
 for(const r of c.receipts){
  check(key(r.id)&&!receipts.has(r.id)&&typeof r.fingerprint==='string','Invalid cleanup receipt');
  receipts.add(r.id);
 }
 return c;
}
// Trusted adjudicator only. Combat-point values must come from reviewed
// scenario evidence. Player requests cannot supply this inventory.
export function scheduleGrandBattlefieldCleanup(s,command){
 const x=command;
 check(x&&key(x.id)&&key(x.jobId)&&key(x.authorityRef)&&key(x.linkId)&&key(x.empireId)&&
  Array.isArray(x.derelicts),'Invalid cleanup order');
 const c=s.battlefieldCleanup?validateGrandBattlefieldCleanup(s):{version:1,turn:s.economy.turn,jobs:[],receipts:[]};
 const fp=JSON.stringify(x),prior=c.receipts.find(r=>r.id===x.id);
 if(prior){check(prior.fingerprint===fp,'Cleanup command ID reused');return s;}
 const l=link(s,x.linkId),b=l?.result?.battles?.[0];
 check(l?.status==='settled'&&l.result.battles.length===1&&b&&
  !c.jobs.some(j=>j.id===x.jobId||j.gameId===b.gameId)&&
  x.derelicts.every(d=>key(d.unitId)&&nat(d.combatPoints)&&key(d.evidenceRef)),
  'Battlefield already scheduled or evidence unavailable');
 const total=x.derelicts.reduce((n,d)=>n+d.combatPoints,0);
 check(nat(total),'Cleanup value overflow');
 const n=structuredClone(s);n.battlefieldCleanup??=structuredClone(c);
 n.battlefieldCleanup.jobs.push({id:x.jobId,linkId:l.id,sourceRevision:l.finalRevision,
  gameId:b.gameId,battleRevision:b.revision,empireId:x.empireId,authorityRef:x.authorityRef,
  derelicts:structuredClone(x.derelicts),startTurn:c.turn,dueTurn:c.turn+1+Math.floor(total/4000),status:'working'});
 n.battlefieldCleanup.receipts.push({id:x.id,fingerprint:fp});n.revision=s.revision+1;
 validateGrandBattlefieldCleanup(n);return n;
}
export function advanceGrandBattlefieldCleanup(s,turn){
 const c=s.battlefieldCleanup;
 check(c?.version===1&&turn===s.economy.turn&&turn===c.turn+1,'Cleanup turns must be consecutive');
 const n=structuredClone(s);
 for(const j of n.battlefieldCleanup.jobs)if(j.status==='working'&&turn>=j.dueTurn)j.status='completed';
 n.battlefieldCleanup.turn=turn;validateGrandBattlefieldCleanup(n);return n;
}
export function grandBattlefieldCleanupView(s,empireId){
 if(!s.battlefieldCleanup)return null;
 return {turn:s.battlefieldCleanup.turn,jobs:validateGrandBattlefieldCleanup(s).jobs
  .filter(j=>j.empireId===empireId).map(({id,status,dueTurn})=>({id,status,dueTurn}))};
}
