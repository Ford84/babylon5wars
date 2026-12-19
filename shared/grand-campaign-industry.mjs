import {validateGrandEconomy,chargeGrandResource} from './grand-campaign-economy.mjs';

// Chapter 14.3.1 and 14.3.4. Values are strategic turns and whole resources.
const profiles = Object.freeze({
 small:{rate:100,maintenance:1,ore:25,credits:50,turns:1},
 medium:{rate:200,maintenance:5,ore:50,credits:100,turns:2},
 large:{rate:300,maintenance:10,ore:150,credits:250,turns:3}
});
const sizes=['small','medium','large'];
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg);};
const key=s=>typeof s==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(s);
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const bump=(next,state)=>{next.revision=state.revision+1;return next;};
export function grandFactoryProfile(size){
 check(sizes.includes(size),'Unknown factory size');return {...profiles[size]};
}
// Only source-defined factory construction is enabled. Other production
// categories require their own authoritative catalogue and eligibility rules.
export function exampleGrandIndustry(){
 return {facilities:[
  {id:'west-large',empireId:'alpha',systemId:'west',size:'large'},
  {id:'east-medium',empireId:'beta',systemId:'east',size:'medium'}
 ]};
}
export function validateGrandIndustry(state){
 validateGrandEconomy(state);
 const i=state.industry;
 check(i&&i.version===1&&nat(i.turn)&&i.turn<=state.economy.turn&&Array.isArray(i.facilities)&&Array.isArray(i.jobs)&&Array.isArray(i.receipts),'Invalid industry');
 const empires=new Set(state.empires.map(e=>e.id)),systems=new Set(state.systems.map(s=>s.id));
 const facilities=new Map();
 for(const f of i.facilities){
  check(key(f.id)&&!facilities.has(f.id)&&empires.has(f.empireId)&&systems.has(f.systemId)&&sizes.includes(f.size)&&
   ['active','closed','closing','opening'].includes(f.status)&&nat(f.remaining)&&
   (['active','closed'].includes(f.status)?f.remaining===0:f.remaining>0),'Invalid facility');
  facilities.set(f.id,f);
 }
 const jobs=new Set(),outputs=new Set();
 for(const j of i.jobs){
  check(key(j.id)&&!jobs.has(j.id)&&facilities.has(j.facilityId)&&empires.has(j.empireId)&&systems.has(j.systemId)&&
   sizes.includes(j.size)&&key(j.outputId)&&!outputs.has(j.outputId)&&nat(j.remaining)&&j.remaining<=profiles[j.size].turns&&
   ['queued','working','complete','cancelled'].includes(j.status)&&
   (j.status==='complete'?j.remaining===0&&facilities.has(j.outputId):j.remaining>0),'Invalid production job');
  jobs.add(j.id);outputs.add(j.outputId);
 }
 const receipts=new Set();
 for(const r of i.receipts){
  check(key(r.id)&&!receipts.has(r.id)&&empires.has(r.empireId)&&typeof r.fingerprint==='string'&&nat(r.turn)&&r.turn<=state.economy.turn,'Invalid industry receipt');
  receipts.add(r.id);
 }
 return i;
}
export function initialiseGrandIndustry(state,definition){
 validateGrandEconomy(state);
 check(!state.industry&&definition&&Array.isArray(definition.facilities),'Industry definition required');
 const next=structuredClone(state);
 next.industry={version:1,turn:state.economy.turn,facilities:definition.facilities.map(f=>({...f,status:'active',remaining:0})),jobs:[],receipts:[]};
 validateGrandIndustry(next);return next;
}
function owned(state,empireId,facilityId){
 const f=state.industry.facilities.find(x=>x.id===facilityId);
 check(f&&f.empireId===empireId&&state.systems.some(s=>s.id===f.systemId&&s.ownerEmpireId===empireId),'Facility unavailable');
 return f;
}
function replay(i,id,empireId,fingerprint){
 const r=i.receipts.find(x=>x.id===id);
 if(r)check(r.empireId===empireId&&r.fingerprint===fingerprint,'Industry command ID reused');
 return !!r;
}
export function placeGrandFactoryOrder(state,empireId,order){
 const i=validateGrandIndustry(state);
 check(state.members.every(m=>m.status==='accepted'),'Invitation pending');
 check(order&&key(order.id)&&key(order.facilityId)&&key(order.outputId)&&sizes.includes(order.size)&&key(order.systemId),'Invalid factory order');
 const fingerprint=JSON.stringify(['build',order.facilityId,order.outputId,order.size,order.systemId]);
 if(replay(i,order.id,empireId,fingerprint))return state;
 const f=owned(state,empireId,order.facilityId);
 check(f.status==='active'&&((f.size==='medium'&&order.size==='small')||(f.size==='large'&&order.size==='medium')),'Factory cannot build this size');
 check(state.systems.some(s=>s.id===order.systemId&&s.ownerEmpireId===empireId),'Invalid destination');
 check(!i.facilities.some(x=>x.id===order.outputId)&&!i.jobs.some(x=>x.outputId===order.outputId),'Output ID already reserved');
 const p=profiles[order.size];
 let next=state;
 for(const resource of ['ore','credits']){
  next=chargeGrandResource(next,{id:'ind_'+order.id+'_'+resource,empireId,resource,exact100:p[resource]*100,source:'factory construction '+order.id});
 }
 next=structuredClone(next);
 next.industry.jobs.push({id:order.id,empireId,facilityId:f.id,systemId:order.systemId,outputId:order.outputId,size:order.size,remaining:p.turns,status:'queued'});
 next.industry.receipts.push({id:order.id,empireId,fingerprint,turn:state.economy.turn});
 bump(next,state);validateGrandIndustry(next);return next;
}
export function changeGrandFactoryStatus(state,empireId,command){
 const i=validateGrandIndustry(state);
 check(state.members.every(m=>m.status==='accepted'),'Invitation pending');
 check(command&&key(command.id)&&key(command.facilityId)&&['close','open'].includes(command.action),'Invalid facility command');
 const fingerprint=JSON.stringify([command.action,command.facilityId]);
 if(replay(i,command.id,empireId,fingerprint))return state;
 const next=structuredClone(state),f=owned(next,empireId,command.facilityId);
 if(command.action==='close'){
  check(f.status==='active'&&!i.jobs.some(j=>j.facilityId===f.id&&['queued','working'].includes(j.status)),'Facility busy or unavailable');
  f.status='closing';f.remaining=Math.max(1,Math.ceil(profiles[f.size].turns/2));
 }else{
  check(f.status==='closed','Facility is not closed');
  f.status='opening';f.remaining=f.size==='small'?1:2;
 }
 next.industry.receipts.push({id:command.id,empireId,fingerprint,turn:state.economy.turn});
 bump(next,state);validateGrandIndustry(next);return next;
}
// Invoke after economic upkeep for the same turn. Each facility processes
// one job at a time in insertion order. A maintenance shortage pauses work.
export function advanceGrandIndustry(state,turn){
 const i=validateGrandIndustry(state);
 check(state.members.every(m=>m.status==='accepted'),'Invitation pending');
 check(nat(turn)&&turn>0&&turn===state.economy.turn,'Resolve economic upkeep first');
 if(turn===i.turn)return state;
 check(turn===i.turn+1,'Industry turns must be consecutive');
 let next=structuredClone(state);
 const facilities=[...next.industry.facilities].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 for(const f of facilities){
  if(!next.systems.some(s=>s.id===f.systemId&&s.ownerEmpireId===f.empireId))continue;
  if(f.status==='closed')continue;
  const cost=profiles[f.size].maintenance;
  const account=next.economy.accounts.find(a=>a.empireId===f.empireId);
  if(account.balance.maintenance<cost)continue;
  next=chargeGrandResource(next,{id:'maint_'+turn+'_'+f.id,empireId:f.empireId,resource:'maintenance',exact100:cost*100,source:'factory upkeep '+f.id});
  // charge returns a new state, so reacquire references after each posting.
  const current=next.industry.facilities.find(x=>x.id===f.id);
  if(current.status==='closing'||current.status==='opening'){
   if(--current.remaining===0)current.status=current.status==='closing'?'closed':'active';
   continue;
  }
  const job=next.industry.jobs.find(j=>j.facilityId===f.id&&['queued','working'].includes(j.status));
  if(!job||job.empireId!==f.empireId||!next.systems.some(s=>s.id===job.systemId&&s.ownerEmpireId===job.empireId))continue;
  job.status='working';
  if(--job.remaining===0){
   job.status='complete';
   next.industry.facilities.push({id:job.outputId,empireId:job.empireId,systemId:job.systemId,size:job.size,status:'active',remaining:0});
  }
 }
 next.industry.turn=turn;bump(next,state);validateGrandIndustry(next);return next;
}
export function grandIndustryView(state,empireId){
 if(!state.industry)return null;
 const i=validateGrandIndustry(state);
 return structuredClone({version:i.version,turn:i.turn,facilities:i.facilities.filter(f=>f.empireId===empireId),
  jobs:i.jobs.filter(j=>j.empireId===empireId),receipts:i.receipts.filter(r=>r.empireId===empireId)});
}
