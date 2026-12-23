import {scaleGrandProduction,scaleGrandUnits} from './grand-campaign-colony-rules.mjs';
// Chapter 14 economic profiles. Quantities use integer hundredths until posting.
const profiles = Object.freeze({
 terrestrial:{cap:60,credit:100,die:6,farm:'population6',mineral:100,maintenance:100,growth:5},
 oceanic:{cap:40,credit:100,die:6,farm:'population6',mineral:75,maintenance:100,growth:5},
 barren:{cap:20,credit:50,die:3,farm:'d3minus1',mineral:100,maintenance:50,growth:10},
 irradiated:{cap:20,credit:50,die:3,farm:'none',mineral:75,maintenance:50,growth:20},
 asteroid:{cap:20,credit:50,die:3,farm:'d3',mineral:100,maintenance:50,growth:15},
 'gas-giant':{cap:0,credit:0,die:0,farm:'none',mineral:100,maintenance:0,growth:0}
});
const resources=['credits','ore','haOre','food','maintenance'];
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg);};
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const key=s=>typeof s==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(s);
const safe=n=>{check(nat(n),'Economic quantity overflow');return n;};
const byId=(a,k)=>new Map(a.map(x=>[x[k],x]));
export const bodyEconomicProfile=kind=>profiles[kind] ? {...profiles[kind]} : null;

export function validateGrandEconomy(state) {
 const e=state.economy;
 check(e&&e.version===1&&nat(e.turn)&&Array.isArray(e.bodies)&&Array.isArray(e.accounts)&&
   Array.isArray(e.agreements)&&Array.isArray(e.ledger)&&Array.isArray(e.upkeeps)&&Array.isArray(e.expenses),'Invalid economy');
 const physical=new Map(state.systems.flatMap(s=>s.bodies.map(b=>[b.id,b])));
 check(e.bodies.length===physical.size&&byId(e.bodies,'id').size===physical.size,'Invalid economic bodies');
 for(const b of e.bodies){
  const p=profiles[physical.get(b.id)?.kind];
  check(p&&nat(b.population)&&b.population<=p.cap&&nat(b.economicRoll)&&
   (p.die===0?b.economicRoll===0:b.economicRoll>=1&&b.economicRoll<=p.die),'Invalid population or economic roll');
  const maxFarm=p.farm==='population6'?6:p.farm==='d3'||p.farm==='d3minus1'?3:0;
  check(nat(b.farmRoll)&&(maxFarm===0?b.farmRoll===0:b.farmRoll>=1&&b.farmRoll<=maxFarm),'Invalid farming roll');
  for(const k of ['oreReserve','oreRate','haReserve','haRate'])check(nat(b[k]),'Invalid deposit');
 }
 const ids=new Set(state.empires.map(x=>x.id));
 check(e.accounts.length===ids.size&&byId(e.accounts,'empireId').size===ids.size,'Invalid accounts');
 for(const a of e.accounts){
  check(ids.has(a.empireId),'Unknown empire account');
  for(const r of resources)check(nat(a.balance?.[r])&&nat(a.carry?.[r])&&a.carry[r]<100,'Invalid balance');
 }
 const agreements=new Set(),treaties=new Set();
 for(const a of e.agreements){
  check(key(a.id)&&!agreements.has(a.id)&&key(a.treatyKey)&&Array.isArray(a.empires)&&a.empires.length===2&&a.empires[0]!==a.empires[1]&&a.empires.every(x=>ids.has(x))&&nat(a.ratifiedTurn)&&
   (a.endedTurn===null||nat(a.endedTurn)&&a.endedTurn>a.ratifiedTurn),'Invalid trade agreement');
  const t=[...a.empires].sort().join(':')+':'+a.treatyKey;
  check(!treaties.has(t),'Duplicate treaty');agreements.add(a.id);treaties.add(t);
 }
 const turns=new Set();
 for(const u of e.upkeeps){check(nat(u.turn)&&u.turn>0&&u.turn<=e.turn&&!turns.has(u.turn),'Invalid upkeep receipt');check(Array.isArray(u.foodShortages)&&u.foodShortages.every(f=>ids.has(f.empireId)&&nat(f.missing)&&f.missing>0),'Invalid food shortage');turns.add(u.turn);}
 check(turns.size===e.turn,'Missing upkeep receipt');
 const receipts=new Set();
 for(const l of e.ledger){
  check(typeof l.id==='string'&&!receipts.has(l.id)&&ids.has(l.empireId)&&resources.includes(l.resource)&&
   ['income','cost'].includes(l.kind)&&nat(l.amount)&&nat(l.exact100)&&nat(l.carryBefore)&&nat(l.carryAfter)&&l.carryBefore<100&&l.carryAfter<100,'Invalid ledger entry');
  receipts.add(l.id);
 }
 const expenses=new Set();
 for(const x of e.expenses){check(key(x.id)&&!expenses.has(x.id)&&ids.has(x.empireId)&&resources.includes(x.resource)&&nat(x.exact100)&&nat(x.amount)&&typeof x.source==='string'&&x.source.length>0&&x.source.length<=120,'Invalid expense receipt');expenses.add(x.id);}
 return e;
}

// Inputs are explicit scenario values. Rolls and reserves are persisted, never rerolled.
export function initialiseGrandEconomy(state,definition){
 check(!state.economy&&definition&&Array.isArray(definition.bodies)&&Array.isArray(definition.accounts),'Economic definition required');
 const economy={version:1,turn:0,bodies:structuredClone(definition.bodies),
  accounts:definition.accounts.map(a=>({empireId:a.empireId,balance:Object.fromEntries(resources.map(r=>[r,a.balance?.[r]??0])),carry:Object.fromEntries(resources.map(r=>[r,0]))})),
  agreements:[],ledger:[],upkeeps:[],expenses:[]};
 const next={...state,economy};validateGrandEconomy(next);return next;
}

// Fictional, fixed rolls and extraction capacities for the bundled example only.
export function exampleGrandEconomy(){
 return {bodies:[
  {id:'west-1',population:10,economicRoll:3,farmRoll:4,oreReserve:1200,oreRate:20,haReserve:0,haRate:0},
  {id:'east-1',population:8,economicRoll:2,farmRoll:3,oreReserve:900,oreRate:20,haReserve:0,haRate:0}
 ],accounts:[{empireId:'alpha',balance:{credits:1000,ore:100,haOre:0,food:50,maintenance:0}},
 {empireId:'beta',balance:{credits:1000,ore:100,haOre:0,food:50,maintenance:0}}]};
}

function post(e,account,resource,exact100,kind,id,turn,source){
 safe(exact100);
 const before=account.carry[resource];
 let amount,after;
 if(kind==='income'){
  const total=safe(before+exact100);amount=Math.floor(total/100);after=total%100;
  account.balance[resource]=safe(account.balance[resource]+amount);
 }else{
  amount=Math.ceil(exact100/100);after=before;
  check(account.balance[resource]>=amount,'Insufficient '+resource);
  account.balance[resource]-=amount;
 }
 account.carry[resource]=after;
 e.ledger.push({id,turn,empireId:account.empireId,resource,kind,amount,exact100,carryBefore:before,carryAfter:after,source});
 return amount;
}

// Internal boundary for later ratified diplomacy. Distinct treaty keys can coexist.
export function ratifyGrandTrade(state,agreement){
 validateGrandEconomy(state);
 const next=structuredClone(state),e=next.economy;
 const prior=e.agreements.find(a=>a.id===agreement.id);
 if(prior){check(JSON.stringify(prior)===JSON.stringify(agreement),'Agreement ID reused');return state;}
 check(agreement.ratifiedTurn===e.turn&&agreement.endedTurn===null,'Invalid ratification turn');
 e.agreements.push(structuredClone(agreement));next.revision++;validateGrandEconomy(next);return next;
}

// Internal expense boundary for future queues. Costs round up, preserving income carry.
export function chargeGrandResource(state,{id,empireId,resource,exact100,source}){
 validateGrandEconomy(state);check(key(id)&&typeof source==='string'&&source.length<=120&&source.length>0&&resources.includes(resource)&&nat(exact100),'Invalid expense');
 const prior=state.economy.expenses.find(x=>x.id===id);
 if(prior){check(prior.empireId===empireId&&prior.resource===resource&&prior.exact100===exact100&&prior.source===source,'Expense ID reused');return state;}
 const next=structuredClone(state),e=next.economy,account=e.accounts.find(a=>a.empireId===empireId);
 check(account,'Unknown empire');
 const amount=post(e,account,resource,exact100,'cost','expense:'+id,e.turn,source);
 e.expenses.push({id,empireId,resource,exact100,source,amount});
 next.revision++;validateGrandEconomy(next);return next;
}

// One strategic upkeep per turn. Population changes and shortage consequences
// belong to colony administration; shortages are recorded for that later stage.
export function resolveGrandUpkeep(state,turn){
 validateGrandEconomy(state);
 check(state.members.every(m=>m.status==='accepted'),'Invitation pending');
 const current=state.economy.turn;
 check(nat(turn)&&turn>0,'Invalid strategic turn');
 if(turn<=current)return state;
 check(turn===current+1,'Strategic turns must be consecutive');
 const next=structuredClone(state),e=next.economy,accounts=byId(e.accounts,'empireId'),bodies=byId(e.bodies,'id');
 const shortages=[];
 const controllers=next.colonies?new Map(next.colonies.bodies.map(b=>[b.id,b.controllerEmpireId])):null;
 for(const system of [...next.systems].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0)){
  const foodByEmpire=new Map();
  for(const body of [...system.bodies].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0)){
   const controller=controllers?(controllers.get(body.id)??null):system.ownerEmpireId;
   if(controller===null)continue;
   const account=accounts.get(controller),b=bodies.get(body.id),p=profiles[body.kind];
   if(!p.cap||!b.population)continue;
   const farm=p.farm==='population6'?b.population+b.farmRoll:p.farm==='d3'?b.farmRoll:p.farm==='d3minus1'?b.farmRoll-1:0;
   const credits=safe(p.credit*(b.population+b.economicRoll));
   const deals=e.agreements.filter(a=>a.empires.includes(account.empireId)&&turn>a.ratifiedTurn&&(a.endedTurn===null||turn<a.endedTurn)).length;
   const credit100=safe(credits*100+credits*10*deals);
   const ore=Math.min(scaleGrandUnits(next,controller,body.id,'ore-extraction',b.oreRate),b.oreReserve);
   const ha=Math.min(scaleGrandUnits(next,controller,body.id,'ha-extraction',b.haRate),b.haReserve);
   b.oreReserve-=ore;b.haReserve-=ha;
   const produced=(r,n)=>scaleGrandProduction(next,controller,body.id,r,n);
   const outputs={credits:credit100,ore:safe(ore*p.mineral),haOre:safe(ha*100),
    food:produced('food',safe(farm*100)),maintenance:safe(p.maintenance*b.population*100)};
   for(const r of resources)post(e,account,r,outputs[r],'income','upkeep:'+turn+':'+body.id+':'+r,turn,body.id);
   foodByEmpire.set(controller,safe((foodByEmpire.get(controller)??0)+b.population));
  }
  for(const [empireId,needed] of foodByEmpire)shortages.push({empireId,needed});
 }
 const foodShortages=[];
 for(const account of e.accounts){
  const needed=safe(shortages.filter(x=>x.empireId===account.empireId).reduce((n,x)=>n+x.needed,0));
  const paid=Math.min(needed,account.balance.food);
  if(paid)post(e,account,'food',paid*100,'cost','upkeep:'+turn+':food:'+account.empireId,turn,'food consumption');
  if(paid<needed)foodShortages.push({empireId:account.empireId,missing:needed-paid});
 }
 e.turn=turn;e.upkeeps.push({turn,foodShortages});next.revision++;
 validateGrandEconomy(next);return next;
}

export function grandEconomyView(state,empireId){
 if(!state.economy)return null;
 const e=validateGrandEconomy(state);
 const a=e.accounts.find(x=>x.empireId===empireId);if(!a)return null;
 const owned=state.colonies?new Set(state.colonies.bodies.filter(b=>b.controllerEmpireId===empireId).map(b=>b.id)):
  new Set(state.systems.filter(s=>s.ownerEmpireId===empireId).flatMap(s=>s.bodies.map(b=>b.id)));
 return structuredClone({version:e.version,turn:e.turn,account:a,bodies:e.bodies.filter(b=>owned.has(b.id)),
  ledger:e.ledger.filter(x=>x.empireId===empireId),foodShortages:e.upkeeps.flatMap(x=>x.foodShortages.filter(f=>f.empireId===empireId).map(f=>({...f,turn:x.turn})))});
}

// Table 14.22 starting resources. Facility counts are setup entitlements for 13D.
const tiers=Object.freeze({
 major:{credits:22500,ore:18750,haOre:50,colonies:7,systems:3,shipyards:3,factories:3,facilitySize:'large'},
 median:{credits:15000,ore:12500,haOre:20,colonies:5,systems:2,shipyards:2,factories:2,facilitySize:'large'},
 minor:{credits:7500,ore:6250,haOre:10,colonies:3,systems:1,shipyards:2,factories:2,facilitySize:'medium'},
 special:{credits:1500,ore:1500,haOre:5,colonies:1,systems:1,shipyards:1,factories:1,facilitySize:'small'}
});
export function grandEconomicTier(tier){
 check(Object.hasOwn(tiers,tier),'Unknown economic tier');
 return {...tiers[tier]};
}
// 14.1.4. Dice are supplied by the scenario generator and stored by its caller.
export function mineralDepositQuantity(grade,population,roll){
 check(nat(population)&&['poor','average','rich'].includes(grade),'Invalid deposit');
 check(Number.isInteger(roll)&&roll>=1&&roll<=(grade==='rich'?6:3),'Invalid deposit roll');
 return safe((grade==='poor'?50:100)*(population+roll));
}

// Atomic, whole-credit transfer for authorised gate transit. No income is
// created by the transfer. The expense receipt and matching credit identify it.
export function transferGrandCredits(state,{id,from,to,amount,source}){
 validateGrandEconomy(state);
 check(key(id)&&from!==to&&nat(amount)&&amount>0&&Number.isSafeInteger(amount*100),'Invalid credit transfer');
 const recipient=state.economy.accounts.find(a=>a.empireId===to);
 check(recipient,'Unknown recipient');
 const prior=state.economy.expenses.find(x=>x.id===id);
 const creditId='transfer:'+id;
 if(prior){
  check(prior.empireId===from&&prior.resource==='credits'&&prior.exact100===amount*100&&prior.source===source&&
   state.economy.ledger.some(l=>l.id===creditId&&l.empireId===to&&l.amount===amount),'Transfer ID reused');
  return state;
 }
 const next=chargeGrandResource(state,{id,empireId:from,resource:'credits',exact100:amount*100,source});
 const account=next.economy.accounts.find(a=>a.empireId===to);
 post(next.economy,account,'credits',amount*100,'income',creditId,next.economy.turn,source);
 validateGrandEconomy(next);return next;
}

// A declaration of war ends trade at the next unposted strategic boundary.
export function endGrandTrade(state,a,b){
 validateGrandEconomy(state);
 const n=structuredClone(state);let changed=false;
 for(const t of n.economy.agreements){
  if(t.endedTurn===null&&t.empires.includes(a)&&t.empires.includes(b)){
   t.endedTurn=Math.max(n.economy.turn,t.ratifiedTurn+1);changed=true;
  }
 }
 if(!changed)return state;
 n.revision++;validateGrandEconomy(n);return n;
}

// Authorised cargo delivery exchanges both sides' existing stock atomically.
// Check both balances before posting either side, including same-resource trades.
export function exchangeGrandCargo(state,{id,from,to,give,receive}){
 validateGrandEconomy(state);
 const allowed=['credits','ore','haOre'];
 const valid=m=>m&&Object.getPrototypeOf(m)===Object.prototype&&Object.keys(m).length>0&&
  Object.entries(m).every(([r,n])=>allowed.includes(r)&&nat(n)&&n>0&&Number.isSafeInteger(n*100));
 check(key(id)&&from!==to&&valid(give)&&valid(receive),'Invalid cargo exchange');
 const a=state.economy.accounts.find(x=>x.empireId===from),b=state.economy.accounts.find(x=>x.empireId===to);
 check(a&&b&&Object.entries(give).every(([r,n])=>a.balance[r]>=n)&&Object.entries(receive).every(([r,n])=>b.balance[r]>=n),'Insufficient cargo');
 let n=state;
 const entries=[];
 for(const [sender,recipient,goods,side] of [[from,to,give,'a'],[to,from,receive,'b']]){
  for(const r of allowed){
   const amount=goods[r]??0;if(!amount)continue;
   const expenseId='cargo_'+id+'_'+side+'_'+r,source='cargo exchange '+id;
   check(!n.economy.expenses.some(x=>x.id===expenseId),'Cargo expense ID reused');
   n=chargeGrandResource(n,{id:expenseId,empireId:sender,resource:r,exact100:amount*100,source});
   entries.push({recipient,r,amount,expenseId,source});
  }
 }
 for(const e of entries){
  const account=n.economy.accounts.find(x=>x.empireId===e.recipient);
  post(n.economy,account,e.r,e.amount*100,'income','cargo-credit:'+e.expenseId,n.economy.turn,e.source);
 }
 n.revision=state.revision+1;validateGrandEconomy(n);return n;
}

// Trusted, externally valued disposal proceeds. No public endpoint can mint credits.
export function creditGrandDisposal(state,{id,empireId,exact100,source}){
 validateGrandEconomy(state);
 check(key(id)&&nat(exact100)&&typeof source==='string'&&source.length>0&&source.length<=120,'Invalid disposal proceeds');
 const ledgerId='disposal:'+id,prior=state.economy.ledger.find(x=>x.id===ledgerId);
 if(prior){
  check(prior.empireId===empireId&&prior.resource==='credits'&&prior.kind==='income'&&
   prior.exact100===exact100&&prior.source===source,'Disposal proceeds ID reused');
  return state;
 }
 const n=structuredClone(state),a=n.economy.accounts.find(x=>x.empireId===empireId);
 check(a,'Unknown empire');
 post(n.economy,a,'credits',exact100,'income',ledgerId,n.economy.turn,source);
 n.revision++;validateGrandEconomy(n);return n;
}
