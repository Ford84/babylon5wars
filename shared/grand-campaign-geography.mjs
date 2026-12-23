import {validateGrandEconomy,chargeGrandResource,transferGrandCredits} from './grand-campaign-economy.mjs';

// Axial hex coordinates and Chapter 14.1.2 / 14.2.3 gate profiles.
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg);};
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const key=s=>typeof s==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(s);
const bump=(next,state)=>{next.revision=state.revision+1;return next;};
const byId=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0;
export const grandGateProfile=()=>({capacity:4,upgradedCapacity:6,ore:1000,haOre:10,credits:2000,turns:4,maintenance:150,upgradeOre:1500,upgradeCredits:2500,upgradeTurns:2,upgradedMaintenance:200});
export function grandHexDistance(a,b){
 check([a?.q,a?.r,b?.q,b?.r].every(n=>Number.isSafeInteger(n)&&Math.abs(n)<=1000000),'Invalid axial coordinates');
 const q=a.q-b.q,r=a.r-b.r;return Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r));
}
// Decode supplied rolls only. A 10 marks an unexplored hex without revealing contents.
export function grandHexContents(roll){
 check(Number.isInteger(roll)&&roll>=1&&roll<=10,'Invalid hex roll');
 return roll<=3?'system':roll===10?'unknown':'empty';
}
export function grandBodyKind(categoryRoll,kindRoll){
 check([categoryRoll,kindRoll].every(n=>Number.isInteger(n)&&n>=1&&n<=10),'Invalid body roll');
 return categoryRoll<=3?(kindRoll<=6?'terrestrial':'oceanic'):categoryRoll<=8?(kindRoll<=6?'barren':'irradiated'):(kindRoll<=6?'asteroid':'gas-giant');
}
export function grandInitialGateCount(roll,extra,organicCount){
 check(Number.isInteger(roll)&&roll>=1&&roll<=10&&nat(organicCount),'Invalid gate roll');
 const adjusted=roll+(organicCount>=2?1:organicCount===0?-2:0);
 if(adjusted<=3)return 0;
 if(adjusted<=8)return 1;
 check(extra===1||extra===2,'A 1d2 gate roll is required');return extra;
}
export function exampleGrandGeography(){
 return {systems:[{id:'west',q:0,r:0},{id:'frontier',q:2,r:0},{id:'east',q:4,r:0}],
  homeSystems:['west','east'],gates:[
   {id:'west-gate',systemId:'west',bodyId:'west-1',capacity:4},
   {id:'east-gate',systemId:'east',bodyId:'east-1',capacity:4}],
  lanes:[{id:'border-lane',a:'west-gate',b:'east-gate'}]};
}
const defaultAccess=()=>({mode:'open',beaconOnline:true,permits:[]});
function gateOwner(state,g){return state.systems.find(s=>s.id===g.systemId)?.ownerEmpireId??null;}
function validateAccess(state,a){
 const empires=new Set(state.empires.map(e=>e.id));
 check(a&&['open','restricted','locked'].includes(a.mode)&&typeof a.beaconOnline==='boolean'&&Array.isArray(a.permits),'Invalid gate access');
 const seen=new Set();
 for(const p of a.permits){
  check(empires.has(p.empireId)&&!seen.has(p.empireId)&&nat(p.fee)&&p.fee<=10,'Invalid gate permit');seen.add(p.empireId);
 }
 check(a.mode==='restricted'||a.permits.length===0,'Permits require restricted access');
}
export function validateGrandGeography(state){
 const g=state.geography;
 check(g&&g.version===1&&nat(g.turn)&&g.turn<=(state.economy?.turn??0)&&Array.isArray(g.systems)&&Array.isArray(g.homeSystems)&&Array.isArray(g.gates)&&Array.isArray(g.lanes)&&Array.isArray(g.receipts),'Invalid geography');
 const systems=new Map(state.systems.map(s=>[s.id,s])),coords=new Set(),mapped=new Set();
 check(g.systems.length===systems.size,'Map must locate every system');
 for(const p of g.systems){
  grandHexDistance(p,p);
  const hex=p.q+','+p.r;
  check(systems.has(p.id)&&!mapped.has(p.id)&&!coords.has(hex),'Duplicate or unknown system hex');
  mapped.add(p.id);coords.add(hex);
 }
 check(new Set(g.homeSystems).size===g.homeSystems.length&&g.homeSystems.every(id=>systems.has(id)),'Invalid home systems');
 const gates=new Map();
 for(const gate of g.gates){
  const system=systems.get(gate.systemId);
  check(key(gate.id)&&!gates.has(gate.id)&&system?.bodies.some(b=>b.id===gate.bodyId)&&[4,6].includes(gate.capacity)&&
   ['active','building','upgrading'].includes(gate.status)&&nat(gate.readyTurn)&&nat(gate.fundedTurn)&&gate.fundedTurn<=g.turn,'Invalid gate');
  check(gate.status==='active'?gate.readyTurn===0:gate.readyTurn>0,'Invalid gate completion');
  check(gate.status!=='upgrading'||gate.capacity===4,'Invalid gate upgrade');
  validateAccess(state,gate.access);gates.set(gate.id,gate);
 }
 if(g.unknownHexes!==undefined){
  check(Array.isArray(g.unknownHexes),'Invalid unknown hexes');
  for(const p of g.unknownHexes){
   grandHexDistance(p,p);const hex=p.q+','+p.r;
   check(!coords.has(hex),'Duplicate unknown hex');coords.add(hex);
  }
 }
 const pairs=new Set(),ids=new Set(),degree=new Map();
 for(const lane of g.lanes){
  const a=gates.get(lane.a),b=gates.get(lane.b);
  check(key(lane.id)&&!ids.has(lane.id)&&a&&b&&a.systemId!==b.systemId,'Invalid beacon link');
  const pair=[a.systemId,b.systemId].sort().join(':');
  check(!pairs.has(pair),'Duplicate intersystem lane');pairs.add(pair);ids.add(lane.id);
  for(const id of [a.id,b.id])degree.set(id,(degree.get(id)??0)+1);
 }
 for(const gate of gates.values())check((degree.get(gate.id)??0)<=gate.capacity,'Beacon capacity exceeded');
 for(const home of g.homeSystems)check(g.lanes.some(l=>gates.get(l.a).systemId===home||gates.get(l.b).systemId===home),'Home system needs an external lane');
 const receipts=new Set();
 for(const r of g.receipts){
  check(key(r.id)&&!receipts.has(r.id)&&state.empires.some(e=>e.id===r.empireId)&&typeof r.fingerprint==='string'&&nat(r.turn)&&r.turn<=g.turn,'Invalid geography receipt');receipts.add(r.id);
 }
 return g;
}
// Deterministic initial layout. Reject unsatisfiable rolls instead of inventing links.
// Each gate requests its rolled degree; distance ties use stable IDs.
export function generateGrandBeaconLanes(systems,gates,requested){
 const pos=new Map(systems.map(s=>[s.id,s])),degree=new Map(),lanes=[],pairs=new Set();
 check(gates.every(g=>key(g.id)&&pos.has(g.systemId)&&Number.isInteger(requested[g.id])&&requested[g.id]>=1&&requested[g.id]<=3),'Invalid link rolls');
 const sorted=[...gates].sort(byId);
 for(const a of sorted){
  while((degree.get(a.id)??0)<requested[a.id]){
   const candidates=sorted.filter(b=>b.systemId!==a.systemId&&(degree.get(b.id)??0)<requested[b.id]&&!pairs.has([a.systemId,b.systemId].sort().join(':')))
    .sort((b,c)=>grandHexDistance(pos.get(a.systemId),pos.get(b.systemId))-grandHexDistance(pos.get(a.systemId),pos.get(c.systemId))||byId(b,c));
   check(candidates.length,'Cannot satisfy beacon link rolls');
   const b=candidates[0],pair=[a.systemId,b.systemId].sort().join(':');
   pairs.add(pair);degree.set(a.id,(degree.get(a.id)??0)+1);degree.set(b.id,(degree.get(b.id)??0)+1);
   lanes.push({id:'lane-'+(lanes.length+1),a:a.id,b:b.id});
  }
 }
 return lanes;
}
export function initialiseGrandGeography(state,definition){
 validateGrandEconomy(state);
 check(!state.geography&&definition&&['systems','homeSystems','gates','lanes'].every(k=>Array.isArray(definition[k])),'Geography definition required');
 const next=structuredClone(state),turn=state.economy.turn;
 next.geography={version:1,turn,systems:structuredClone(definition.systems),homeSystems:[...definition.homeSystems],
  gates:definition.gates.map(g=>({...structuredClone(g),status:'active',readyTurn:0,fundedTurn:turn,access:defaultAccess()})),
  lanes:structuredClone(definition.lanes),unknownHexes:structuredClone(definition.unknownHexes??[]),receipts:[]};
 validateGrandGeography(next);return next;
}
function replay(g,id,empireId,fingerprint){
 const r=g.receipts.find(x=>x.id===id);
 if(r)check(r.empireId===empireId&&r.fingerprint===fingerprint,'Geography command ID reused');
 return !!r;
}
function record(g,id,empireId,fingerprint){g.receipts.push({id,empireId,fingerprint,turn:g.turn});}
function ready(state){
 const g=validateGrandGeography(state);
 check(state.members.every(m=>m.status==='accepted')&&g.turn===state.economy.turn,'Strategic boundary unavailable');return g;
}
function pay(state,id,empireId,cost,source){
 let next=state;
 for(const [resource,amount] of Object.entries(cost))if(amount)next=chargeGrandResource(next,{id:'geo_'+id+'_'+resource,empireId,resource,exact100:amount*100,source});
 return structuredClone(next);
}
export function changeGrandGateAccess(state,empireId,cmd){
 const g=ready(state);
 check(cmd&&key(cmd.id)&&key(cmd.gateId),'Invalid gate command');validateAccess(state,cmd.access);
 const access={mode:cmd.access.mode,beaconOnline:cmd.access.beaconOnline,permits:[...cmd.access.permits].map(p=>({empireId:p.empireId,fee:p.fee})).sort((a,b)=>a.empireId<b.empireId?-1:a.empireId>b.empireId?1:0)};
 const fingerprint=JSON.stringify(['access',cmd.gateId,access]);
 if(replay(g,cmd.id,empireId,fingerprint))return state;
 const gate=g.gates.find(x=>x.id===cmd.gateId);
 check(gate&&gateOwner(state,gate)===empireId,'Gate unavailable');
 const next=structuredClone(state);next.geography.gates.find(x=>x.id===gate.id).access=access;
 record(next.geography,cmd.id,empireId,fingerprint);bump(next,state);validateGrandGeography(next);return next;
}
export function orderGrandGateWorks(state,empireId,cmd){
 const g=ready(state);
 check(cmd&&key(cmd.id)&&['build','upgrade'].includes(cmd.action)&&key(cmd.gateId),'Invalid gate works');
 const fingerprint=JSON.stringify([cmd.action,cmd.gateId,cmd.action==='build'?cmd.systemId:null,cmd.action==='build'?cmd.bodyId:null]);
 if(replay(g,cmd.id,empireId,fingerprint))return state;
 const p=grandGateProfile();
 if(cmd.action==='build'){
  check(!g.gates.some(x=>x.id===cmd.gateId)&&state.systems.some(s=>s.id===cmd.systemId&&s.ownerEmpireId===empireId&&s.bodies.some(b=>b.id===cmd.bodyId)),'Invalid gate location');
  const next=pay(state,cmd.id,empireId,{ore:p.ore,haOre:p.haOre,credits:p.credits},'gate construction '+cmd.id);
  next.geography.gates.push({id:cmd.gateId,systemId:cmd.systemId,bodyId:cmd.bodyId,capacity:4,status:'building',readyTurn:g.turn+p.turns,fundedTurn:g.turn,access:defaultAccess()});
  record(next.geography,cmd.id,empireId,fingerprint);bump(next,state);validateGrandGeography(next);return next;
 }
 const gate=g.gates.find(x=>x.id===cmd.gateId);
 check(gate&&gateOwner(state,gate)===empireId&&gate.status==='active'&&gate.capacity===4,'Gate cannot be upgraded');
 const next=pay(state,cmd.id,empireId,{ore:p.upgradeOre,credits:p.upgradeCredits},'gate upgrade '+cmd.id);
 const target=next.geography.gates.find(x=>x.id===gate.id);
 target.status='upgrading';target.readyTurn=g.turn+p.upgradeTurns;
 record(next.geography,cmd.id,empireId,fingerprint);bump(next,state);validateGrandGeography(next);return next;
}
// Link creation is an internal scenario ruling. No player can create arbitrary links.
export function linkGrandBeacons(state,cmd){
 const g=ready(state);
 check(cmd&&key(cmd.id)&&key(cmd.a)&&key(cmd.b),'Invalid beacon ruling');
 const prior=g.lanes.find(l=>l.id===cmd.id);
 if(prior){check(prior.a===cmd.a&&prior.b===cmd.b,'Lane ID reused');return state;}
 const next=structuredClone(state);next.geography.lanes.push({id:cmd.id,a:cmd.a,b:cmd.b});
 validateGrandGeography(next);bump(next,state);return next;
}
function entryFee(state,gate,empireId){
 if(gate.status!=='active'||!gate.access.beaconOnline||gate.fundedTurn!==state.geography.turn)return null;
 if(gateOwner(state,gate)===empireId)return 0;
 if(gate.access.mode==='open')return 0;
 if(gate.access.mode==='restricted')return gate.access.permits.find(p=>p.empireId===empireId)?.fee??null;
 return null;
}
function exitAvailable(state,gate){
 return gate.status==='active'&&gate.access.beaconOnline&&gate.fundedTurn===state.geography.turn;
}
// A route is a quote, not a movement order. Minimise hops, then entry fees,
// then stable lane IDs. Locked gates still allow exit from hyperspace.
export function quoteGrandBeaconRoute(state,empireId,from,to,allowedSystems=null){
 const g=validateGrandGeography(state);
 check(state.empires.some(e=>e.id===empireId)&&g.systems.some(s=>s.id===from)&&g.systems.some(s=>s.id===to),'Invalid route');
 if(allowedSystems&&(!allowedSystems.has(from)||!allowedSystems.has(to)))return null;
 if(from===to)return {systems:[from],legs:[],feePerShip:0};
 const gates=new Map(g.gates.map(x=>[x.id,x])),queue=[{systems:[from],legs:[],feePerShip:0}],seen=new Set();
 while(queue.length){
  queue.sort((a,b)=>a.legs.length-b.legs.length||a.feePerShip-b.feePerShip||(JSON.stringify(a.legs)<JSON.stringify(b.legs)?-1:JSON.stringify(a.legs)>JSON.stringify(b.legs)?1:0));
  const path=queue.shift(),current=path.systems.at(-1);
  if(seen.has(current))continue;seen.add(current);
  if(current===to)return path;
  for(const lane of [...g.lanes].sort(byId)){
   const a=gates.get(lane.a),b=gates.get(lane.b),origin=a.systemId===current?a:b.systemId===current?b:null;
   if(!origin)continue;
   const dest=origin===a?b:a,fee=entryFee(state,origin,empireId);
   if(fee===null||!exitAvailable(state,dest)||seen.has(dest.systemId)||(allowedSystems&&!allowedSystems.has(dest.systemId)))continue;
   queue.push({systems:[...path.systems,dest.systemId],legs:[...path.legs,{laneId:lane.id,fromGateId:origin.id,toGateId:dest.id,fee}],feePerShip:path.feePerShip+fee});
  }
 }
 return null;
}
// Internal boundary for a separately authorised movement resolver. The caller
// must validate fleet location, ship count and movement timing before invocation.
export function recordGrandGateTransit(state,empireId,cmd){
 const g=ready(state);
 check(cmd&&key(cmd.id)&&key(cmd.from)&&key(cmd.to)&&nat(cmd.ships)&&cmd.ships>0,'Invalid transit');
 check(state.empires.some(e=>e.id===empireId),'Unknown empire');
 const fingerprint=JSON.stringify(['transit',cmd.from,cmd.to,cmd.ships]);
 if(replay(g,cmd.id,empireId,fingerprint))return state;
 const route=quoteGrandBeaconRoute(state,empireId,cmd.from,cmd.to);
 check(route&&route.legs.length,'No available beacon route');
 let next=structuredClone(state);
 for(let i=0;i<route.legs.length;i++){
  const leg=route.legs[i],gate=g.gates.find(x=>x.id===leg.fromGateId),recipient=gateOwner(state,gate);
  const amount=leg.fee*cmd.ships;
  check(Number.isSafeInteger(amount),'Transit fee overflow');
  if(amount&&recipient&&recipient!==empireId)next=transferGrandCredits(next,{id:'transit_'+cmd.id+'_'+i,from:empireId,to:recipient,amount,source:'beacon transit '+cmd.id});
 }
 record(next.geography,cmd.id,empireId,fingerprint);bump(next,state);validateGrandGeography(next);return next;
}
export function advanceGrandGeography(state,turn){
 const g=validateGrandGeography(state);
 check(nat(turn)&&turn>0&&turn===state.economy.turn,'Resolve economic upkeep first');
 if(turn===g.turn)return state;
 check(turn===g.turn+1,'Geography turns must be consecutive');
 let next=structuredClone(state);
 for(const original of [...g.gates].sort(byId)){
  let gate=next.geography.gates.find(x=>x.id===original.id);
  if(gate.status!=='active'&&gate.readyTurn<=turn){
   if(gate.status==='upgrading')gate.capacity=6;
   gate.status='active';gate.readyTurn=0;
  }
  if(gate.status==='building')continue;
  const owner=gateOwner(next,gate),cost=gate.capacity===6?200:150;
  const account=next.economy.accounts.find(a=>a.empireId===owner);
  if(!account||account.balance.maintenance<cost)continue;
  next=chargeGrandResource(next,{id:'gate_maint_'+turn+'_'+gate.id,empireId:owner,resource:'maintenance',exact100:cost*100,source:'gate upkeep '+gate.id});
  gate=next.geography.gates.find(x=>x.id===original.id);gate.fundedTurn=turn;
 }
 next.geography.turn=turn;bump(next,state);validateGrandGeography(next);return next;
}
// Called by territory adjudication. New controllers must explicitly open access.
export function resetGrandGateAccess(state,systemId){
 for(const gate of state.geography?.gates??[])if(gate.systemId===systemId)gate.access={mode:'locked',beaconOnline:true,permits:[]};
}
export function grandGeographyView(state,empireId){
 if(!state.geography)return null;
 const g=validateGrandGeography(state);
 return structuredClone({version:g.version,turn:g.turn,systems:g.systems,homeSystems:g.homeSystems,lanes:g.lanes,unknownHexes:g.unknownHexes??[],
  gates:g.gates.map(x=>gateOwner(state,x)===empireId?x:{id:x.id,systemId:x.systemId,bodyId:x.bodyId,capacity:x.capacity,status:x.status,beaconOnline:x.access.beaconOnline,funded:x.fundedTurn===g.turn}),
  receipts:g.receipts.filter(r=>r.empireId===empireId)});
}

// Chapter 14.6.3 orders bodies by their persisted creation order.
export function grandLocalDistance(state,systemId,fromBodyId,toBodyId){
 const system=state.systems.find(s=>s.id===systemId);
 check(system,'Unknown system');
 const a=system.bodies.findIndex(b=>b.id===fromBodyId),b=system.bodies.findIndex(b=>b.id===toBodyId);
 check(a>=0&&b>=0,'Unknown body');return Math.abs(a-b);
}
export function grandNormalSpaceSpeed(hyperspaceSpeed){
 check(nat(hyperspaceSpeed),'Invalid hyperspace speed');return Math.ceil(hyperspaceSpeed/2);
}
export function grandCoherentSpeed(speeds){
 check(Array.isArray(speeds)&&speeds.length>0&&speeds.every(nat),'Invalid ship speeds');return Math.min(...speeds);
}
export function grandSystemBodyCount(roll){
 check(Number.isInteger(roll)&&roll>=1&&roll<=10,'Invalid system roll');return roll+1;
}

// Generate a bounded axial rectangle using a deterministic scenario seed.
// Unknown hexes retain only their coordinates until a later exploration ruling.
export function generateGrandGalaxy({width,height,seed}){
 check(Number.isInteger(width)&&width>0&&width<=100&&Number.isInteger(height)&&height>0&&height<=100&&
  Number.isInteger(seed)&&seed>0&&seed<=0xffffffff,'Invalid galaxy parameters');
 let rng=seed>>>0;
 function die(sides){
  // Rejection sampling avoids modulo bias for the supplied 32-bit stream.
  const limit=Math.floor(0x100000000/sides)*sides;
  do {rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;rng>>>=0;}while(rng>=limit);
  return rng%sides+1;
 }
 const systems=[],positions=[],gates=[],unknownHexes=[],requested={};
 for(let r=0;r<height;r++)for(let q=0;q<width;q++){
  const contents=grandHexContents(die(10));
  if(contents==='unknown'){unknownHexes.push({q,r});continue;}
  if(contents==='empty')continue;
  const id='system-'+q+'-'+r,bodies=[];
  const count=grandSystemBodyCount(die(10));
  for(let n=1;n<=count;n++)bodies.push({id:id+'-body-'+n,name:'Body '+n,kind:grandBodyKind(die(10),die(10))});
  const organic=bodies.filter(b=>['terrestrial','oceanic'].includes(b.kind)).length;
  systems.push({id,name:'System '+q+','+r,ownerEmpireId:null,bodies});
  positions.push({id,q,r});
  const gateRoll=die(10),adjusted=gateRoll+(organic>=2?1:organic===0?-2:0);
  const countG=grandInitialGateCount(gateRoll,adjusted>8?die(2):null,organic);
  for(let n=1;n<=countG;n++){
   const gateId=id+'-gate-'+n;
   gates.push({id:gateId,systemId:id,bodyId:bodies[die(bodies.length)-1].id,capacity:4});
   requested[gateId]=die(3);
  }
 }
 return {seed,finalSeed:rng,systems,positions,gates,unknownHexes,requested};
}
