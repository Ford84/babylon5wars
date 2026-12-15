import {check,id,integer,record,copy} from './campaign-state.mjs';
import {refreshContacts} from './campaign-intelligence.mjs';
const exact=(o,keys)=>check(record(o)&&Object.keys(o).every(k=>keys.includes(k)),'Invalid economy field');
const bound=(n,min,max)=>check(integer(n,min)&&n<=max,'Invalid economy number');
const slot=(s,a)=>a===s.ownerId?'alpha':'beta';
const same=(a,b)=>a?.systemId===b?.systemId&&a?.hexId===b?.hexId;
const balance=(s,a)=>s.resources.find(x=>x.id===a);
const yard=(s,q)=>s.definition.facilities.find(f=>f.id===q.facilityId);
const active=q=>q.kind==='construction'&&q.status==='building';
const sorted=xs=>[...xs].sort((a,b)=>a.id.localeCompare(b.id));
const purchaseKeys=['catalogId','fighterFlights','fighterAmmo','combatFlyers','boarding','missileLoadout','hangarConversions','fleetService','firstOneEra','baseRotation','satelliteControl'];
const ownUnits=(s,a)=>s.units.filter(u=>u.ownerId===a);
const usable=(s,f)=>!s.taskForces.some(x=>x.ownerId!== (f.slot==='alpha'?s.ownerId:s.participants.find(p=>p.id!==s.ownerId).id)&&x.location.kind==='system'&&same(x.location,f));
const event=(s,a,message)=>s.journal.push({type:'campaign-economy',audience:[a],message});
export function validateEconomyDefinition(input,systems,routes){
 exact(input,['income','construction','convoys']);
 check(Array.isArray(input.income)&&input.income.length===2&&new Set(input.income.map(x=>x.slot)).size===2,'Specify income for both sides');
 for(const x of input.income){exact(x,['slot','ep']);check(['alpha','beta'].includes(x.slot),'Invalid income side');bound(x.ep,0,1000000);}
 check(Array.isArray(input.construction)&&input.construction.length<=40,'Invalid construction profiles');
 const classes=new Set();
 for(const x of input.construction){exact(x,['class','pulses','limit','costPercent']);check(id(x.class)&&!classes.has(x.class),'Duplicate or invalid hull class');classes.add(x.class);bound(x.pulses,1,1000);bound(x.limit,1,17);bound(x.costPercent,1,1000);}
 check(Array.isArray(input.convoys)&&input.convoys.length<=40,'Invalid convoy routes');
 const ids=new Set();
 for(const r of input.convoys){
  exact(r,['id','slot','cp','stops']);check(id(r.id)&&!ids.has(r.id)&&['alpha','beta'].includes(r.slot),'Invalid convoy route');ids.add(r.id);bound(r.cp,1,1000000);
  check(Array.isArray(r.stops)&&r.stops.length>=2&&r.stops.length<=100,'Invalid convoy stops');
  let last=null;
  for(const l of r.stops){
   exact(l,['systemId','hexId']);const h=systems.find(s=>s.id===l.systemId)?.hexes.find(h=>h.id===l.hexId);check(h,'Unknown convoy hex');
   if(last){if(last.systemId===l.systemId){const q=h.q-last.h.q,d=h.r-last.h.r;check(Math.max(Math.abs(q),Math.abs(d),Math.abs(q+d))===1,'Convoy stops must be adjacent');}else check(routes.some(x=>[x.from,x.to].includes(last.systemId)&&[x.from,x.to].includes(l.systemId)),'Convoy jump must follow a connected route');}
   last={systemId:l.systemId,h};
  }
  check(!same(r.stops[0],r.stops.at(-1)),'Convoy endpoints must differ');
 }
 return copy(input);
}
export function exampleEconomyDefinition(){return {income:[{slot:'alpha',ep:100},{slot:'beta',ep:100}],construction:[{class:'heavy_combat',pulses:5,limit:2,costPercent:100},{class:'capital',pulses:10,limit:1,costPercent:100}],convoys:[{id:'west-trade',slot:'alpha',cp:50,stops:[{systemId:'west',hexId:'h-0-2'},{systemId:'west',hexId:'h-1-2'},{systemId:'west',hexId:'h-2-2'}]},{id:'east-trade',slot:'beta',cp:50,stops:[{systemId:'east',hexId:'h-4-2'},{systemId:'east',hexId:'h-3-2'},{systemId:'east',hexId:'h-2-2'}]}]};}
// Reused by future logistics transactions; callers still enforce ownership and rule costs.
export function spendCampaignResources(s,actor,ep,cp){const b=balance(s,actor);check(b,'Unknown resource owner');spend(b,ep,cp);}
function spend(b,ep,cp){check(integer(ep)&&integer(cp)&&b.ep>=ep&&b.cp>=cp,'Insufficient economic or commerce points');b.ep-=ep;b.cp-=cp;}
function costToDate(total,progress,duration){return Math.floor(total*progress/duration);}
function routeFor(s,f){return s.definition.economy?.convoys.find(r=>r.id===f.convoy?.routeId&&r.slot===slot(s,f.ownerId));}
function buildProfile(s,p,rules,actor){
 if(p?.kind==='fighter'){
  check(typeof rules.fighterPurchase==='function','Independent fighter production unavailable');const v=rules.fighterPurchase(s,actor,p),profile=s.definition.economy.construction.find(x=>x.class==='fighter');check(profile,'Scenario has no fighter production profile');bound(v.combatPoints,1,100000);
  return {purchase:copy(p),catalogId:v.catalogId,dataRevision:v.dataRevision,shipClass:'fighter',unitKind:'fighter',combatPoints:v.combatPoints,cost:Math.ceil(v.combatPoints*profile.costPercent/100),duration:profile.pulses,limit:profile.limit};
 }
 exact(p,purchaseKeys);check(id(p.catalogId),'Choose a reviewed hull');
 const list=rules.validate([p],s,actor);check(list.length===1&&list[0].catalogId===p.catalogId,'Invalid production purchase');const purchase=list[0],h=rules.lookup(purchase.catalogId);
 const side=s.definition.sides.find(x=>x.slot===slot(s,actor));
 check(h?.selectable&&h.automaticCombatReady&&(side.faction===null||h.faction===side.faction),'Unavailable hull or wrong faction');
 const profile=s.definition.economy.construction.find(x=>x.class===h.class);check(profile,'Hull size is not available for construction');
 const points=rules.points(purchase);bound(points,1,100000);
 return {purchase:copy(purchase),catalogId:h.id,dataRevision:h.dataRevision??null,shipClass:h.class,combatPoints:points,cost:Math.ceil(points*profile.costPercent/100),duration:profile.pulses,limit:profile.limit};
}
export function reduceEconomy(s,c,actor,rules){
 check(s.status==='active'&&s.definition.economy&&s.economy&&s.economy.settledPulse===s.pulse&&s.setup?.consent?.some(x=>x.id===actor&&x.accepted),'Economy not available');
 check(!s.movement?.locked.includes(actor)&&!s.orders.some(o=>o.ownerId===actor),'Complete economy commands before submitting movement orders');
 const b=balance(s,actor);
 if(c.type==='build'){
  exact(c,['type','queueId','facilityId','purchase','cp']);
  check(id(c.queueId)&&c.queueId.length<=80,'Invalid construction ID');const queueId='build-'+slot(s,actor)+'-'+c.queueId;
  check(!s.queues.some(q=>q.id===queueId),'Construction ID already used');
  const f=s.definition.facilities.find(f=>f.id===c.facilityId&&f.slot===slot(s,actor));check(f&&f.productionCapacity>0&&usable(s,f),'Production facility unavailable');
  const {limit,...p}=buildProfile(s,c.purchase,rules,actor);bound(c.cp??0,0,p.cost);
  const pending=s.queues.filter(q=>q.ownerId===actor&&active(q));
  check(pending.filter(q=>q.facilityId===f.id).length<f.productionCapacity,'Facility production capacity reached');
  check(pending.filter(q=>q.shipClass===p.shipClass).length<limit,'Hull-size construction limit reached');
  const cp=c.cp??0,ep=p.cost-cp,upfront=s.definition.payment==='upfront';
  if(upfront)spend(b,ep,cp);
  s.queues.push({id:queueId,kind:'construction',ownerId:actor,facilityId:f.id,...p,epCost:ep,cpCost:cp,paidEP:upfront?ep:0,paidCP:upfront?cp:0,progress:0,startedPulse:s.pulse,status:'building'});
  event(s,actor,'Construction ordered: '+p.catalogId);return;
 }
 if(c.type==='cancel-build'){
  exact(c,['type','queueId']);const q=s.queues.find(q=>q.id===c.queueId&&q.ownerId===actor&&active(q));check(q,'Construction not found');q.status='cancelled';event(s,actor,'Construction cancelled; spent points not refunded');return;
 }
 if(c.type==='deploy-reinforcement'){
  exact(c,['type','queueId']);const q=s.queues.find(q=>q.id===c.queueId&&q.ownerId===actor&&q.kind==='construction'&&q.status==='ready');check(q,'Completed construction not found');
  const f=yard(s,q);check(f&&usable(s,f),'Production facility unavailable');
  const fighter=q.unitKind==='fighter',h=fighter?rules.fighterPurchase(s,actor,q.purchase):rules.lookup(q.catalogId);check(fighter?h.dataRevision===q.dataRevision&&h.combatPoints===q.combatPoints:h?.selectable&&h.automaticCombatReady&&(h.dataRevision??null)===q.dataRevision,'Hull revision unavailable');
  const u=fighter?rules.newFighter(s,actor,q.purchase,q.id+'-fighter',q.id+'-fleet'):{id:q.id+'-ship',ownerId:actor,taskForceId:q.id+'-fleet',catalogId:q.catalogId,kind:'ship',condition:{initial:true},purchase:copy(q.purchase),combatPoints:q.combatPoints,dataRevision:q.dataRevision};
  check(ownUnits(s,actor).filter(x=>x.kind===u.kind).length<17&&!s.units.some(x=>x.id===u.id)&&!s.taskForces.some(x=>x.id===u.taskForceId),'Reinforcement limit reached');
  const candidate=copy(s);candidate.units.push(u);candidate.taskForces.push({id:u.taskForceId,ownerId:actor,...(fighter?{fighterOnly:true}:rules.stationaryHull?.(q.catalogId)?{stationaryOnly:true}:{}),location:{kind:'system',systemId:f.systemId,hexId:f.hexId},mission:'combat'});
  // Reuse the actual fleet legality validator on the receiving side only.
  if(fighter)rules.validateFighters(candidate,actor,ownUnits(candidate,actor).filter(x=>x.kind==='fighter').map(x=>x.purchase));else rules.validate(ownUnits(candidate,actor).filter(x=>x.kind==='ship').map(x=>x.purchase),candidate,actor);
  s.taskForces.push({id:u.taskForceId,ownerId:actor,...(fighter?{fighterOnly:true}:{}),location:{kind:'system',systemId:f.systemId,hexId:f.hexId},mission:'combat'});
  s.units.push(u);q.status='deployed';q.unitId=u.id;q.deployedPulse=s.pulse;
  refreshContacts(s,rules);event(s,actor,'Reinforcement deployed: '+q.catalogId);return;
 }
 if(c.type==='assign-convoy'||c.type==='clear-convoy'){
  exact(c,c.type==='assign-convoy'?['type','taskForceId','routeId']:['type','taskForceId']);
  const f=s.taskForces.find(f=>f.id===c.taskForceId&&f.ownerId===actor);check(f&&!f.retreat&&f.location.kind==='system','Fleet unavailable');
  if(c.type==='clear-convoy'){delete f.convoy;return;}
  const r=s.definition.economy.convoys.find(r=>r.id===c.routeId&&r.slot===slot(s,actor));check(s.definition.missions&&r&&same(f.location,r.stops[0]),'Start convoy at its designated origin');
  check(s.units.some(u=>u.taskForceId===f.id&&rules.movementCapability(u).commerce),'Convoy requires commerce vessel');
  f.convoy={routeId:r.id,index:0,completed:false};return;
 }
 throw new RangeError('Unknown economy command');
}
// Validate only the next predefined leg(s); do not allow arbitrary detours or
// credit for waiting. A mis-scattered convoy must be reassigned at origin.
export function validateConvoyOrder(s,f,o){
 if(!s.definition.economy||o.mission!=='convoy')return;
 const r=routeFor(s,f),c=f.convoy;check(r&&c&&!c.completed,'Assign a predefined convoy route');
 if(f.location.kind==='transit')return;
 check(same(f.location,r.stops[c.index]),'Convoy is off its designated route');
 const next=r.stops[c.index+1];check(next,'Convoy already arrived');
 if(o.jump){const jump=s.routes.find(x=>x.id===o.jump.routeId);check(next.systemId!==f.location.systemId&&jump&&[jump.from,jump.to].includes(next.systemId)&&[jump.from,jump.to].includes(f.location.systemId)&&o.jump.destinationHexId===next.hexId,'Convoy must follow designated jump');}
 else for(const [i,h] of (o.path??[]).entries()){const l=r.stops[c.index+i+1];check(l&&l.systemId===f.location.systemId&&l.hexId===h,'Convoy must follow designated hexes');}
}
export function advanceConvoy(s,f){
 if(!s.definition.economy||!f.convoy)return;
 if(f.mission!=='convoy'){delete f.convoy;return;}
 if(f.location.kind==='transit')return;
 const r=routeFor(s,f),c=f.convoy;if(!r||c.completed)return;
 if(same(f.location,r.stops[c.index]))return;
 if(!same(f.location,r.stops[c.index+1])){delete f.convoy;event(s,f.ownerId,'Convoy interrupted: route lost');return;}
 c.index++;if(c.index===r.stops.length-1)c.completed=true;
}
export function settleEconomyPulse(s,rules){
 if(!s.definition.economy||!s.economy||s.status!=='active'||s.economy.settledPulse===s.pulse)return;
 check(s.economy.settledPulse===s.pulse-1,'Economy pulse sequence mismatch');
 for(const b of s.resources){const income=s.definition.economy.income.find(x=>x.slot===slot(s,b.id));b.ep+=income.ep;check(integer(b.ep),'Economic balance overflow');}
 for(const f of sorted(s.taskForces)){
  if(!f.convoy?.completed)continue;
  const r=routeFor(s,f);
  if(r&&!f.retreat&&f.mission==='convoy'&&s.units.some(u=>u.taskForceId===f.id&&rules.movementCapability(u).commerce)){
   const b=balance(s,f.ownerId);b.cp+=r.cp;check(integer(b.cp),'Commerce balance overflow');event(s,f.ownerId,'Convoy completed: '+r.cp+' CP');
  }
  delete f.convoy;
 }
 for(const q of sorted(s.queues.filter(active))){
  if(!usable(s,yard(s,q)))continue;
  const b=balance(s,q.ownerId),n=q.progress+1;
  const ep=s.definition.payment==='upfront'?0:costToDate(q.epCost,n,q.duration)-q.paidEP;
  const cp=s.definition.payment==='upfront'?0:costToDate(q.cpCost,n,q.duration)-q.paidCP;
  if(b.ep<ep||b.cp<cp)continue;
  spend(b,ep,cp);q.paidEP+=ep;q.paidCP+=cp;q.progress=n;
  if(n===q.duration){q.status='ready';q.completedPulse=s.pulse;event(s,q.ownerId,'Construction complete: '+q.catalogId);}
 }
 s.economy.settledPulse=s.pulse;
}
