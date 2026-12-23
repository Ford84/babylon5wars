import {validateGrandEconomy,ratifyGrandTrade,endGrandTrade,exchangeGrandCargo} from './grand-campaign-economy.mjs';
import {validateGrandGeography} from './grand-campaign-geography.mjs';
import {ratifyGrandResearch} from './grand-campaign-research.mjs';
import {knownGrandSystems} from './grand-campaign-visibility.mjs';
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg);};
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const key=s=>typeof s==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,47}$/.test(s);
const bump=(n,s)=>{n.revision=s.revision+1;return n;};
const pair=(a,b)=>[a,b].sort().join(':');
const empire=(s,id)=>s.empires.some(e=>e.id===id);
const system=(s,id)=>s.systems.some(x=>x.id===id);
const other=(c,id)=>c.empires.find(x=>x!==id);
function contact(d,a,b){return d.contacts.find(c=>pair(...c.empires)===pair(a,b));}
function canTalk(d,a,b){return ['peaceful','resolved'].includes(contact(d,a,b)?.status);}
function ids(s,a,b){check(a!==b&&empire(s,a)&&empire(s,b),'Invalid empire pair');}
function receipt(d,id,actor,fp){
 const r=d.receipts.find(x=>x.id===id);
 if(r)check(r.actor===actor&&r.fingerprint===fp,'Diplomacy command ID reused');
 return !!r;
}
function cargoValid(m){
 return m&&Object.getPrototypeOf(m)===Object.prototype&&Object.keys(m).length>0&&
  Object.entries(m).every(([r,n])=>['credits','ore','haOre'].includes(r)&&nat(n)&&n>0&&Number.isSafeInteger(n*100));
}
function cargoTerms(m){return Object.fromEntries(['credits','ore','haOre'].filter(r=>m[r]).map(r=>[r,m[r]]));}
function record(d,id,actor,fp){d.receipts.push({id,actor,fingerprint:fp,turn:d.turn});}
export function exampleGrandDiplomacy(){
 return {empires:[{id:'alpha',homeSystemId:'west',temperament:'balanced'},{id:'beta',homeSystemId:'east',temperament:'balanced'}],neutralBases:[],travelTimes:[{from:'west',to:'east',turns:2},{from:'west',to:'frontier',turns:1},{from:'east',to:'frontier',turns:1}]};
}
export function validateGrandDiplomacy(s){
 validateGrandEconomy(s);validateGrandGeography(s);
 const d=s.diplomacy;
 check(d&&d.version===1&&nat(d.turn)&&d.turn<=s.economy.turn&&['empires','neutralBases','contacts','ambassadors','meetings','offers','receipts','news','wars','travelTimes'].every(k=>Array.isArray(d[k])),'Invalid diplomacy');
 const seen=new Set();
 for(const e of d.empires){
  check(empire(s,e.id)&&!seen.has(e.id)&&system(s,e.homeSystemId)&&['balanced','aggressive','pacifist'].includes(e.temperament),'Invalid diplomatic profile');seen.add(e.id);
 }
 check(seen.size===s.empires.length,'Missing diplomatic profile');
 const times=new Set();
 for(const t of d.travelTimes){
  check(system(s,t.from)&&system(s,t.to)&&t.from!==t.to&&nat(t.turns)&&t.turns>0&&!times.has(pair(t.from,t.to)),'Invalid travel time');
  times.add(pair(t.from,t.to));
 }
 const bases=new Set();
 for(const b of d.neutralBases){check(key(b.id)&&!bases.has(b.id)&&system(s,b.systemId),'Invalid neutral base');bases.add(b.id);}
 const pairs=new Set();
 for(const c of d.contacts){
  check(key(c.id)&&typeof c.fingerprint==='string'&&Array.isArray(c.empires)&&c.empires.length===2&&c.empires[0]!==c.empires[1]&&c.empires.every(x=>empire(s,x))&&
   ['peaceful','hostile-pending','resolved'].includes(c.status)&&nat(c.turn)&&c.turn<=d.turn&&Number.isInteger(c.roll)&&c.roll>=1&&c.roll<=10&&
   Number.isInteger(c.modifier)&&typeof c.communicationsProblem==='boolean'&&typeof c.bothExploring==='boolean'&&
   (c.status==='resolved'?typeof c.resolutionId==='string'&&key(c.resolutionId):c.resolutionId===null),'Invalid first contact');
  const p=pair(...c.empires);check(!pairs.has(p),'Duplicate contact');pairs.add(p);
 }
 const ambassadors=new Set();
 for(const a of d.ambassadors){
  check(empire(s,a.empireId)&&!ambassadors.has(a.empireId)&&system(s,a.systemId)&&typeof a.returnRequired==='boolean','Invalid ambassador');
  ambassadors.add(a.empireId);
  if(a.travel!==null)check(system(s,a.travel.to)&&a.travel.to!==a.systemId&&nat(a.travel.departTurn)&&a.travel.departTurn<=d.turn&&
   nat(a.travel.arrivalTurn)&&a.travel.arrivalTurn>d.turn&&key(a.travel.id),'Invalid ambassador travel');
 }
 check(ambassadors.size===s.empires.length,'Missing ambassador');
 const meetings=new Set(),busy=new Set();
 for(const m of d.meetings){
  check(key(m.id)&&!meetings.has(m.id)&&Array.isArray(m.empires)&&m.empires.length===2&&m.empires[0]!==m.empires[1]&&m.empires.every(x=>empire(s,x))&&
   system(s,m.systemId)&&(m.neutralBaseId===null||d.neutralBases.some(b=>b.id===m.neutralBaseId&&b.systemId===m.systemId))&&
   ['proposed','agreed','closed','declined'].includes(m.status),'Invalid meeting');
  if(m.status==='agreed')for(const e of m.empires){check(!busy.has(e),'Ambassador already booked');busy.add(e);}
  meetings.add(m.id);
 }
 const offers=new Set();
 for(const o of d.offers){
  check(key(o.id)&&!offers.has(o.id)&&meetings.has(o.meetingId)&&['trade','peace','cargo','research'].includes(o.kind)&&
   ['open','accepted','declined','void'].includes(o.status)&&empire(s,o.from)&&empire(s,o.to)&&o.from!==o.to&&key(o.treatyKey),'Invalid treaty offer');
  if(o.kind==='cargo'){
   check(cargoValid(o.give)&&cargoValid(o.receive)&&['pending','delivered'].includes(o.delivery)&&
    (o.delivery==='delivered'?key(o.deliveryId):o.deliveryId===null),'Invalid cargo offer');
  }
  const m=d.meetings.find(x=>x.id===o.meetingId);
  check(m.empires.includes(o.from)&&m.empires.includes(o.to),'Invalid treaty parties');offers.add(o.id);
 }
 const wars=new Set();
 for(const w of d.wars){
  check(Array.isArray(w.empires)&&w.empires.length===2&&w.empires[0]!==w.empires[1]&&w.empires.every(x=>empire(s,x))&&
   nat(w.turn)&&w.turn<=d.turn&&!wars.has(pair(...w.empires)),'Invalid war state');wars.add(pair(...w.empires));
 }
 const receipts=new Set();
 for(const r of d.receipts){check(key(r.id)&&!receipts.has(r.id)&&empire(s,r.actor)&&typeof r.fingerprint==='string'&&nat(r.turn)&&r.turn<=d.turn,'Invalid diplomacy receipt');receipts.add(r.id);}
 const news=new Set();
 for(const n of d.news){check(typeof n.id==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(n.id)&&!news.has(n.id)&&['trade','war','peace'].includes(n.kind)&&Array.isArray(n.empires)&&n.empires.length===2&&n.empires.every(x=>empire(s,x))&&nat(n.turn)&&n.turn<=d.turn,'Invalid diplomatic news');news.add(n.id);}
 return d;
}
export function initialiseGrandDiplomacy(s,definition){
 validateGrandEconomy(s);validateGrandGeography(s);
 check(!s.diplomacy&&definition&&Array.isArray(definition.empires)&&Array.isArray(definition.neutralBases)&&Array.isArray(definition.travelTimes),'Diplomatic definition required');
 const n=structuredClone(s),turn=s.economy.turn;
 n.diplomacy={version:1,turn,empires:structuredClone(definition.empires),neutralBases:structuredClone(definition.neutralBases),
  travelTimes:structuredClone(definition.travelTimes),contacts:[],wars:[],ambassadors:definition.empires.map(e=>({empireId:e.id,systemId:e.homeSystemId,travel:null,returnRequired:false})),
  meetings:[],offers:[],receipts:[],news:[]};
 validateGrandDiplomacy(n);return n;
}
function ready(s){
 const d=validateGrandDiplomacy(s);
 check(s.members.every(m=>m.status==='accepted')&&d.turn===s.economy.turn,'Diplomacy boundary unavailable');return d;
}
// Trusted first-contact adjudication supplies the recorded roll and circumstances.
export function resolveGrandFirstContact(s,cmd){
 const d=ready(s);check(cmd&&key(cmd.id)&&Array.isArray(cmd.empires)&&cmd.empires.length===2,'Invalid contact');
 const [a,b]=cmd.empires;ids(s,a,b);
 check(Number.isInteger(cmd.roll)&&cmd.roll>=1&&cmd.roll<=10&&typeof cmd.communicationsProblem==='boolean'&&typeof cmd.bothExploring==='boolean','Invalid contact roll');
 check(!d.contacts.some(c=>c.id===cmd.id&&pair(...c.empires)!==pair(a,b)),'Contact ID reused');
 const prior=contact(d,a,b),fp=JSON.stringify([cmd.id,[a,b].sort(),cmd.roll,cmd.communicationsProblem,cmd.bothExploring]);
 if(prior){check(prior.fingerprint===fp,'Contact already resolved');return s;}
 const n=structuredClone(s),nd=n.diplomacy;
 const mod=(cmd.communicationsProblem?1:0)-(cmd.bothExploring?1:0)+[a,b].reduce((v,id)=>{
  const t=d.empires.find(e=>e.id===id).temperament;return v+(t==='aggressive'?2:t==='pacifist'?-2:0);
 },0);
 nd.contacts.push({id:cmd.id,empires:[a,b].sort(),turn:d.turn,roll:cmd.roll,modifier:mod,communicationsProblem:cmd.communicationsProblem,
  bothExploring:cmd.bothExploring,status:cmd.roll+mod<=5?'peaceful':'hostile-pending',resolutionId:null,fingerprint:fp});
 bump(n,s);validateGrandDiplomacy(n);return n;
}
// The linked encounter adjudicator supplies an immutable completion reference.
export function settleGrandContact(s,{a,b,resolutionId}){
 const d=ready(s);ids(s,a,b);check(key(resolutionId),'Invalid contact resolution');
 const c=contact(d,a,b);check(c,'Unknown contact');
 if(c.status==='resolved'){check(c.resolutionId===resolutionId,'Resolution ID reused');return s;}
 check(c.status==='hostile-pending','Contact does not require resolution');
 const n=structuredClone(s),target=contact(n.diplomacy,a,b);target.status='resolved';target.resolutionId=resolutionId;
 bump(n,s);validateGrandDiplomacy(n);return n;
}
function ambassador(d,id){return d.ambassadors.find(a=>a.empireId===id);}
function meeting(d,id,actor){
 const m=d.meetings.find(x=>x.id===id&&x.empires.includes(actor));check(m,'Meeting unavailable');return m;
}
function present(d,m){return m.status==='agreed'&&m.empires.every(id=>{const a=ambassador(d,id);return !a.travel&&a.systemId===m.systemId;});}
function closeMeeting(d,m){
 m.status='closed';
 for(const o of d.offers)if(o.meetingId===m.id&&o.status==='open')o.status='void';
 if(m.neutralBaseId===null)for(const id of m.empires){
  const a=ambassador(d,id),home=d.empires.find(e=>e.id===id).homeSystemId;
  if(a.systemId!==home||a.travel)a.returnRequired=true;
 }
}
// Player commands carry intent only. Travel timing and contact rulings are internal.
export function grandDiplomacyCommand(s,actor,cmd){
 const d=ready(s);check(empire(s,actor)&&cmd&&key(cmd.id)&&['meeting','accept-meeting','close-meeting','offer','answer','war','travel'].includes(cmd.type),'Invalid diplomacy command');
 const fp=JSON.stringify([cmd.type,cmd.meetingId??null,cmd.other??null,cmd.systemId??null,cmd.neutralBaseId??null,cmd.kind??null,cmd.treatyKey??null,cmd.offerId??null,cmd.accept??null,cmd.to??null,cmd.give??null,cmd.receive??null]);
 if(cmd.type==='travel'){
  const prior=d.receipts.find(r=>r.id===cmd.id);
  if(prior){check(prior.actor===actor&&prior.fingerprint===JSON.stringify(['travel-request',cmd.to]),'Diplomacy command ID reused');return s;}
  check(knownGrandSystems(s,actor).has(cmd.to),'Invalid travel destination');
  const a=ambassador(d,actor),time=d.travelTimes.find(t=>pair(t.from,t.to)===pair(a.systemId,cmd.to));
  check(time,'No approved ambassador itinerary');
  const n=scheduleGrandAmbassadorTravel(s,actor,{id:cmd.id,to:cmd.to,arrivalTurn:d.turn+time.turns});
  n.diplomacy.receipts.find(r=>r.id===cmd.id).fingerprint=JSON.stringify(['travel-request',cmd.to]);
  return n;
 }
 if(receipt(d,cmd.id,actor,fp))return s;
 const n=structuredClone(s),nd=n.diplomacy;
 if(cmd.type==='meeting'){
  ids(s,actor,cmd.other);check(canTalk(d,actor,cmd.other)&&knownGrandSystems(s,actor).has(cmd.systemId)&&knownGrandSystems(s,cmd.other).has(cmd.systemId),'Diplomatic contact unavailable');
  const base=cmd.neutralBaseId??null;
  check(base===null||d.neutralBases.some(b=>b.id===base&&b.systemId===cmd.systemId),'Invalid meeting base');
  check(!d.meetings.some(m=>m.id===cmd.id),'Meeting ID reused');
  nd.meetings.push({id:cmd.id,empires:[actor,cmd.other],systemId:cmd.systemId,neutralBaseId:base,status:'proposed'});
 }else if(cmd.type==='accept-meeting'){
  const m=meeting(nd,cmd.meetingId,actor);
  check(m.status==='proposed'&&m.empires[1]===actor&&canTalk(d,...m.empires),'Meeting unavailable');
  check(!d.meetings.some(x=>x.status==='agreed'&&x.empires.some(e=>m.empires.includes(e)))&&
   m.empires.every(id=>!ambassador(d,id).returnRequired&&!ambassador(d,id).travel),'Ambassador unavailable');
  m.status='agreed';
 }else if(cmd.type==='close-meeting'){
  const m=meeting(nd,cmd.meetingId,actor);check(['proposed','agreed'].includes(m.status),'Meeting closed');
  if(m.status==='proposed')m.status='declined';else closeMeeting(nd,m);
 }else if(cmd.type==='offer'){
  const m=meeting(nd,cmd.meetingId,actor);
  check(present(d,m)&&canTalk(d,...m.empires)&&['trade','peace','cargo','research'].includes(cmd.kind)&&key(cmd.treatyKey),'Negotiations unavailable');
  const target=other(m,actor),war=d.wars.some(w=>pair(...w.empires)===pair(actor,target));
  check(cmd.kind==='peace'?war:!war,'Treaty incompatible with relationship');
  check(!d.offers.some(o=>o.id===cmd.id),'Offer ID reused');
  const offer={id:cmd.id,meetingId:m.id,from:actor,to:target,kind:cmd.kind,treatyKey:cmd.treatyKey,status:'open'};
  if(cmd.kind==='cargo'){
   check(cargoValid(cmd.give)&&cargoValid(cmd.receive),'Invalid cargo terms');
   Object.assign(offer,{give:cargoTerms(cmd.give),receive:cargoTerms(cmd.receive),delivery:'pending',deliveryId:null});
  }
  nd.offers.push(offer);
 }else if(cmd.type==='answer'){
  const o=nd.offers.find(x=>x.id===cmd.offerId&&x.to===actor);
  check(o&&o.status==='open'&&typeof cmd.accept==='boolean','Offer unavailable');
  const m=meeting(nd,o.meetingId,actor);
  check(present(d,m)&&canTalk(d,o.from,o.to),'Negotiations unavailable');
  if(!cmd.accept)o.status='declined';
  else{
   const war=nd.wars.find(w=>pair(...w.empires)===pair(o.from,o.to));
   check(o.kind==='peace'?!!war:!war,'Treaty incompatible with relationship');
   if(o.kind==='trade'){
    const agreement={id:o.id,treatyKey:o.treatyKey,empires:[o.from,o.to].sort(),ratifiedTurn:d.turn,endedTurn:null};
    const result=ratifyGrandTrade(n,agreement);
    n.economy=result.economy;
   }else if(o.kind==='research'){
    const result=ratifyGrandResearch(n,{id:o.id,empires:[o.from,o.to]});
    n.research=result.research;
   }else if(o.kind==='peace'){
    nd.wars=nd.wars.filter(w=>pair(...w.empires)!==pair(o.from,o.to));
    nd.news.push({id:'peace-'+cmd.id,kind:'peace',empires:[o.from,o.to].sort(),turn:d.turn});
   }
   o.status='accepted';o.acceptedTurn=d.turn;
  }
 }else{
  ids(s,actor,cmd.other);check(canTalk(d,actor,cmd.other),'Diplomatic contact unavailable');
  check(!d.wars.some(w=>pair(...w.empires)===pair(actor,cmd.other)),'Already at war');
  nd.wars.push({empires:[actor,cmd.other].sort(),turn:d.turn});
  // War ends existing trade agreements. Their posted history is retained.
  n.economy=endGrandTrade(n,actor,cmd.other).economy;
  for(const m of nd.meetings)if(m.status==='agreed'&&m.empires.includes(actor)&&m.empires.includes(cmd.other))closeMeeting(nd,m);
  for(const o of nd.offers)if(o.status==='open'&&pair(o.from,o.to)===pair(actor,cmd.other))o.status='void';
  nd.news.push({id:'war-'+cmd.id,kind:'war',empires:[actor,cmd.other].sort(),initiator:actor,turn:d.turn});
 }
 record(nd,cmd.id,actor,fp);bump(n,s);validateGrandDiplomacy(n);return n;
}
// Trusted travel adjudication supplies arrival turns after checking routes and speed.
export function scheduleGrandAmbassadorTravel(s,empireId,travel){
 const d=ready(s);check(empire(s,empireId)&&travel&&key(travel.id)&&system(s,travel.to)&&nat(travel.arrivalTurn),'Invalid ambassador travel');
 const a=ambassador(d,empireId),fp=JSON.stringify(['travel',travel.to,travel.arrivalTurn]);
 if(receipt(d,travel.id,empireId,fp))return s;
 const itinerary=d.travelTimes.find(t=>pair(t.from,t.to)===pair(a.systemId,travel.to));
 check(itinerary&&travel.arrivalTurn>=d.turn+itinerary.turns,'Travel time is too short');
 const home=d.empires.find(e=>e.id===empireId).homeSystemId;
 const meetingTarget=d.meetings.some(m=>m.status==='agreed'&&m.empires.includes(empireId)&&m.systemId===travel.to);
 const booked=d.meetings.some(m=>m.status==='agreed'&&m.empires.includes(empireId));
 check(!a.travel&&a.systemId!==travel.to&&travel.arrivalTurn>d.turn&&
  (a.returnRequired?travel.to===home:meetingTarget||(!booked&&travel.to===home)),'Travel destination unavailable');
 const n=structuredClone(s),target=ambassador(n.diplomacy,empireId);
 target.travel={id:travel.id,to:travel.to,departTurn:d.turn,arrivalTurn:travel.arrivalTurn};
 record(n.diplomacy,travel.id,empireId,fp);bump(n,s);validateGrandDiplomacy(n);return n;
}
export function advanceGrandDiplomacy(s,turn){
 const d=validateGrandDiplomacy(s);
 check(nat(turn)&&turn>0&&turn===s.economy.turn,'Resolve economic upkeep first');
 if(turn===d.turn)return s;
 check(turn===d.turn+1,'Diplomatic turns must be consecutive');
 const n=structuredClone(s),nd=n.diplomacy;nd.turn=turn;
 for(const a of nd.ambassadors){
  if(a.travel&&a.travel.arrivalTurn<=turn){a.systemId=a.travel.to;a.travel=null;}
  if(a.returnRequired&&!a.travel&&a.systemId===nd.empires.find(e=>e.id===a.empireId).homeSystemId)a.returnRequired=false;
 }
 for(const a of n.economy.agreements)if(a.ratifiedTurn+1===turn&&(a.endedTurn===null||turn<a.endedTurn)){
  nd.news.push({id:'trade-'+a.id,kind:'trade',empires:[...a.empires],turn});
 }
 bump(n,s);validateGrandDiplomacy(n);return n;
}
export function grandDiplomacyView(s,empireId){
 if(!s.diplomacy)return null;
 const d=validateGrandDiplomacy(s);
 return structuredClone({version:1,turn:d.turn,travelTimes:d.travelTimes,profile:d.empires.find(e=>e.id===empireId),
  contacts:d.contacts.filter(c=>c.empires.includes(empireId)).map(({fingerprint,...c})=>c),
  wars:d.wars.filter(w=>w.empires.includes(empireId)),ambassador:ambassador(d,empireId),
  meetings:d.meetings.filter(m=>m.empires.includes(empireId)),offers:d.offers.filter(o=>o.from===empireId||o.to===empireId),
  agreements:s.economy.agreements.filter(a=>a.empires.includes(empireId)),news:d.news});
}

// Trusted delivery adjudication must verify cargo transport and capacity first.
// Accepted offers remain pending until both parties can pay at delivery.
export function deliverGrandCargo(s,{offerId,deliveryId}){
 const d=ready(s);check(key(offerId)&&key(deliveryId),'Invalid cargo delivery');
 const o=d.offers.find(x=>x.id===offerId&&x.kind==='cargo'&&x.status==='accepted');
 check(o,'Cargo agreement unavailable');
 if(o.delivery==='delivered'){check(o.deliveryId===deliveryId,'Delivery ID reused');return s;}
 check(!d.offers.some(x=>x.deliveryId===deliveryId)&&!d.wars.some(w=>pair(...w.empires)===pair(o.from,o.to)),'Cargo delivery unavailable');
 const next=exchangeGrandCargo(s,{id:deliveryId,from:o.from,to:o.to,give:o.give,receive:o.receive});
 const target=next.diplomacy.offers.find(x=>x.id===offerId);
 target.delivery='delivered';target.deliveryId=deliveryId;
 bump(next,s);validateGrandDiplomacy(next);return next;
}
// One cargo box per unit of the supported goods, per section 14.20.
export function grandCargoBoxes(goods){
 check(cargoValid(goods),'Invalid cargo');const total=Object.values(goods).reduce((a,b)=>a+b,0);
 check(nat(total),'Cargo size overflow');return total;
}
