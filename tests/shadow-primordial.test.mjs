import test from 'node:test';
import assert from 'node:assert/strict';
import {isNativePrimordial,hasPrimordialShadow,primordialUpgradeQuote,buildPrimordialShadow,primordialProfileIssues,shadowPain,primordialPilotProtection,primordialTelepathVulnerability,shadowTelepathCost,validateShadowEra,reviewedShadowDeploymentHull,autonomousShadowModifiers,diffuserIncreaseQuote,additionalTendrilQuote,planShadowEnhancements,shadowPrimordialRoster,shadowFighterControl,autonomousShadowPurchase,shadowEnhancementIssues} from '../shared/shadow-primordial.mjs';
const copy=x=>JSON.parse(JSON.stringify(x)),baseHull={"id":"shadow-cruiser","name":"Shadow Cruiser","class":"capital","combatPoints":2750,"serviceLabel":"Ancient","initiativeBonus":2,"source":{"sha256":"86ae9bec7c12802ec61aeeb85f0ace54634d14ed764f0664db3c966b46649343"},"shadow":{"primaryOnly":true,"integratedPilot":true,"diffusers":[{"systemId":"p","side":"port","dischargeRate":15,"tendrils":[{"id":"p1","capacity":15},{"id":"p2","capacity":10}]},{"systemId":"s","side":"starboard","dischargeRate":15,"tendrils":[{"id":"s1","capacity":15},{"id":"s2","capacity":10}]}]},"weaponMounts":[{"id":"w","weaponId":"molecular-slicer-beam"}],"weapons":[{"id":"molecular-slicer-beam","powerRequired":12}],"scs":{"systems":[{"id":"w","kind":"weapon","weaponCardId":"molecular-slicer-beam","powerRequired":12,"boxes":12}]}},native={"id":"shadow-battlecruiser","name":"Shadow Battle Cruiser","class":"capital","combatPoints":4925,"serviceLabel":"Primordial","initiativeBonus":3,"source":{"sha256":"da3fd6e96157a08b18e1712ca15e34c6d7a2ab40b88ea9306355842896f1e4aa"},"shadow":{"primaryOnly":true,"integratedPilot":true,"diffusers":[{"systemId":"p","side":"port","dischargeRate":15,"tendrils":[{"id":"p1","capacity":15},{"id":"p2","capacity":10}]},{"systemId":"s","side":"starboard","dischargeRate":15,"tendrils":[{"id":"s1","capacity":15},{"id":"s2","capacity":10}]}]},"weaponMounts":[{"id":"w","weaponId":"molecular-slicer-beam"}],"weapons":[{"id":"molecular-slicer-beam","powerRequired":12}],"scs":{"systems":[{"id":"w","kind":"weapon","weaponCardId":"molecular-slicer-beam","powerRequired":12,"boxes":12}]},"limitedDeploymentPercent":33},resolver=id=>({id,powerRequired:id==='heavy-molecular-slicer-beam'?16:12,verification:{sourceReviewed:true}}),eq=(a,b)=>assert.deepEqual(a,b),throws=f=>assert.throws(f),patrolHash="ddd2cee843250f9122eec15be5f889624855ccbd0c28e3246f083cac7e2729b1",destroyerHash="a83a192f6993ce7c4df4f7f8ea53ece66148e6707967adbf222828e427ed71d4";
test("exact Ancient hull upgrade cost and initiative",()=>{eq(primordialUpgradeQuote(baseHull),{basePoints:2750,upgradePoints:550,combatPoints:3300,initiativeBonus:3,weaponUpgrades:[{mountId:'w',from:'molecular-slicer-beam',to:'heavy-molecular-slicer-beam'}]});});
test("source eligibility includes patrol and excludes medium destroyers",()=>{const p={...baseHull,class:'heavy_combat',combatPoints:950,initiativeBonus:8,source:{sha256:patrolHash}},d={...baseHull,class:'medium',combatPoints:1250,source:{sha256:destroyerHash}};eq(primordialUpgradeQuote(p).combatPoints,1140);throws(()=>primordialUpgradeQuote(d));throws(()=>validateShadowEra(d,'primordial'));eq(validateShadowEra(d,'ancient'),true);});
test("native Battle Cruiser no double upgrade and 33 percent restriction",()=>{eq(hasPrimordialShadow(native),true);eq(primordialProfileIssues(native),[]);throws(()=>primordialUpgradeQuote(native));eq(reviewedShadowDeploymentHull(native).limitedDeploymentPercent,33);eq(validateShadowEra(native,'ancient'),true);});
test("upgraded beams preserve physical mount and don't cascade light to heavy",()=>{const h=copy(baseHull);h.weaponMounts.push({id:'l',weaponId:'light-molecular-slicer-beam'});h.weapons.push({id:'light-molecular-slicer-beam',powerRequired:10});h.scs.systems.push({id:'l',kind:'weapon',weaponCardId:'light-molecular-slicer-beam',powerRequired:10,boxes:6});const n=buildPrimordialShadow(h,resolver);eq(n.weaponMounts.map(m=>m.weaponId),['heavy-molecular-slicer-beam','molecular-slicer-beam']);eq(n.scs.systems.map(s=>[s.weaponCardId,s.powerRequired,s.boxes]),[['heavy-molecular-slicer-beam',16,12],['molecular-slicer-beam',12,6]]);eq(n.selectable,false);eq(h.weaponMounts[0].weaponId,'molecular-slicer-beam');eq(primordialProfileIssues(n),[]);throws(()=>buildPrimordialShadow(n,resolver));});
test("pain threshold includes destroyed tendril capacity",()=>{eq([shadowPain(baseHull,19,1),shadowPain(native,19,0),shadowPain(native,19,1),shadowPain(native,25,15)],[2,0,1,2]);});
test("first penetrating pilot damage point ignored once per game",()=>{const first=primordialPilotProtection(native,{}, {kind:'pilot'},4);eq(first,{penetrating:3,ignored:1,primordialPilotHitIgnored:true});eq(primordialPilotProtection(native,first,{kind:'pilot'},4),{penetrating:4,ignored:0});eq(primordialPilotProtection(native,{}, {kind:'sensor'},5).ignored,0);eq(primordialPilotProtection(baseHull,{}, {kind:'pilot'},5).ignored,0);eq(primordialPilotProtection(native,{}, {kind:'pilot'},0).ignored,0);});
test("telepathy exceptions and P-rating cost",()=>{eq(primordialTelepathVulnerability(native,{telepathTradition:'vorlon'}),false);eq(primordialTelepathVulnerability(native,{}),false);for(const telepathTradition of ['triad','mindriders','lorien'])eq(primordialTelepathVulnerability(native,{telepathTradition}),true);eq(primordialTelepathVulnerability(baseHull,{}),true);eq(shadowTelepathCost(native,7),350);throws(()=>shadowTelepathCost(native,16));});
test("autonomous fighter penalties only for Shadow flight",()=>{eq(autonomousShadowModifiers({flightType:'shadow-medium-fighter-v2-2e-sf',shadowAutonomous:true}),{initiative:-3,offensive:-2});eq(autonomousShadowModifiers({flightType:'other',shadowAutonomous:true}),{initiative:0,offensive:0});});
test("published diffuser increase example",()=>{const q=diffuserIncreaseQuote(baseHull,{portId:'p',starboardId:'s',increase:3});eq([q.newRate,q.points],[18,255]);throws(()=>diffuserIncreaseQuote(baseHull,{portId:'p',starboardId:'s',increase:6}));throws(()=>diffuserIncreaseQuote(baseHull,{portId:'s',starboardId:'p',increase:1}));});
test("one symmetric extra tendril pair limited by smallest original tendril",()=>{eq(additionalTendrilQuote(baseHull,{portId:'p',starboardId:'s',capacity:10}).points,150);throws(()=>additionalTendrilQuote(baseHull,{portId:'p',starboardId:'s',capacity:15}));throws(()=>additionalTendrilQuote(baseHull,{portId:'p',starboardId:'s',capacity:7}));});
test("combined enhancement plan retains original and is gated",()=>{const n=planShadowEnhancements(baseHull,{diffuserIncreases:[{portId:'p',starboardId:'s',increase:3}],additionalTendrils:{portId:'p',starboardId:'s',capacity:10}});eq(n.shadowEnhancements.points,435);eq(n.shadow.diffusers.map(d=>[d.dischargeRate,d.tendrils.at(-1).capacity]),[[18,10],[18,10]]);eq(n.combatPoints,3185);eq(baseHull.shadow.diffusers[0].tendrils.length,2);throws(()=>planShadowEnhancements(n,{}));throws(()=>planShadowEnhancements(baseHull,{diffuserIncreases:[{portId:'p',starboardId:'s',increase:3},{portId:'p',starboardId:'s',increase:3}]}));});

test('original roster, no double valuation, source initiative bonuses',()=>{eq(shadowPrimordialRoster().map(x=>[x.name,x.combatPoints,x.initiativeBonus]),[['Shadow Cruiser',3300,3],['Shadow Carrier',3600,3],['Shadow Dreadnought',5100,3],['Shadow Patrol Cruiser',1140,9],['Shadow Battle Cruiser',4925,3]]);});
test('autonomous control is determined by actual parent presence',()=>{const f={flightType:'shadow-medium-fighter-v2-2e-sf',carrierId:'c'},c={id:'c',alive:true};eq(shadowFighterControl(f,[c],u=>u.alive).shadowAutonomous,false);eq(shadowFighterControl(f,[{...c,alive:false}],u=>u.alive).shadowAutonomous,true);eq(shadowFighterControl(f,[],u=>u.alive).shadowAutonomous,true);eq(shadowFighterControl({...f,flightType:'other'},[],()=>false).shadowAutonomous,undefined);eq(autonomousShadowPurchase(6),{count:6,points:900,linkedStructureBoxes:0,initiativeBonus:17,offensiveBonus:6});throws(()=>autonomousShadowPurchase(7));});

test('enhancements combine with Primordial valuation without reapplying the age upgrade',()=>{const n=buildPrimordialShadow(baseHull,resolver),e=planShadowEnhancements(n,{diffuserIncreases:[{portId:'p',starboardId:'s',increase:3}],additionalTendrils:{portId:'p',starboardId:'s',capacity:10}});eq(e.combatPoints,3735);eq(e.id!==n.id,true);eq(primordialProfileIssues(e),[]);eq(shadowEnhancementIssues(e),[]);const changed=copy(e);changed.shadowEnhancements.points--;eq(shadowEnhancementIssues(changed).length,1);eq(primordialProfileIssues(changed).length,1);const b=planShadowEnhancements(native,{diffuserIncreases:[{portId:'p',starboardId:'s',increase:1}]});eq(b.combatPoints,5005);eq(primordialProfileIssues(b),[]);eq(shadowEnhancementIssues(b),[]);});
test('native source cannot omit the actual pilot capability',()=>{const n=copy(native);n.shadow.integratedPilot=false;eq(primordialProfileIssues(n).length>0,true);});

import {readFileSync} from 'node:fs';
import {derivedPrimordialProfileIssues,isDerivedPrimordialSource} from '../shared/shadow-primordial-derived.mjs';
import {reviewedShadowCapitalProfile} from '../shared/shadow-capital-profile.mjs';
import {reviewedShadowPatrolProfile} from '../shared/shadow-patrol-profile.mjs';
import {validateShipSchema} from '../scripts/ship-import-schema.mjs';
const derivedIds=['shadow-patrol-cruiser-v1-2e-wa','shadow-cruiser-v2-2e-sf','shadow-carrier-v2-2e-sf','shadow-dreadnought-v2-2e-sf'];
test('four independent Primordial candidates retain exact source geometry and derived power',()=>{
 for(const [i,base] of derivedIds.entries()){
  const id=base+'-primordial',dir=new URL('../ship-imports-pending/'+id+'/',import.meta.url),h=JSON.parse(readFileSync(new URL('ship-draft.json',dir),'utf8'));
  assert.equal(h.id,id);assert.equal(h.extraPower,[-2,-4,-1,-8][i]);assert.equal(h.combatPoints,[1140,3300,3600,5100][i]);
  assert.equal(h.selectable,false);assert.equal(h.automaticCombatReady,false);
  assert.equal(isDerivedPrimordialSource(h),true);assert.deepEqual(derivedPrimordialProfileIssues(h),[]);assert.deepEqual(primordialProfileIssues(h),[]);
  assert.equal(i===0?reviewedShadowPatrolProfile(h):reviewedShadowCapitalProfile(h),true);
  const raw=copy(h);delete raw.importContractVersion;assert.deepEqual(validateShipSchema(raw).issues,[]);
  assert.equal(h.scs.systems.reduce((n,s)=>n+s.boxes,0),[180,233,256,343][i]);
  for(const alter of [n=>n.extraPower++,n=>n.weaponMounts[0].weaponId='light-molecular-slicer-beam',n=>n.scs.systems[0].damageBoxes[0].rect[0]++,n=>n.primordialUpgrade.weaponUpgrades.pop()]){
   const n=copy(h);alter(n);assert.ok(derivedPrimordialProfileIssues(n).length,id);
  }
  for(const suffix of ['-live.svg','-v1-schematic.svg'])assert.match(readFileSync(new URL(id+suffix,dir),'utf8'),/viewBox="0 0 612 792"/);
 }
});

import {prepareShip} from '../scripts/import-ship.mjs';
test('Primordial drafts pass ordinary importer preflight without activation',()=>{
 for(const base of derivedIds){
  const id=base+'-primordial',raw=JSON.parse(readFileSync(new URL('../ship-imports-pending/'+id+'/ship-draft.json',import.meta.url),'utf8'));
  delete raw.importContractVersion;
  const hull=prepareShip(raw,HULL_PROFILES.filter(h=>h.id!==id));
  assert.equal(hull.selectable,false);assert.equal(hull.automaticCombatReady,false);
  assert.equal(hull.modelUrl,raw.modelUrl);
  assert.deepEqual(derivedPrimordialProfileIssues(hull),[]);
 }
});

import {calculateReactorBudget,generalSystemPower,passivePowerChoices} from '../shared/advanced-ship-state.mjs';
import {shipCapabilityReport} from '../scripts/ship-capability-report.mjs';
import {fleetDeploymentLimits} from '../shared/fleet-setup.mjs';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {slicerProfile,allocateSlicerPool} from '../shared/shadow-stage6-weapons.mjs';
const loadDerived=base=>JSON.parse(readFileSync(new URL('../ship-imports-pending/'+base+'-primordial/ship-draft.json',import.meta.url),'utf8'));
test('all four derived hulls retain reactor output and require legal power deactivation',()=>{
 for(const base of derivedIds){
  const raw=loadDerived(base);delete raw.importContractVersion;
  const h=prepareShip(raw,HULL_PROFILES.filter(h=>h.id!==raw.id)),ancient=HULL_PROFILES.find(x=>x.id===base);
  assert.ok(ancient);
  const sum=x=>Object.values(generalSystemPower(x)).reduce((a,b)=>a+b,0);
  assert.equal(sum(h)+h.extraPower,sum(ancient)+ancient.extraPower);
  assert.throws(()=>calculateReactorBudget({hull:h}),/shortage/i);
  const fixed=generalSystemPower(h),slicers=new Set(h.primordialUpgrade.weaponUpgrades.map(x=>x.mountId));
  let released=0;const deactivated=[];
  for(const [id,p] of Object.entries(fixed).filter(([id,p])=>!slicers.has(id)&&p>0)){
   if(released>=-h.extraPower)break;deactivated.push(id);released+=p;
  }
  assert.ok(released>=-h.extraPower,'At least one legal power plan keeps the upgraded slicer powered: '+h.id);
  const budget=calculateReactorBudget({hull:h,deactivated});
  assert.equal(budget.reactorShutdown,false);assert.equal(budget.availablePower,released+h.extraPower);
  for(const u of h.primordialUpgrade.weaponUpgrades){
   const card=h.weapons.find(w=>w.id===u.to),profile=slicerProfile(card,3);
   const mode=profile.modes[0],segments=allocateSlicerPool({weapon:card,charge:3,segments:[{role:'offensive',order:1,dice:profile.dice,constant:profile.constant,mode}]});
   assert.equal(segments[0].formula.count,profile.dice);assert.equal(segments[0].formula.bonus,profile.constant);
  }
  assert.deepEqual(shipCapabilityReport(raw,{existing:HULL_PROFILES}).activation.blockers,[],h.id);
 }
});
test('Ancient and Primordial Carrier and Dreadnought share each source deployment cap',()=>{
 for(const base of derivedIds.slice(2)){
  const ancient=HULL_PROFILES.find(x=>x.id===base),variant=loadDerived(base),filler=HULL_PROFILES.find(x=>x.id===derivedIds[1]);
  const lookup=id=>[ancient,variant,filler].find(h=>h.id===id),members=[{user_id:'p1'}];
  const entries=ids=>ids.map(catalogId=>({catalogId,ownerId:'p1',firstOneEra:'ancient'}));
  assert.throws(()=>fleetDeploymentLimits(entries([base,variant.id,filler.id]),members,lookup),/Limited Deployment/);
  assert.equal(fleetDeploymentLimits(entries([base,variant.id,filler.id,filler.id]),members,lookup),true);
 }
});

import {getBuiltinShip,listBuiltinShips} from '../shared/ship-catalog.mjs';
import {hullAssets} from '../shared/ship-assets.mjs';
import {IMPORTED_SHIP_DEFINITIONS,IMPORTED_SHIP_SOURCES} from '../shared/imported-ships.mjs';
import {verifyActivation} from '../scripts/verify-ship-activation.mjs';
import {validateFleet,defaultFleetPosition,fleetTotals} from '../shared/fleet-setup.mjs';
import {simulateBattle} from '../scripts/ai-battle-simulation.mjs';
test('four independent source-reviewed hulls are registered and accepted by the actual fleet builder',async()=>{
 const catalogue=listBuiltinShips().filter(h=>h.selectable&&h.automaticCombatReady),players=['red','blue'].map(user_id=>({user_id,role:'player'}));
 const entries=derivedIds.map((base,i)=>{
  const id=base+'-primordial',h=getBuiltinShip(id),original=getBuiltinShip(base),raw=IMPORTED_SHIP_DEFINITIONS.find(s=>s.id===id),source=IMPORTED_SHIP_SOURCES.find(s=>s.id===id);
  assert.ok(catalogue.some(s=>s.id===id));assert.ok(catalogue.some(s=>s.id===base));
  assert.equal(raw.selectable,false);assert.equal(raw.automaticCombatReady,false);assert.equal(raw.activationEvidence,undefined);
  assert.equal(h.activationEvidence.approvalMode,'source-reviewed');assert.deepEqual(derivedPrimordialProfileIssues(h),[]);
  assert.equal(h.modelUrl,original.modelUrl);assert.notEqual(h.scsImage,original.scsImage);assert.equal(hullAssets(id).scsImage,h.scsImage);
  assert.equal(h.historicalRefitOf,base);assert.equal(h.combatPoints,original.combatPoints*6/5);
  assert.equal(h.hangar.fighters,original.hangar.fighters);
  assert.equal(source.selectable,true);assert.equal(source.automaticCombatReady,true);
  return {ownerId:'red',catalogId:id,fighterFlights:h.hangar.fighters?{'shadow-medium-fighter-v2-2e-sf':1}:{},...defaultFleetPosition(0,i,'standard','free')};
 });
 for(const base of derivedIds){const h=IMPORTED_SHIP_SOURCES.find(s=>s.id===base+'-primordial');assert.deepEqual(await verifyActivation(h),[],h.id);}
 entries.push({ownerId:'blue',catalogId:'centauri-vorchan-v3-2e-sf',fighterFlights:{},...defaultFleetPosition(1,0,'standard','free')});
 assert.equal(validateFleet(entries,players,'standard').length,5);
 assert.equal(fleetTotals(entries,players)[0].points,1140+3300+3600+5100+3*150);
 const native=getBuiltinShip('shadow-battle-cruiser-v1-2e-wa');assert.equal(native.combatPoints,4925);assert.equal(native.primordialUpgrade,undefined);
});
for(const [name,capacity] of [['shadow-primordial-patrol',0],['shadow-primordial-cruiser',6],['shadow-primordial-carrier',24],['shadow-primordial-dreadnought',12]]){
 test(name+' completes production AI turns with its registered hull',()=>{
  const result=simulateBattle(name,{seed:42,turnLimit:3,actionLimit:8000});
  console.log('SHADOW_PRIMORDIAL_REGISTERED '+JSON.stringify(result));
  assert.equal(result.error,null,JSON.stringify(result));assert.ok(['finished','turn-limit'].includes(result.stop));assert.ok(result.completedTurns>=1);assert.deepEqual(result.offBoardLive,[]);
  assert.ok(result.sides.red.shots>0,'Upgraded slicer must fire');
  if(capacity)assert.equal(result.sides.red.shadowBombLaunches,capacity);
 });
}

test('automatic power allocation keeps Primordial slicers and sensors online and falls back after damage',()=>{
 const expected=[['phasing_drive'],['vortex'],['phasing_drive'],['vortex_3']];
 for(const [i,base] of derivedIds.entries()){
  const h=HULL_PROFILES.find(s=>s.id===base+'-primordial'),trial={condition:{damage:{},effects:{}}};
  const normal=passivePowerChoices(h,trial,1);
  assert.deepEqual(normal.deactivated,expected[i],h.id);
  assert.equal(normal.shutdown,false,h.id);
  assert.equal(calculateReactorBudget({hull:h,deactivated:normal.deactivated}).reactorShutdown,false,h.id);
  assert.ok(h.primordialUpgrade.weaponUpgrades.every(u=>!normal.deactivated.includes(u.mountId)),h.id);
  assert.ok(!normal.deactivated.includes('sensors'),h.id);
  const unavailable=h.scs.systems.filter(s=>s.kind==='phasing-drive'||s.kind==='weapon'&&s.weaponCardId==='vortex-disruptor').map(s=>s.id);
  const damaged=passivePowerChoices(h,trial,2,unavailable);
  assert.ok(damaged.deactivated.every(id=>!unavailable.includes(id)),h.id);
  assert.ok(damaged.deactivated.includes('sensors'),h.id);
  assert.equal(calculateReactorBudget({hull:h,deactivated:damaged.deactivated,destroyedSystems:unavailable,shutdown:damaged.shutdown,allowShutdown:true}).reactorShutdown,damaged.shutdown,h.id);
 }
});
