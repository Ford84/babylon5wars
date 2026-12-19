// Administrative records only. Eligibility and awards are trusted external rulings.
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg);};
const key=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(x);
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const empire=(s,id)=>s.empires.some(e=>e.id===id);
const unit=(s,id)=>s.tacticalRecords?.units.find(u=>u.id===id);
const bump=(n,s)=>{n.revision=s.revision+1;return n;};
export function initialiseGrandAdministration(s){
 check(!s.administration,'Administration already initialised');
 return {...structuredClone(s),administration:{version:1,crews:[],cases:[],receipts:[]}};
}
export function validateGrandAdministration(s){
 const a=s.administration;
 check(a?.version===1&&['crews','cases','receipts'].every(k=>Array.isArray(a[k])),'Invalid administration');
 const crews=new Set(),cases=new Set(),receipts=new Set();
 for(const c of a.crews){
  check(key(c.id)&&!crews.has(c.id)&&empire(s,c.empireId)&&nat(c.experience)&&
   (c.experienceDenominator===undefined||nat(c.experienceDenominator)&&c.experienceDenominator>0)&&
   (c.lifetimeEarned===undefined||nat(c.lifetimeEarned))&&
   (c.profile===undefined||c.profile===null||['ship','fighter'].includes(c.profile))&&
   (c.expertAwards===undefined||Array.isArray(c.expertAwards)&&c.expertAwards.every((x,i)=>
    x.ordinal===i+1&&nat(x.roll)&&x.roll>0&&x.roll<=(c.profile==='ship'?10:8)&&key(x.authorityRef))&&
    (c.expertAwards.length===0||['ship','fighter'].includes(c.profile))&&
    c.expertAwards.length<=Math.min(c.profile==='ship'?10:4,Math.floor((c.lifetimeEarned??0)/1000))&&
    (c.profile!=='ship'||new Set(c.expertAwards.map(x=>x.roll)).size===c.expertAwards.length))&&
   (c.unitId===null||unit(s,c.unitId)?.crewId===c.id),'Invalid crew record');
  crews.add(c.id);
 }
 for(const c of a.cases){
  check(key(c.id)&&!cases.has(c.id)&&empire(s,c.empireId)&&unit(s,c.unitId)&&
   ['restoration','conversion','salvage'].includes(c.kind)&&['open','closed','void'].includes(c.status)&&
   key(c.authorityRef)&&(c.status==='open'?c.decisionRef===null:key(c.decisionRef)),'Invalid case record');
  cases.add(c.id);
 }
 for(const r of a.receipts){
  check(key(r.id)&&!receipts.has(r.id)&&typeof r.fingerprint==='string','Invalid administrative receipt');
  receipts.add(r.id);
 }
 return a;
}
function prior(a,id,fp){
 check(key(id),'Invalid receipt ID');
 const r=a.receipts.find(x=>x.id===id);
 if(r)check(r.fingerprint===fp,'Administrative receipt ID reused');
 return !!r;
}
function save(n,id,fingerprint,awardKey=null){n.administration.receipts.push({id,fingerprint,awardKey});}
function gcd(a,b){return b===0?a:gcd(b,a%b);}
function setExperience(c,n,d){
 check(nat(n)&&nat(d)&&d>0,'Experience exceeds exact range');
 const g=gcd(n,d);c.experience=n/g;c.experienceDenominator=d/g;
}
export function grandCrewGrade(c){
 const d=c.experienceDenominator??1;
 return c.experience>=5000*d?'ultra-elite':c.experience>=2500*d?'elite':'standard';
}
function addExperience(c,points){
 const d=c.experienceDenominator??1;
 check(Number.isSafeInteger(points),'Invalid experience adjustment');
 setExperience(c,Math.max(0,c.experience+points*d),d);
}
// Trusted records carry an external authority reference. No player-supplied awards.
export function recordGrandAdministration(s,r){
 const a=validateGrandAdministration(s);
 check(r&&key(r.id)&&key(r.authorityRef),'Invalid administrative ruling');
 const fp=JSON.stringify(r);
 if(prior(a,r.id,fp))return s;
 const n=structuredClone(s),d=n.administration;
 const awardKey=['experience','battle-experience'].includes(r.type)?JSON.stringify([r.authorityRef,r.crewId]):null;
 if(awardKey)check(!a.receipts.some(x=>x.awardKey===awardKey),'Experience source already recorded');
 if(r.type==='crew'){
  check(key(r.crewId)&&empire(s,r.empireId)&&!d.crews.some(c=>c.id===r.crewId)&&
   (r.unitId===null||unit(s,r.unitId)?.empireId===r.empireId&&unit(s,r.unitId)?.crewId===r.crewId),
   'Invalid crew registration');
  check(r.profile===undefined||['ship','fighter'].includes(r.profile),'Invalid crew profile');
  d.crews.push({id:r.crewId,empireId:r.empireId,unitId:r.unitId,experience:0,
   lifetimeEarned:0,profile:r.profile??null,expertAwards:[]});
 }else if(r.type==='experience'){
  const c=d.crews.find(x=>x.id===r.crewId);
  check(c&&nat(r.points)&&r.points>0&&Number.isSafeInteger(c.experience+r.points),'Invalid experience award');
  addExperience(c,r.points);
  if(c.lifetimeEarned!==undefined){check(nat(c.lifetimeEarned+r.points),'Experience exceeds exact range');c.lifetimeEarned+=r.points;}
 }else if(r.type==='battle-experience'){
  const c=d.crews.find(x=>x.id===r.crewId);
  check(c&&typeof r.won==='boolean'&&typeof r.enemyOutclassed==='boolean'&&
   typeof r.outclassed==='boolean'&&typeof r.defendedRefugees==='boolean'&&
   [0,1,2,3].includes(r.valorRoll)&&[0,1,2,3].includes(r.crippledRoll),
   'Invalid adjudicated experience facts');
  const base=100+(r.won?100:0)+100*r.valorRoll;
  const multiplier=(r.outclassed?2:1)*(r.defendedRefugees?2:1);
  const earned=r.enemyOutclassed?0:base*multiplier;
  addExperience(c,earned-100*r.crippledRoll);
  if(c.lifetimeEarned!==undefined){check(nat(c.lifetimeEarned+earned),'Experience exceeds exact range');c.lifetimeEarned+=earned;}
 }else if(r.type==='crew-profile'){
  const c=d.crews.find(x=>x.id===r.crewId);
  check(c&&!c.profile&&['ship','fighter'].includes(r.profile),'Invalid crew profile');
  c.profile=r.profile;
 }else if(r.type==='experience-history'){
  const c=d.crews.find(x=>x.id===r.crewId);
  check(c&&c.lifetimeEarned===undefined&&nat(r.lifetimeEarned)&&Array.isArray(r.expertAwards),
   'Invalid reviewed experience history');
  c.lifetimeEarned=r.lifetimeEarned;c.expertAwards=structuredClone(r.expertAwards);
 }else if(r.type==='expert-roll'){
  const c=d.crews.find(x=>x.id===r.crewId),awards=c?.expertAwards;
  check(c&&['ship','fighter'].includes(c.profile)&&nat(c.lifetimeEarned)&&Array.isArray(awards)&&
   awards.length<Math.min(c.profile==='ship'?10:4,Math.floor(c.lifetimeEarned/1000))&&
   nat(r.roll)&&r.roll>0&&r.roll<=(c.profile==='ship'?10:8)&&
   (c.profile!=='ship'||!awards.some(x=>x.roll===r.roll)),'Invalid expert roll or no entitlement');
  awards.push({ordinal:awards.length+1,roll:r.roll,authorityRef:r.authorityRef});
 }else if(r.type==='crew-transfer'){
  const c=d.crews.find(x=>x.id===r.crewId),from=unit(n,c?.unitId),to=unit(n,r.unitId);
  check(c&&from&&to&&from.id!==to.id&&from.status==='available'&&to.status==='available'&&
   to.empireId===c.empireId&&to.crewId===null&&['variant','other'].includes(r.relation),
   'Invalid crew reassignment');
  from.crewId=null;to.crewId=c.id;c.unitId=to.id;
  if(r.relation==='other')setExperience(c,c.experience,(c.experienceDenominator??1)*2);
 }else if(r.type==='case-open'){
  check(key(r.caseId)&&!d.cases.some(c=>c.id===r.caseId)&&
   unit(s,r.unitId)?.empireId===r.empireId&&!['linked','disposed'].includes(unit(s,r.unitId)?.status)&&['restoration','conversion','salvage'].includes(r.kind)&&
   !d.cases.some(c=>c.unitId===r.unitId&&c.status==='open'),'Invalid case opening');
  d.cases.push({id:r.caseId,unitId:r.unitId,empireId:r.empireId,kind:r.kind,status:'open',
   authorityRef:r.authorityRef,decisionRef:null});
 }else if(r.type==='case-close'){
  const c=d.cases.find(x=>x.id===r.caseId);
  check(c?.status==='open'&&!['linked','disposed'].includes(unit(s,c.unitId)?.status)&&['closed','void'].includes(r.status),'Invalid case decision');
  c.status=r.status;c.decisionRef=r.authorityRef;
 }else throw new RangeError('Unknown administrative ruling');
 save(n,r.id,fp,awardKey);bump(n,s);validateGrandAdministration(n);return n;
}
export function grandAdministrationView(s,empireId){
 if(!s.administration)return null;
 const a=validateGrandAdministration(s);
 return structuredClone({crews:a.crews.filter(c=>c.empireId===empireId).map(c=>({...c,grade:grandCrewGrade(c)})),cases:a.cases.filter(c=>c.empireId===empireId)});
}
