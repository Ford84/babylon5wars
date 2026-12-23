// Experience is based on recorded participation and reviewed assessment facts.
// This module does not resolve battles or infer missing assessments.
import {validateGrandTacticalRecords} from './grand-campaign-tactical-records.mjs';
import {recordGrandAdministration,validateGrandAdministration} from './grand-campaign-administration.mjs';
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg);};
const key=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(x);
export function grandBattleExperiencePlan(s,linkId,c,assessments){
 const t=validateGrandTacticalRecords(s);validateGrandAdministration(s);
 const l=t.links.find(x=>x.id===linkId);
 check(l?.status==='settled'&&Array.isArray(l.crewRoster)&&c?.id===l.campaignId&&
  c.status==='completed'&&c.revision===l.finalRevision&&Array.isArray(assessments),
  'Settled campaign and reviewed crew roster required');
 const expected=[];
 for(const b of [...c.battleLinks].sort((a,z)=>a.pulse-z.pulse||a.gameId.localeCompare(z.gameId))){
  check(b.status==='resolved'&&l.result.battles.some(x=>x.gameId===b.gameId&&x.revision===b.battleRevision),
   'Battle result does not match settlement');
  for(const r of l.crewRoster){
   const participation=b.unitMap.find(m=>m.campaignUnitId===r.tacticalUnitId);
   if(!participation)continue;
   check(participation.ownerId===r.ownerId,'Changed crew assignment needs reviewed reconciliation');
   expected.push({gameId:b.gameId,revision:b.battleRevision,crewId:r.crewId,
    won:b.winner!==null&&b.winner===r.ownerId});
  }
 }
 check(assessments.length===expected.length,'Complete assessment set required');
 const seen=new Set();
 return expected.map(e=>{
  const a=assessments.find(x=>x.gameId===e.gameId&&x.crewId===e.crewId);
  const k=JSON.stringify([e.gameId,e.crewId]);
  check(a&&!seen.has(k)&&key(a.authorityRef)&&typeof a.enemyOutclassed==='boolean'&&
   typeof a.outclassed==='boolean'&&!(a.enemyOutclassed&&a.outclassed)&&typeof a.defendedRefugees==='boolean'&&
   [0,1,2,3].includes(a.valorRoll)&&[0,1,2,3].includes(a.crippledRoll),'Invalid battle assessment');
  seen.add(k);
  return {...e,assessmentRef:a.authorityRef,enemyOutclassed:a.enemyOutclassed,outclassed:a.outclassed,
   defendedRefugees:a.defendedRefugees,valorRoll:a.valorRoll,crippledRoll:a.crippledRoll};
 });
}
export function applyGrandBattleExperience(s,linkId,plan,receipts){
 let n=s;
 check(plan.length===receipts.length,'Invalid experience receipts');
 for(let i=0;i<plan.length;i++){
  const p=plan[i],r=receipts[i];
  n=recordGrandAdministration(n,{id:r.id,type:'battle-experience',authorityRef:r.authorityRef,
   crewId:p.crewId,won:p.won,enemyOutclassed:p.enemyOutclassed,outclassed:p.outclassed,
   defendedRefugees:p.defendedRefugees,valorRoll:p.valorRoll,crippledRoll:p.crippledRoll,
   evidence:{linkId,gameId:p.gameId,revision:p.revision,assessmentRef:p.assessmentRef}});
 }
 if(n===s)return s;
 n.revision=s.revision+1;return n;
}
