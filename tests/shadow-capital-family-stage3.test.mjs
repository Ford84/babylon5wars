import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {capitalCandidateFromLayout} from '../shared/shadow-capital-family-source.mjs';
import {fighterBombCarrierIssues,fighterBombCarrierProfile,fighterBombPurchaseCount,fighterBombFlightSizes,reviewedShadowFighterCarrier} from '../shared/shadow-fighter-bomb-carrier.mjs';
import {initialBombLedger,launchBomb,bombAvailability,loseBombFighter,recoverBombFighter,syncBombStructure,initialFighterDiffusers} from '../shared/shadow-fighter-bombs.mjs';
import {slicerProfile,allocateSlicerPool,vortexAttack} from '../shared/shadow-stage6-weapons.mjs';
import {gateImportedActivation} from '../shared/ship-activation.mjs';
import {SHADOW_MEDIUM_FIGHTER_SOURCE} from '../shared/shadow-medium-fighter-source.mjs';
const cases=[
 ['cruiser',2750,6,233,40,18,160,15,2,null],
 ['carrier',3000,24,256,50,18,160,15,1,33],
 ['dreadnought',4250,12,343,72,24,230,25,4,33]
];
const originDigest=rs=>createHash('sha256').update(rs.map(r=>r.slice(0,2).map(x=>x.toFixed(3)).join(',')).sort().join('\n')).digest('hex');
for(const [name,cp,cap,boxes,structure,thrust,tendrilCapacity,rate,mountCount,limited] of cases){
 const layout=JSON.parse(readFileSync(new URL('../ship-imports-pending/shadow-'+name+'-v2-2e-sf/stage3-layout.json',import.meta.url)));
 const h=capitalCandidateFromLayout(layout);
 test(name+' original vector and physical mapping',()=>{
  const cells=h.scs.systems.flatMap(s=>s.damageBoxes.map(b=>b.rect)),tendrils=h.shadowEquipment.segments.map(t=>t.recordRect);
  assert.equal(cells.length,boxes);assert.equal(new Set(cells.map(JSON.stringify)).size,boxes);assert.ok(cells.every(r=>r[0]>=0&&r[1]>=0&&r[2]<=612&&r[3]<=792&&Math.abs(r[2]-r[0]-6.75)<.002&&Math.abs(r[3]-r[1]-6.75)<.002));
  assert.equal(originDigest(cells),layout.geometryEvidence.cellOriginSha256);assert.equal(tendrils.length,20);assert.equal(originDigest(tendrils),layout.geometryEvidence.tendrilOriginSha256);
  assert.equal(h.combatPoints,cp);assert.equal(h.hangar.fighters,cap);assert.equal(h.hangar.shuttles,0);assert.equal(h.limitedDeploymentPercent??null,limited);
  assert.equal(h.scs.systems.filter(s=>s.kind==='thruster').reduce((n,s)=>n+s.iconValue,0),thrust);assert.equal(h.weaponMounts.length,mountCount);
  for(const d of h.shadow.diffusers){assert.equal(d.dischargeRate,rate);assert.equal(d.tendrils.reduce((n,t)=>n+t.capacity,0),tendrilCapacity);}
  assert.deepEqual(h.hitCharts.primary.flatMap(([lo,hi])=>Array.from({length:hi-lo+1},(_,i)=>lo+i)),Array.from({length:20},(_,i)=>i+1));
  for(const row of h.hitCharts.primary.filter(r=>r[2]!=='shadow_reroll'))assert.ok(h.hitLocationOverrides.primary[row[2]].every(id=>h.scs.systems.some(s=>s.id===id)));
  assert.equal(h.selectable,false);assert.equal(reviewedShadowFighterCarrier(h),false);
  assert.equal(gateImportedActivation({...h,importContractVersion:2,selectable:true,automaticCombatReady:true}).selectable,false);
 });
 test(name+' source carrier capacity, launch, recovery and loss',()=>{
  assert.deepEqual(fighterBombCarrierIssues(h),[]);const p=fighterBombCarrierProfile(h);assert.equal(p.structure.boxes,structure);assert.equal(p.capacity,cap);
  assert.deepEqual(fighterBombPurchaseCount(h,cap),{count:cap,points:cap*150});assert.throws(()=>fighterBombPurchaseCount(h,cap+1));
  assert.equal(fighterBombFlightSizes(cap).reduce((n,x)=>n+x,0),cap);
  const base=initialBombLedger({carrierId:h.id,structureId:p.structure.id,structureBoxes:structure,printedCapacity:cap,purchased:cap});
  assert.equal(bombAvailability(base,1).maximum,cap);
  const launched=launchBomb(base,{turn:1,count:cap,range:10,inArc:true});assert.equal(launched.links.length,cap);assert.equal(bombAvailability(launched.ledger,1).maximum,0);
  const f={damage:3,destroyed:false,droppedOut:false,shadowDiffuser:{...initialFighterDiffusers(),tendrils:[2,1]}};
  const returned=recoverBombFighter(launched.ledger,{id:launched.links[0].id,fighter:f,turn:2,landingLegal:true});assert.equal(returned.transfer,6);assert.equal(bombAvailability(returned.ledger,2).maximum,0);assert.equal(bombAvailability(returned.ledger,3).maximum,1);
  const lost=loseBombFighter(returned.ledger,launched.links[1].id);assert.equal(lost.marked,1);assert.equal(lost.structureLost,true);assert.equal(syncBombStructure(lost.ledger,2).ledger.destroyedCells.length,2);
  assert.equal(reviewedShadowFighterCarrier({...h,selectable:true,automaticCombatReady:true}),false);assert.equal(SHADOW_MEDIUM_FIGHTER_SOURCE.selectable,true);
  const invalid=structuredClone(h);invalid.hangar.fighters++;assert.ok(fighterBombCarrierIssues(invalid).length);
 });
}
test('source weapon charge pools and explicit vortex source conflict',()=>{
 assert.deepEqual([1,2,3].map(n=>{const p=slicerProfile('molecular-slicer-beam',n);return [p.dice,p.constant,p.raking]}),[[8,12,15],[12,24,15],[16,36,15]]);
 const segments=allocateSlicerPool({weapon:'molecular-slicer-beam',charge:3,segments:[{order:1,dice:2,constant:6,role:'defensive'},{order:2,dice:14,constant:30,role:'offensive',mode:'Raking'}]});
 assert.equal(segments[0].intercept,-6);assert.equal(segments[1].hitModifier,-1);assert.deepEqual(segments[1].formula,{count:14,sides:10,bonus:30,perHex:0});
 assert.equal(vortexAttack({base:20,range:5,roll:19}).hit,false);assert.equal(vortexAttack({base:24,range:5,roll:19}).hit,true);
});

import {setClientBattleHulls} from '../shared/hull-registry.mjs';
import {newCondition,effectiveCondition} from '../shared/ship-condition.mjs';
import {STAGED_WEAPON_CATALOG} from '../shared/weapon-catalog.mjs';
import {newFighterFlight} from '../shared/centauri-combat-data.mjs';
import {physicalMountArc} from '../shared/weapon-targeting.mjs';
import {initialiseShadowBombCarrier,shadowBombLaunchOptions,validateShadowBombOrder,settleShadowBombOrders,shadowRecoveryOptions,applyShadowFighterRecovery,reconcileShadowBombs} from '../shared/shadow-fighter-bomb-battle.mjs';
for(const [name,,cap,,,thrust] of cases){
 test(name+' actual source systems exercise authoritative Fighter Bomb battle adapters',()=>{
  const layout=JSON.parse(readFileSync(new URL('../ship-imports-pending/shadow-'+name+'-v2-2e-sf/stage3-layout.json',import.meta.url)));
  const carrier=capitalCandidateFromLayout(layout);
  // Test-only scope: the real source layout, not a modified Patrol Cruiser,
  // and the staged cards, without promoting them into the live weapon registry.
  carrier.id='custom-test:shadow-stage3-'+name;
  carrier.weapons=carrier.weapons.map(w=>({...structuredClone(STAGED_WEAPON_CATALOG[w.id]),...w}));
  setClientBattleHulls([carrier]);
  try{
   const u={id:'carrier',owner_id:'p1',q:12,r:12,facing:0,speed:0,private_state:{trial:{
    libraryId:carrier.id,condition:newCondition(carrier.id),
    fighterComplement:fighterBombFlightSizes(cap).map(n=>newFighterFlight(SHADOW_MEDIUM_FIGHTER_SOURCE.id,n)),powerAllocation:{}
   }}};
   const s={ships:[u],fighterFlights:[],turn:1,phase:'fire_commit',operations:true,mapPreset:'standard',declarations:[],journal:[]};
   assert.equal(effectiveCondition(u.private_state.trial,1).freeThrust,thrust);
   initialiseShadowBombCarrier(s,u);
   const o=shadowBombLaunchOptions(s,u);assert.equal(o.ready,true);assert.equal(o.maximum,cap);
   const target=[{q:13,r:12},{q:12,r:13},{q:11,r:13},{q:11,r:12},{q:12,r:11},{q:13,r:11}].find(t=>physicalMountArc({shooter:u,target:t,arc:o.arc}).allowed);
   assert.ok(target);assert.throws(()=>validateShadowBombOrder(s,u,{...target,count:cap+1}));
   s.declarations=[{fire:{fighterBomb:validateShadowBombOrder(s,u,{...target,count:cap})}}];
   settleShadowBombOrders(s);
   assert.deepEqual(s.fighterFlights.map(f=>f.fighters.length),fighterBombFlightSizes(cap));
   assert.equal(shadowBombLaunchOptions(s,u).maximum,0);
   settleShadowBombOrders(s);assert.equal(s.fighterFlights.flatMap(f=>f.fighters).length,cap);
   assert.deepEqual(shadowRecoveryOptions(s,u),[]);
   s.turn=2;s.phase='hangar';
   for(const f of s.fighterFlights){f.q=u.q;f.r=u.r;f.speed=u.speed;}
   const f=s.fighterFlights[0],x=f.fighters[0];x.damage=3;x.shadowDiffuser.tendrils=[2,1];
   const option=shadowRecoveryOptions(s,u).find(v=>v.id===x.shadowBombLink);
   assert.equal(option.transfer,6);assert.equal(option.devices.length,2);
   applyShadowFighterRecovery(s,u,{shadowRecover:[{id:option.id,device:option.devices[0].systemId}]},()=>1);
   const d=u.private_state.trial.condition.damage;
   assert.equal(d.specialist.diffusers.segments.reduce((n,t)=>n+t.stored,0),6);
   assert.equal(d.tracks.primary_structure.marked,0);
   assert.equal(shadowBombLaunchOptions(s,u).maximum,0);
   f.fighters[0].destroyed=true;reconcileShadowBombs(s);
   assert.equal(u.private_state.trial.condition.damage.tracks.primary_structure.marked,1);
   s.turn=3;s.phase='fire_commit';
   assert.equal(shadowBombLaunchOptions(s,u).maximum,1);
   assert.equal(carrier.selectable,false);assert.equal(reviewedShadowFighterCarrier(carrier),false);
  }finally{setClientBattleHulls([]);}
 });
}

import {WEAPON_CATALOG,shipWeapon} from '../shared/weapon-catalog.mjs';
import {shadowVortexBase,vortexDisruptorOptions,validateVortexOrders,settleVortexOrders} from '../shared/shadow-vortex-battle.mjs';
import {validateFireDeclaration} from '../shared/fire-orders.mjs';
test('capital weapon cards use existing shared runtime mechanics, with Vortex excluded from ordinary ship fire',()=>{
 const slicer=WEAPON_CATALOG['molecular-slicer-beam'],vortex=WEAPON_CATALOG['vortex-disruptor'];
 assert.equal(slicer.technologyOrigin,'first-one');assert.equal(slicer.behaviour.rakingVolleySize,15);assert.equal(slicer.behaviour.armourMode,'ignore');assert.equal(slicer.behaviour.interceptable,false);
 assert.equal(vortex.specialRules.jumpPointTargetOnly,true);assert.equal(vortex.verification.registeredForShipFire,false);
 assert.equal(shadowVortexBase({}),20);assert.equal(shadowVortexBase({scenario:{shadowVortexBase:24}}),24);assert.equal(shadowVortexBase({scenario:{shadowVortexBase:22}}),null);
});
test('Cruiser Vortex uses dedicated jump-point route, printed arc, recharge and scenario base',()=>{
 const layout=JSON.parse(readFileSync(new URL('../ship-imports-pending/shadow-cruiser-v2-2e-sf/stage3-layout.json',import.meta.url)));
 const h=capitalCandidateFromLayout(layout);h.id='custom-test:shadow-vortex-stage3';h.weapons=h.weapons.map(w=>shipWeapon(w.id,w.mounts,{technologyOrigin:w.technologyOrigin}));
 setClientBattleHulls([h]);try{
 const u={id:'a',owner_id:'p1',q:12,r:12,facing:0,speed:0,public_state:{libraryId:h.id},private_state:{trial:{libraryId:h.id,condition:newCondition(h.id),powerAllocation:{},weaponReadiness:Object.fromEntries(h.weaponMounts.map(m=>[m.id,{1:{lastFiredTurn:-2,lastActivatedTurn:-1}}]))}}};
 const arc=h.weaponMounts.find(m=>m.weaponId==='vortex-disruptor').arc;
 const point=[{q:12,r:11},{q:13,r:12},{q:11,r:12},{q:12,r:13},{q:13,r:11},{q:11,r:13}].find(t=>physicalMountArc({shooter:u,target:t,arc}).allowed);
 const p={...point,id:'jump',label:'Jump Point',status:'open',activeTurn:1};const state={turn:1,phase:'fire_commit',ships:[u],jumpPoints:[p],scenario:{},journal:[],declarations:[]};
 const opts=vortexDisruptorOptions(state,u);assert.equal(opts.length,1);assert.equal(opts[0].targetNumber,20-opts[0].range);
 state.scenario.shadowVortexBase=24;assert.equal(vortexDisruptorOptions(state,u)[0].targetNumber,24-opts[0].range);delete state.scenario.shadowVortexBase;
 const request={mountId:opts[0].mountId,pointId:p.id};assert.throws(()=>validateVortexOrders(state,u,[request,request]));
 assert.throws(()=>validateFireDeclaration({playerId:'p1',ships:[u],fire:{shots:[{shipId:u.id,mountId:request.mountId,gun:1,role:'offensive',targetId:'ship',mode:'Special',order:1}]},turn:1}),/dedicated vortex orders/);
 state.declarations=[{fire:{vortexOrders:validateVortexOrders(state,u,[request])}}];settleVortexOrders(state,()=>1);assert.equal(p.status,'open');assert.equal(p.disrupted,true);assert.equal(p.forcedClose,true);assert.deepEqual(vortexDisruptorOptions(state,u),[]);assert.equal(u.private_state.trial.weaponReadiness[request.mountId][1].lastFiredTurn,1);p.status='open';delete p.disrupted;delete p.forcedClose;state.turn=2;assert.deepEqual(vortexDisruptorOptions(state,u),[]);state.turn=4;assert.equal(vortexDisruptorOptions(state,u).length,1);
 u.private_state.trial.condition.damage.tracks[request.mountId].marked=h.weaponMounts.find(m=>m.id===request.mountId).damageBoxes;assert.deepEqual(vortexDisruptorOptions(state,u),[]);
 }finally{setClientBattleHulls([]);}
});

import {hullProfile} from '../shared/hull-registry.mjs';
import {fighterPurchase} from '../shared/fleet-setup.mjs';
import {fighterOptionsForCarrier} from '../shared/fighter-catalog.mjs';
import {reviewedShadowCapitalProfile} from '../shared/shadow-capital-profile.mjs';
test('ordinary imported capital hulls verify exact source, purchase, launch, recovery and linked loss',()=>{
 for(const [name,cap] of [['cruiser',6],['carrier',24],['dreadnought',12]]){
  const h=hullProfile('shadow-'+name+'-v2-2e-sf');assert.ok(h.selectable&&h.automaticCombatReady);assert.equal(h.activationEvidence.approvalMode,'source-reviewed');assert.equal(reviewedShadowCapitalProfile(h),true);assert.equal(reviewedShadowFighterCarrier(h),true);assert.ok(fighterOptionsForCarrier(h).some(f=>f.id===SHADOW_MEDIUM_FIGHTER_SOURCE.id));const purchase=fighterPurchase(h,{[SHADOW_MEDIUM_FIGHTER_SOURCE.id]:cap});assert.equal(purchase.points,cap*150);assert.equal(purchase.flights.reduce((n,f)=>n+f.fighters.length,0),cap);assert.throws(()=>fighterPurchase(h,{[SHADOW_MEDIUM_FIGHTER_SOURCE.id]:cap+1}));assert.equal(reviewedShadowFighterCarrier({...h,combatPoints:h.combatPoints+1}),false);
  const u={id:'a',owner_id:'p1',q:12,r:12,facing:0,speed:0,public_state:{libraryId:h.id},private_state:{trial:{libraryId:h.id,condition:newCondition(h.id),powerAllocation:{},weaponReadiness:{},fighterComplement:purchase.flights}}};
  const s={ships:[u],fighterFlights:[],turn:1,phase:'fire_commit',operations:true,mapPreset:'standard',declarations:[],journal:[]};
  initialiseShadowBombCarrier(s,u);const o=shadowBombLaunchOptions(s,u);assert.equal(o.maximum,cap);const target=[{q:13,r:12},{q:12,r:13},{q:11,r:13},{q:11,r:12},{q:12,r:11},{q:13,r:11}].find(t=>physicalMountArc({shooter:u,target:t,arc:o.arc}).allowed);s.declarations=[{fire:{fighterBomb:validateShadowBombOrder(s,u,{...target,count:cap})}}];settleShadowBombOrders(s);assert.equal(s.fighterFlights.flatMap(f=>f.fighters).length,cap);
  s.turn=2;s.phase='hangar';for(const f of s.fighterFlights){f.q=u.q;f.r=u.r;f.speed=u.speed;}const f=s.fighterFlights[0],x=f.fighters[0];x.damage=3;x.shadowDiffuser.tendrils=[2,1];const option=shadowRecoveryOptions(s,u).find(v=>v.id===x.shadowBombLink);assert.equal(option.transfer,6);applyShadowFighterRecovery(s,u,{shadowRecover:[{id:option.id,device:option.devices[0].systemId}]},()=>1);f.fighters[0].destroyed=true;reconcileShadowBombs(s);assert.equal(u.private_state.trial.condition.damage.tracks.primary_structure.marked,1);
 }
});
