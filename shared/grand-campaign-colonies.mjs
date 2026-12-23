import {validateGrandEconomy,bodyEconomicProfile} from './grand-campaign-economy.mjs';
import {grandUnrestPercent} from './grand-campaign-colony-rules.mjs';
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg);};
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const key=s=>typeof s==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,47}$/.test(s);
const empire=(s,id)=>s.empires.some(x=>x.id===id);
const physical=s=>new Map(s.systems.flatMap(sys=>sys.bodies.map(b=>[b.id,{...b,systemId:sys.id}])));
const bump=(n,s)=>{n.revision=s.revision+1;return n;};
const eventValues={'new-colony':-2,'trade-established':-1,'treaty-signed':-2,'technology-breakthrough':-1,'colony-lost':4,'homeworld-lost':10,'colony-liberated':-2,'treaty-broken':2,'colony-rebellion':2,'rebellion-resolved':-1,
 'shipping-protected':-1,'significant-loss':1,'major-loss':2,'significant-win':-1,'major-win':-2,'peaceful-contact':-1};
export function exampleGrandColonies(){
 return {seed:198747,unrest:[{empireId:'alpha',level:20,beltCapable:false},{empireId:'beta',level:20,beltCapable:false}]};
}
export function validateGrandColonies(s){
 const e=validateGrandEconomy(s),c=s.colonies,body=physical(s),economicBodies=new Map(e.bodies.map(b=>[b.id,b]));
 check(c&&c.version===1&&nat(c.turn)&&c.turn<=e.turn&&Number.isInteger(c.rng)&&c.rng>0&&c.rng<=0xffffffff&&
  ['bodies','unrest','events','receipts','reviews','civilWars'].every(k=>Array.isArray(c[k]))&&c.productionCarry&&typeof c.productionCarry==='object','Invalid colonies');
 check(c.baseline&&['contacts','news','offers','research'].every(k=>Array.isArray(c.baseline[k])&&c.baseline[k].every(x=>typeof x==='string')),'Invalid colony baseline');
 const unrest=new Set(),bodies=new Set(),events=new Set(),receipts=new Set(),reviews=new Set(),wars=new Set();
 for(const u of c.unrest){
  check(empire(s,u.empireId)&&!unrest.has(u.empireId)&&nat(u.level)&&typeof u.beltCapable==='boolean','Invalid unrest');unrest.add(u.empireId);
 }
 check(unrest.size===s.empires.length,'Missing colony administration');
 for(const b of c.bodies){
  const p=body.get(b.id),economic=economicBodies.get(b.id);
  check(p&&economic&&!bodies.has(b.id)&&(b.controllerEmpireId===null||empire(s,b.controllerEmpireId))&&
   (b.occupierEmpireId===null||b.occupierEmpireId===b.controllerEmpireId)&&typeof b.firstOccupationGrowth==='boolean'&&
   nat(b.growthProgress)&&b.growthProgress<=bodyEconomicProfile(p.kind).growth&&Array.isArray(b.groups),'Invalid colony');
  const groups=new Set();let total=0;
  for(const g of b.groups){check(empire(s,g.empireId)&&!groups.has(g.empireId)&&nat(g.population),'Invalid population group');groups.add(g.empireId);total+=g.population;}
  check(nat(total)&&total===economic.population&&(total===0?b.controllerEmpireId===null:b.controllerEmpireId!==null)&&
   (b.controllerEmpireId===null||groups.has(b.controllerEmpireId))&&
   (b.growthChoice===null||groups.has(b.growthChoice)),'Population mismatch');
  if(p.kind==='asteroid'&&b.controllerEmpireId!==null)check(c.unrest.find(u=>u.empireId===b.controllerEmpireId).beltCapable,'Belt colony ineligible');
  bodies.add(b.id);
 }
 check(bodies.size===body.size,'Missing colony record');
 for(const n of Object.values(c.productionCarry))check(nat(n)&&n<100,'Invalid production carry');
 for(const v of c.events){
  check(typeof v.id==='string'&&v.id.length>0&&v.id.length<=200&&!events.has(v.id)&&empire(s,v.empireId)&&
   (Object.hasOwn(eventValues,v.kind)||['war-declared','war-received'].includes(v.kind))&&nat(v.turn)&&v.turn<=c.turn&&(v.appliedTurn===null||nat(v.appliedTurn)&&v.appliedTurn<=c.turn)&&nat(v.count)&&v.count>0&&(v.kind==='war-declared'?Number.isInteger(v.roll)&&v.roll>=1&&v.roll<=6&&v.delta===v.roll:v.kind==='war-received'?Number.isInteger(v.roll)&&v.roll>=1&&v.roll<=3&&v.delta===-v.roll:v.delta===eventValues[v.kind]*v.count),'Invalid civic event');events.add(v.id);
 }
 for(const r of c.receipts){check(key(r.id)&&!receipts.has(r.id)&&typeof r.fingerprint==='string'&&nat(r.turn)&&r.turn<=c.turn,'Invalid colony receipt');receipts.add(r.id);}
 for(const r of c.reviews){
  check(empire(s,r.empireId)&&nat(r.turn)&&r.turn>0&&r.turn<=c.turn&&Number.isInteger(r.roll)&&r.roll>=1&&r.roll<=20&&
   !reviews.has(r.empireId+':'+r.turn)&&typeof r.flagged==='boolean','Invalid civic review');reviews.add(r.empireId+':'+r.turn);
 }
 for(const w of c.civilWars){
  check(empire(s,w.empireId)&&nat(w.startTurn)&&w.startTurn>0&&w.startTurn<=c.turn&&
   ['active','resolved'].includes(w.status)&&(w.status==='active'?w.endTurn===null:nat(w.endTurn)&&w.endTurn>=w.startTurn&&w.endTurn<=c.turn),'Invalid civil administration record');
  if(w.status==='active'){check(!wars.has(w.empireId),'Duplicate civil administration record');wars.add(w.empireId);}
 }
 return c;
}
export function initialiseGrandColonies(s,definition){
 validateGrandEconomy(s);
 check(!s.colonies&&definition&&Number.isInteger(definition.seed)&&definition.seed>0&&definition.seed<=0xffffffff&&Array.isArray(definition.unrest),'Colony definition required');
 const n=structuredClone(s),turn=s.economy.turn;
 const bodies=[];
 for(const sys of s.systems)for(const b of sys.bodies){
  const population=s.economy.bodies.find(x=>x.id===b.id).population,owner=population?sys.ownerEmpireId:null;
  check(!population||owner!==null,'Populated body needs an explicit controller');
  bodies.push({id:b.id,controllerEmpireId:owner,occupierEmpireId:null,firstOccupationGrowth:false,growthProgress:0,growthChoice:null,
   groups:population?[{empireId:owner,population}]:[]});
 }
 n.colonies={version:1,turn,rng:definition.seed,bodies,unrest:definition.unrest.map(x=>({...x})),events:[],receipts:[],reviews:[],civilWars:[],productionCarry:{},
  baseline:{contacts:(s.diplomacy?.contacts??[]).map(x=>x.id),news:(s.diplomacy?.news??[]).map(x=>x.id),
   offers:(s.diplomacy?.offers??[]).filter(x=>x.status==='accepted').map(x=>x.id),research:(s.research?.ledger??[]).map(x=>x.id)}};
 validateGrandColonies(n);return n;
}
function roll(c,sides){
 const limit=Math.floor(0x100000000/sides)*sides;
 do{let x=c.rng;x^=x<<13;x^=x>>>17;x^=x<<5;c.rng=x>>>0;}while(c.rng>=limit);
 return c.rng%sides+1;
}
function addEvent(c,id,empireId,kind,turn,count=1){
 if(c.events.some(x=>x.id===id))return;
 const u=c.unrest.find(x=>x.empireId===empireId);check(u&&Object.hasOwn(eventValues,kind),'Invalid civic event');
 const delta=eventValues[kind]*count;
 check(nat(count)&&count>0&&Number.isSafeInteger(delta),'Civic event overflow');
 c.events.push({id,empireId,kind,turn,delta,count,appliedTurn:null});
}
function ready(s){
 const c=validateGrandColonies(s);
 check(s.members.every(m=>m.status==='accepted')&&c.turn===s.economy.turn,'Colony boundary unavailable');return c;
}
function replay(c,id,fp){
 const prior=c.receipts.find(x=>x.id===id);
 if(prior)check(prior.fingerprint===fp,'Colony ruling ID reused');
 return !!prior;
}
// Trusted administrative rulings establish control and preserve resident groups.
export function applyGrandColonyRuling(s,cmd){
 const c=ready(s);
 check(cmd&&key(cmd.id)&&['found','control','civic-event','civil-resolution'].includes(cmd.type),'Invalid colony ruling');
 const fp=JSON.stringify([cmd.type,cmd.bodyId??null,cmd.empireId??null,cmd.kind??null,cmd.reason??null]);
 if(replay(c,cmd.id,fp))return s;
 const n=structuredClone(s),nc=n.colonies;
 if(cmd.type==='civil-resolution'){
  check(empire(s,cmd.empireId)&&typeof cmd.reason==='string'&&cmd.reason.trim().length>0&&cmd.reason.length<=120,'Invalid civil resolution');
  const war=nc.civilWars.find(w=>w.empireId===cmd.empireId&&w.status==='active');
  check(war,'No active civil administration record');
  war.status='resolved';war.endTurn=nc.turn;war.reason=cmd.reason;
 }else if(cmd.type==='civic-event'){
  check(empire(s,cmd.empireId)&&Object.hasOwn(eventValues,cmd.kind),'Invalid civic event');
  addEvent(nc,'ruling:'+cmd.id,cmd.empireId,cmd.kind,nc.turn);
 }else{
  const b=nc.bodies.find(x=>x.id===cmd.bodyId),p=physical(s).get(cmd.bodyId),eco=n.economy.bodies.find(x=>x.id===cmd.bodyId);
  check(b&&p&&empire(s,cmd.empireId)&&bodyEconomicProfile(p.kind).cap>0,'Invalid colony location');
  check(p.kind!=='asteroid'||nc.unrest.find(x=>x.empireId===cmd.empireId).beltCapable,'Belt colony ineligible');
  if(cmd.type==='found'){
   check(eco.population===0&&b.controllerEmpireId===null,'Colony already inhabited');
   eco.population=1;b.groups=[{empireId:cmd.empireId,population:1}];b.controllerEmpireId=cmd.empireId;
   addEvent(nc,'found:'+cmd.id,cmd.empireId,'new-colony',nc.turn);
  }else{
   check(eco.population>0&&b.controllerEmpireId!==cmd.empireId,'Invalid colony control change');
   const old=b.controllerEmpireId;
   if(!b.groups.some(g=>g.empireId===cmd.empireId))b.groups.push({empireId:cmd.empireId,population:0});
   const native=b.groups[0]?.empireId===cmd.empireId;
   b.controllerEmpireId=cmd.empireId;b.occupierEmpireId=native?null:cmd.empireId;b.firstOccupationGrowth=!native;b.growthChoice=null;
   addEvent(nc,'loss:'+cmd.id,old,'colony-lost',nc.turn);
   if(native)addEvent(nc,'liberation:'+cmd.id,cmd.empireId,'colony-liberated',nc.turn);
  }
 }
 nc.receipts.push({id:cmd.id,fingerprint:fp,turn:nc.turn});bump(n,s);validateGrandColonies(n);return n;
}
// The controller chooses the recipient of the next mixed-population growth.
export function chooseGrandGrowth(s,empireId,cmd){
 const c=ready(s);check(cmd&&key(cmd.id)&&key(cmd.bodyId)&&empire(s,cmd.groupEmpireId),'Invalid growth choice');
 const fp=JSON.stringify(['growth-choice',empireId,cmd.bodyId,cmd.groupEmpireId]);
 if(replay(c,cmd.id,fp))return s;
 const n=structuredClone(s),b=n.colonies.bodies.find(x=>x.id===cmd.bodyId);
 check(b&&b.controllerEmpireId===empireId&&b.occupierEmpireId&&b.groups.some(g=>g.empireId===cmd.groupEmpireId),'Growth choice unavailable');
 b.growthChoice=cmd.groupEmpireId;
 n.colonies.receipts.push({id:cmd.id,fingerprint:fp,turn:c.turn});
 bump(n,s);validateGrandColonies(n);return n;
}
export function advanceGrandColonies(s,turn){
 const c=validateGrandColonies(s);
 check(nat(turn)&&turn>0&&turn===s.economy.turn,'Resolve economic upkeep first');
 if(turn===c.turn)return s;
 check(turn===c.turn+1,'Colony turns must be consecutive');
 const n=structuredClone(s),nc=n.colonies;nc.turn=turn;
 const bodies=physical(n),economic=new Map(n.economy.bodies.map(b=>[b.id,b]));
 const shortage=new Set(n.economy.upkeeps.find(u=>u.turn===turn).foodShortages.map(f=>f.empireId));
 for(const b of [...nc.bodies].sort((a,b)=>a.id<b.id?-1:1)){
  const p=bodyEconomicProfile(bodies.get(b.id).kind),eb=economic.get(b.id);
  if(!b.controllerEmpireId||!p.cap||eb.population>=p.cap||shortage.has(b.controllerEmpireId))continue;
  b.growthProgress=Math.min(p.growth,b.growthProgress+1);
  if(b.growthProgress<p.growth)continue;
  const occupied=b.occupierEmpireId!==null;
  const recipient=occupied?(b.firstOccupationGrowth?b.occupierEmpireId:b.growthChoice):b.controllerEmpireId;
  if(!recipient)continue;
  const group=b.groups.find(g=>g.empireId===recipient);check(group,'Missing growth group');
  group.population++;eb.population++;b.growthProgress=0;b.growthChoice=null;b.firstOccupationGrowth=false;
 }
 // End-of-turn civic events are recorded once even if the turn is replayed.
 for(const nse of n.diplomacy?.news??[]){
  if(nse.turn>turn||nc.baseline.news.includes(nse.id))continue;
  const kind=nse.kind==='trade'?'trade-established':null;
  if(kind)for(const id of nse.empires)addEvent(nc,'news:'+nse.id+':'+id,id,kind,turn);
 }
 for(const contact of n.diplomacy?.contacts??[]){
  if(contact.status==='peaceful'&&contact.turn<=turn&&!nc.baseline.contacts.includes(contact.id))for(const id of contact.empires)addEvent(nc,'contact:'+contact.id+':'+id,id,'peaceful-contact',turn);
 }
 for(const news of n.diplomacy?.news??[]){
  if(news.kind!=='war'||!news.initiator||news.turn>turn||nc.baseline.news.includes(news.id))continue;
  for(const id of news.empires){
   const eventId='war:'+news.id+':'+id;
   if(nc.events.some(e=>e.id===eventId))continue;
   const declaring=id===news.initiator,die=roll(nc,declaring?6:3);
   nc.events.push({id:eventId,empireId:id,kind:declaring?'war-declared':'war-received',turn,
    delta:declaring?die:-die,count:1,roll:die,appliedTurn:null});
  }
 }
 for(const o of n.diplomacy?.offers??[]){
  if(!nc.baseline.offers.includes(o.id)&&o.status==='accepted'&&nat(o.acceptedTurn)&&o.acceptedTurn<turn&&o.kind!=='cargo')
   for(const id of [o.from,o.to])addEvent(nc,'treaty:'+o.id+':'+id,id,'treaty-signed',turn);
 }
 for(const l of n.research?.ledger??[]){
  if(!nc.baseline.research.includes(l.id)&&l.turn<=turn&&l.yearAfter>l.yearBefore)addEvent(nc,'tech:'+l.id,l.empireId,'technology-breakthrough',turn,l.yearAfter-l.yearBefore);
 }
 for(const event of nc.events){
  if(event.appliedTurn!==null)continue;
  const u=nc.unrest.find(x=>x.empireId===event.empireId),level=u.level+event.delta;
  check(Number.isSafeInteger(level),'Unrest overflow');u.level=Math.max(0,level);event.appliedTurn=turn;
 }
 for(const u of [...nc.unrest].sort((a,b)=>a.empireId<b.empireId?-1:1)){
  if(u.level>=30&&!nc.civilWars.some(w=>w.empireId===u.empireId&&w.status==='active')){
   const die=roll(nc,20),flagged=die+u.level-30>=15;
   nc.reviews.push({empireId:u.empireId,turn,roll:die,flagged});
   if(flagged)nc.civilWars.push({empireId:u.empireId,startTurn:turn,status:'active',endTurn:null});
  }
 }
 bump(n,s);validateGrandColonies(n);return n;
}
export function grandColonyView(s,empireId){
 if(!s.colonies)return null;
 const c=validateGrandColonies(s),u=c.unrest.find(x=>x.empireId===empireId);if(!u)return null;
 return structuredClone({version:c.version,turn:c.turn,administration:u,productionPercent:grandUnrestPercent(u.level),
  bodies:c.bodies.filter(b=>b.controllerEmpireId===empireId||b.groups.some(g=>g.empireId===empireId)).map(b=>
   b.controllerEmpireId===empireId?b:{id:b.id,groups:b.groups.filter(g=>g.empireId===empireId)}),
  events:c.events.filter(e=>e.empireId===empireId),reviews:c.reviews.filter(r=>r.empireId===empireId),civilWars:c.civilWars.filter(w=>w.empireId===empireId)});
}
