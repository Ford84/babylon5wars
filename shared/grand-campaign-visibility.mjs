// Audience access controls for administrative records and map disclosure.
// This module does not generate observations or determine what a sensor sees.
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg);};
const key=s=>typeof s==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,47}$/.test(s);
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const text=(s,max)=>typeof s==='string'&&s.trim().length>0&&s.length<=max;
const empire=(s,id)=>s.empires.some(e=>e.id===id);
const system=(s,id)=>s.systems.some(x=>x.id===id);
function audience(s,a){
 check(a&&['public','restricted'].includes(a.mode)&&Array.isArray(a.empires)&&
  a.empires.every(e=>empire(s,e))&&new Set(a.empires).size===a.empires.length&&
  (a.mode==='restricted'||a.empires.length===0),'Invalid audience');
}
export function validateGrandVisibility(s){
 const v=s.visibility;
 check(v&&v.version===1&&Array.isArray(v.systems)&&Array.isArray(v.notices)&&Array.isArray(v.receipts),'Invalid visibility state');
 const systems=new Set(),notices=new Set(),receipts=new Set(),turn=s.economy?.turn??0;
 for(const p of v.systems){
  check(system(s,p.systemId)&&!systems.has(p.systemId),'Invalid system policy');audience(s,p.audience);systems.add(p.systemId);
 }
 for(const n of v.notices){
  check(key(n.id)&&!notices.has(n.id)&&text(n.title,120)&&text(n.body,4000)&&nat(n.turn)&&n.turn<=turn,'Invalid notice');
  audience(s,n.audience);notices.add(n.id);
 }
 for(const r of v.receipts){
  check(key(r.id)&&!receipts.has(r.id)&&typeof r.fingerprint==='string'&&nat(r.turn)&&r.turn<=turn,'Invalid visibility receipt');receipts.add(r.id);
 }
 return v;
}
export function initialiseGrandVisibility(s){
 check(!s.visibility,'Visibility already initialised');
 const n=structuredClone(s);n.visibility={version:1,systems:[],notices:[],receipts:[]};
 validateGrandVisibility(n);return n;
}
// Legacy scenarios retain their public map. Restricted systems are visible to
// their current owner and explicitly listed empires.
export function knownGrandSystems(s,empireId){
 if(!empire(s,empireId))return new Set();
 const policies=new Map((s.visibility?.systems??[]).map(p=>[p.systemId,p.audience]));
 const controlled=new Set((s.colonies?.bodies??[]).filter(b=>b.controllerEmpireId===empireId).map(b=>b.id));
 return new Set(s.systems.filter(x=>{
  const a=policies.get(x.id);
  return x.ownerEmpireId===empireId||x.bodies.some(b=>controlled.has(b.id))||!a||a.mode==='public'||a.empires.includes(empireId);
 }).map(x=>x.id));
}
export function grandVisibilityView(s,empireId){
 if(!s.visibility)return null;
 const v=validateGrandVisibility(s);
 return structuredClone({version:v.version,notices:v.notices.filter(n=>n.audience.mode==='public'||n.audience.empires.includes(empireId))
  .map(({audience:_,...n})=>n)});
}
// Trusted scenario administration only. No player may grant themselves access.
export function applyGrandVisibilityRuling(s,cmd){
 const v=validateGrandVisibility(s);
 check(cmd&&key(cmd.id)&&['system-policy','publish-notice','notice-audience'].includes(cmd.type),'Invalid visibility ruling');
 let payload;
 if(cmd.type==='system-policy'){check(system(s,cmd.systemId),'Unknown system');audience(s,cmd.audience);payload=[cmd.systemId,cmd.audience.mode,[...cmd.audience.empires].sort()];}
 else if(cmd.type==='publish-notice'){check(key(cmd.noticeId)&&text(cmd.title,120)&&text(cmd.body,4000),'Invalid notice');audience(s,cmd.audience);payload=[cmd.noticeId,cmd.title,cmd.body,cmd.audience.mode,[...cmd.audience.empires].sort()];}
 else {check(key(cmd.noticeId),'Invalid notice');audience(s,cmd.audience);payload=[cmd.noticeId,cmd.audience.mode,[...cmd.audience.empires].sort()];}
 const fp=JSON.stringify([cmd.type,...payload]),prior=v.receipts.find(r=>r.id===cmd.id);
 if(prior){check(prior.fingerprint===fp,'Visibility ruling ID reused');return s;}
 const n=structuredClone(s),nv=n.visibility,a={mode:cmd.audience.mode,empires:[...cmd.audience.empires].sort()};
 if(cmd.type==='system-policy'){
  nv.systems=nv.systems.filter(p=>p.systemId!==cmd.systemId);nv.systems.push({systemId:cmd.systemId,audience:a});
 }else if(cmd.type==='publish-notice'){
  check(!nv.notices.some(x=>x.id===cmd.noticeId),'Notice ID reused');
  nv.notices.push({id:cmd.noticeId,title:cmd.title,body:cmd.body,turn:s.economy?.turn??0,audience:a});
 }else{
  const notice=nv.notices.find(x=>x.id===cmd.noticeId);check(notice,'Unknown notice');notice.audience=a;
 }
 nv.receipts.push({id:cmd.id,fingerprint:fp,turn:s.economy?.turn??0});n.revision=s.revision+1;
 validateGrandVisibility(n);return n;
}
// Filter only public-map fields. Owner-scoped records are projected by their
// own modules, and retain historical references already known to the owner.
export function filterGrandMapViews(s,empireId,geography,diplomacy){
 const known=knownGrandSystems(s,empireId);
 if(geography){
  geography=structuredClone(geography);
  geography.systems=geography.systems.filter(x=>known.has(x.id));
  geography.homeSystems=geography.homeSystems.filter(id=>known.has(id));
  geography.gates=geography.gates.filter(g=>known.has(g.systemId));
  const gates=new Set(geography.gates.map(g=>g.id));
  geography.lanes=geography.lanes.filter(l=>gates.has(l.a)&&gates.has(l.b));
  // Unknown coordinates must not reveal a restricted system's position.
 }
 if(diplomacy){
  diplomacy=structuredClone(diplomacy);
  diplomacy.travelTimes=diplomacy.travelTimes.filter(t=>known.has(t.from)&&known.has(t.to));
 }
 return {systems:s.systems.filter(x=>known.has(x.id)),geography,diplomacy};
}
