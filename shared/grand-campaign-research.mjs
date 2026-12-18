import {validateGrandEconomy,chargeGrandResource} from './grand-campaign-economy.mjs';
import {scaleGrandUnits} from './grand-campaign-colony-rules.mjs';
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg);};
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const key=s=>typeof s==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,47}$/.test(s);
const empire=(s,id)=>s.empires.some(e=>e.id===id);
const system=(s,id)=>s.systems.find(x=>x.id===id);
const pair=(a,b)=>[a,b].sort().join(':');
const bump=(n,s)=>{n.revision=s.revision+1;return n;};
export const grandResearchProfile=()=>({creditsPerPoint:30,pointsPerYear:100,centerOre:500,centerCredits:1500,centerTurns:4,centerMaintenance:50});
export function exampleGrandResearch(){
 return {seed:1370429,empires:[{id:'alpha',year:2200},{id:'beta',year:2200}],
  catalogue:[{id:'example-alpha-entry',empireId:'alpha',firstYear:2201},{id:'example-beta-entry',empireId:'beta',firstYear:2202}]};
}
export function validateGrandResearch(s){
 validateGrandEconomy(s);
 const r=s.research;
 check(r&&r.version===1&&nat(r.turn)&&r.turn<=s.economy.turn&&Number.isInteger(r.rng)&&r.rng>0&&r.rng<=0xffffffff&&
  ['empires','catalogue','centers','joints','ledger','receipts'].every(k=>Array.isArray(r[k])),'Invalid research');
 const empires=new Set(),catalogue=new Set(),centers=new Set(),joints=new Set(),activePairs=new Set(),entries=new Set(),receipts=new Set();
 for(const e of r.empires){
  check(empire(s,e.id)&&!empires.has(e.id)&&nat(e.year)&&nat(e.points)&&e.points<100,'Invalid research profile');empires.add(e.id);
 }
 check(empires.size===s.empires.length,'Missing research profile');
 for(const e of r.catalogue){
  const k=e.empireId+':'+e.id;
  check(key(e.id)&&empire(s,e.empireId)&&nat(e.firstYear)&&!catalogue.has(k),'Invalid availability entry');catalogue.add(k);
 }
 for(const c of r.centers){
  check(key(c.id)&&!centers.has(c.id)&&empire(s,c.empireId)&&system(s,c.systemId)&&nat(c.readyTurn)&&
   ['building','active'].includes(c.status)&&(c.status==='active'?c.readyTurn===0:c.readyTurn>r.turn),'Invalid research centre');centers.add(c.id);
 }
 for(const j of r.joints){
  check(key(j.id)&&!joints.has(j.id)&&Array.isArray(j.empires)&&j.empires.length===2&&j.empires[0]!==j.empires[1]&&j.empires.every(x=>empire(s,x))&&
   nat(j.ratifiedTurn)&&j.ratifiedTurn<=r.turn&&(j.endedTurn===null||nat(j.endedTurn)&&j.endedTurn>=j.ratifiedTurn&&j.endedTurn<=r.turn),'Invalid joint research');
  if(j.endedTurn===null){const p=pair(...j.empires);check(!activePairs.has(p),'Duplicate joint research');activePairs.add(p);}
  joints.add(j.id);
 }
 for(const l of r.ledger){
  check(typeof l.id==='string'&&!entries.has(l.id)&&empire(s,l.empireId)&&nat(l.turn)&&l.turn<=r.turn&&
   ['purchase','center','joint'].includes(l.kind)&&nat(l.points)&&nat(l.yearBefore)&&nat(l.yearAfter)&&l.yearAfter>=l.yearBefore&&
   nat(l.pointsBefore)&&l.pointsBefore<100&&nat(l.pointsAfter)&&l.pointsAfter<100&&
   (l.yearAfter-l.yearBefore)*100+l.pointsAfter-l.pointsBefore===l.points,'Invalid research ledger');entries.add(l.id);
 }
 for(const c of r.receipts){
  check(key(c.id)&&!receipts.has(c.id)&&empire(s,c.empireId)&&typeof c.fingerprint==='string'&&nat(c.turn)&&c.turn<=r.turn,'Invalid research receipt');receipts.add(c.id);
 }
 return r;
}
export function initialiseGrandResearch(s,definition){
 validateGrandEconomy(s);
 check(!s.research&&definition&&Number.isInteger(definition.seed)&&definition.seed>0&&definition.seed<=0xffffffff&&
  Array.isArray(definition.empires)&&Array.isArray(definition.catalogue),'Research definition required');
 const n=structuredClone(s);
 n.research={version:1,turn:s.economy.turn,rng:definition.seed,empires:definition.empires.map(e=>({id:e.id,year:e.year,points:0})),
  catalogue:structuredClone(definition.catalogue),centers:[],joints:[],ledger:[],receipts:[]};
 validateGrandResearch(n);return n;
}
function ready(s){
 const r=validateGrandResearch(s);
 check(s.members.every(m=>m.status==='accepted')&&r.turn===s.economy.turn,'Research boundary unavailable');return r;
}
function grant(n,empireId,points,kind,id){
 check(nat(points)&&points>0,'Invalid research points');
 const e=n.research.empires.find(x=>x.id===empireId);check(e,'Unknown empire');
 const total=e.points+points;check(nat(total)&&nat(e.year+Math.floor(total/100)),'Research overflow');
 const yearBefore=e.year,pointsBefore=e.points;
 e.year+=Math.floor(total/100);e.points=total%100;
 n.research.ledger.push({id,empireId,turn:n.research.turn,kind,points,yearBefore,yearAfter:e.year,pointsBefore,pointsAfter:e.points});
}
function pay(s,id,empireId,resource,amount,source){
 check(nat(amount)&&Number.isSafeInteger(amount*100),'Research cost overflow');
 return chargeGrandResource(s,{id,empireId,resource,exact100:amount*100,source});
}
export function grandResearchAvailable(s,empireId,entryId){
 const r=validateGrandResearch(s),e=r.empires.find(x=>x.id===empireId),item=r.catalogue.find(x=>x.empireId===empireId&&x.id===entryId);
 return !!(e&&item&&e.year>=item.firstYear);
}
// Production adapters must call this at acceptance and completion when an
// item is governed by a scenario research catalogue.
export function requireGrandResearchAvailable(s,empireId,entryId){
 check(grandResearchAvailable(s,empireId,entryId),'Research entry unavailable');
 return true;
}
export function grandResearchCommand(s,empireId,cmd){
 const r=ready(s);
 check(empire(s,empireId)&&cmd&&key(cmd.id)&&['buy','build-center','withdraw-joint'].includes(cmd.type),'Invalid research command');
 const fp=JSON.stringify([cmd.type,cmd.points??null,cmd.centerId??null,cmd.systemId??null,cmd.jointId??null]);
 const prior=r.receipts.find(x=>x.id===cmd.id);
 if(prior){check(prior.empireId===empireId&&prior.fingerprint===fp,'Research command ID reused');return s;}
 let n;
 if(cmd.type==='buy'){
  check(nat(cmd.points)&&cmd.points>0&&Number.isSafeInteger(cmd.points*30),'Invalid research purchase');
  n=structuredClone(pay(s,'research_buy_'+cmd.id,empireId,'credits',cmd.points*30,'research purchase '+cmd.id));
  grant(n,empireId,cmd.points,'purchase','buy:'+cmd.id);
 }else if(cmd.type==='build-center'){
  check(key(cmd.centerId)&&!r.centers.some(c=>c.id===cmd.centerId)&&system(s,cmd.systemId)?.ownerEmpireId===empireId,'Invalid research centre location');
  n=structuredClone(pay(s,'research_build_'+cmd.id+'_ore',empireId,'ore',500,'research centre '+cmd.id));
  n=pay(n,'research_build_'+cmd.id+'_credits',empireId,'credits',1500,'research centre '+cmd.id);
  n.research.centers.push({id:cmd.centerId,empireId,systemId:cmd.systemId,status:'building',readyTurn:r.turn+4});
 }else{
  const joint=r.joints.find(j=>j.id===cmd.jointId&&j.empires.includes(empireId)&&j.endedTurn===null);
  check(joint,'Joint research unavailable');n=structuredClone(s);
  n.research.joints.find(j=>j.id===joint.id).endedTurn=r.turn;
 }
 n.research.receipts.push({id:cmd.id,empireId,fingerprint:fp,turn:r.turn});
 bump(n,s);validateGrandResearch(n);return n;
}
// Called only after bilateral diplomatic consent and the non-war check.
export function ratifyGrandResearch(s,{id,empires}){
 const r=ready(s);
 check(key(id)&&Array.isArray(empires)&&empires.length===2&&empires[0]!==empires[1]&&empires.every(e=>empire(s,e)),'Invalid research agreement');
 const prior=r.joints.find(j=>j.id===id);
 if(prior){check(pair(...prior.empires)===pair(...empires),'Research agreement ID reused');return s;}
 check(!r.joints.some(j=>j.endedTurn===null&&pair(...j.empires)===pair(...empires)),'Joint research already active');
 const n=structuredClone(s);
 n.research.joints.push({id,empires:[...empires].sort(),ratifiedTurn:r.turn,endedTurn:null});
 bump(n,s);validateGrandResearch(n);return n;
}
function roll(r,sides){
 const limit=Math.floor(0x100000000/sides)*sides;
 do{let x=r.rng;x^=x<<13;x^=x>>>17;x^=x<<5;r.rng=x>>>0;}while(r.rng>=limit);
 return r.rng%sides+1;
}
export function advanceGrandResearch(s,turn){
 const r=validateGrandResearch(s);
 check(nat(turn)&&turn>0&&turn===s.economy.turn,'Resolve economic upkeep first');
 if(turn===r.turn)return s;
 check(turn===r.turn+1,'Research turns must be consecutive');
 let n=structuredClone(s);n.research.turn=turn;
 for(const original of [...n.research.centers].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0)){
  const c=n.research.centers.find(x=>x.id===original.id);
  if(c.status==='building'&&c.readyTurn<=turn){c.status='active';c.readyTurn=0;}
  if(c.status!=='active'||system(n,c.systemId)?.ownerEmpireId!==c.empireId)continue;
  const a=n.economy.accounts.find(x=>x.empireId===c.empireId);
  if(a.balance.maintenance<50)continue;
  n=pay(n,'research_maint_'+turn+'_'+c.id,c.empireId,'maintenance',50,'research centre upkeep '+c.id);
  const points=scaleGrandUnits(n,c.empireId,c.id,'research',roll(n.research,6));
  if(points)grant(n,c.empireId,points,'center','center:'+turn+':'+c.id);
 }
 for(const j of [...n.research.joints].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0)){
  if(turn<=j.ratifiedTurn||(j.endedTurn!==null&&turn>=j.endedTurn)||
   n.diplomacy?.wars.some(w=>pair(...w.empires)===pair(...j.empires)))continue;
  for(const id of [...j.empires].sort())grant(n,id,roll(n.research,3),'joint','joint:'+turn+':'+j.id+':'+id);
 }
 bump(n,s);validateGrandResearch(n);return n;
}
export function grandResearchView(s,empireId){
 if(!s.research)return null;
 const r=validateGrandResearch(s),e=r.empires.find(x=>x.id===empireId);if(!e)return null;
 return structuredClone({version:r.version,turn:r.turn,profile:e,
  catalogue:r.catalogue.filter(x=>x.empireId===empireId).map(x=>({...x,available:e.year>=x.firstYear})),
  centers:r.centers.filter(x=>x.empireId===empireId),joints:r.joints.filter(x=>x.empires.includes(empireId)),
  ledger:r.ledger.filter(x=>x.empireId===empireId),receipts:r.receipts.filter(x=>x.empireId===empireId).map(({fingerprint,...x})=>x)});
}
