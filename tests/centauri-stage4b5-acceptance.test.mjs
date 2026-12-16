import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {setClientBattleHulls,hullProfile} from '../shared/hull-registry.mjs';
import {listBuiltinShips} from '../shared/ship-catalog.mjs';
import {shipWeapon,weaponRecord} from '../shared/weapon-catalog.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {validateVariantCounts} from '../shared/variant-deployment.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {createBattle,battleView} from '../shared/automated-battle.mjs';
import {enableOperations} from '../shared/operations-initialisation.mjs';
import {applyHangar,hangarOptions} from '../shared/carrier-operations.mjs';
import {applyShuttleVolleys,shuttleDamageState,applyShuttleDamageState} from '../shared/flyer-shuttle.mjs';
import {boardingPurchase} from '../shared/breaching-pod-rules.mjs';
import {minesweeperSourceProfile,isMinesweepingShuttle} from '../shared/minefield-scenario.mjs';
import {validateBattleMineEW,commitBattleMineEW,revealBattleMineEW,observeBattleMineMovement,resetMineDetectionSpend} from '../shared/battle-minefield.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const evidence=read('docs/centauri-phase9h-source.json').records;
const ids=['centauri-seltat-v1-2e-s5','centauri-leevan-v3-2e-wcr'];
const raw=ids.map(id=>read('ship-imports-prepared/'+id+'/ship.json'));
const records=raw.map(h=>({...h,weapons:h.weapons.map(w=>shipWeapon(w.id,w.mounts))}));
const scoped=records.map(h=>({...h,id:'custom-test:'+h.id}));
setClientBattleHulls(scoped);
const players=[{user_id:'p1'},{user_id:'p2'}];
const config={research:true,fields:[{ownerId:'p2',budget:115,zone:[{q:11,r:1}],mines:[{id:'hidden-acar',cardId:'acar-a',q:11,r:1,targetRanges:{medium:1}}]}]};
function battle(h,boarding={}){
 const rows=[{id:'a',owner_id:'p1',label:h.name,q:1,r:1,facing:1},{id:'b',owner_id:'p2',label:'Opponent',q:14,r:14,facing:4}].map(x=>({...x,private_state:{trial:{...newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing),...(x.id==='a'?{libraryId:h.id,shipDataRevision:h.dataRevision,boarding}:{})}}}));
 return createBattle(rows,players,'standard',{operations:true,minefieldResearch:config});
}
const own=s=>s.shuttles.filter(c=>c.carrierId==='a');
const clone=s=>JSON.parse(JSON.stringify(s));
for(const [i,[id,h,source]] of ids.map((id,i)=>[id,records[i],evidence[i]]).entries()){
 const research=scoped[i],p=minesweeperSourceProfile(h);
 test(id+' prepared record retains original tracks, arc identities and printed rates',()=>{
  const result=validateShipRecord(h);assert.equal(result.valid,true,JSON.stringify(result.issues));
  assert.equal(h.source.sha256,source.sha256);assert.equal(h.combatPoints,source.combatPoints);assert.equal(h.sensorStrength,source.systems.find(s=>s.kind==='sensor').iconValue);
  assert.deepEqual(h.scs.systems.map(s=>[s.id,s.armour,s.boxes,s.damageBoxes]),source.systems.map(s=>[s.id,s.armour,s.boxes,s.damageBoxes]));
  assert.deepEqual(h.smallCraftDamageTracks.ordinaryShuttles.map(t=>t.map(b=>b.rect)),source.craft.flatMap(c=>c.tracks));
  assert.equal(h.weaponMounts.length,7);assert.ok(h.weaponMounts.every(m=>m.arc.verified));
  assert.equal(h.hangarRate,i===0?1:2);assert.equal(h.shuttles,p.ordinary+p.special);assert.equal(h.deployment,'Uncommon');assert.equal(h.variantOf,source.variant.parent);
  assert.throws(()=>validateVariantCounts([{record:h,count:2}]),/Uncommon/);
  assert.equal(hullProfile(id),null);assert.ok(!listBuiltinShips().some(x=>x.id===id));assert.equal(h.selectable,false);assert.equal(h.automaticCombatReady,false);
  assert.equal(minesweeperSourceProfile({...research,source:{sha256:'fake'}}),null);
  assert.equal(minesweeperSourceProfile({...research,selectable:true}),null);
 });
 test(id+' exact source hull initialises fixed complement and launch rate, recovers damaged specialist after save',()=>{
  let s=battle(research),ship=s.ships[0],craft=own(s),special=craft.filter(isMinesweepingShuttle);
  assert.equal(craft.length,p.ordinary+p.special);assert.equal(special.length,p.special);
  assert.deepEqual(special.map(c=>c.slot),Array.from({length:p.special},(_,j)=>p.ordinary+j+1));
  assert.ok(special.every(c=>c.stats.armour===p.armour&&c.stats.thrust===p.thrust&&c.stats.boxes===p.boxes&&c.stats.id===id+'-minesweeping-shuttle'));
  assert.equal(s.fighterFlights.filter(c=>c.carrierId===ship.id).length,0);
  s.phase='hangar';const o=hangarOptions(s,ship);assert.equal(o.capacity,p.ordinary+p.special);assert.equal(o.rate,h.hangarRate);
  assert.throws(()=>applyHangar(clone(s),clone(ship),{launch:craft.slice(0,o.rate+1).map(c=>c.id)}),/rate exceeded/);
  const c=special[0];applyHangar(s,ship,{launch:[c.id]});assert.equal(c.status,'deployed');
  const hit=applyShuttleVolleys(c,shuttleDamageState(c),{damage:p.armour+1});applyShuttleDamageState(c,hit.state,s.turn);assert.equal(c.damage,1);
  const before=clone(own(s));s=clone(s);enableOperations(s);assert.deepEqual(own(s),before);
  ship=s.ships[0];s.turn++;s.phase='hangar';
  assert.ok(hangarOptions(s,ship).recover.includes(c.id));applyHangar(s,ship,{recover:[c.id]});
  const recovered=own(s).find(x=>x.id===c.id);assert.equal(recovered.status,'aboard');assert.equal(recovered.damage,1);assert.ok(isMinesweepingShuttle(recovered));
  s.turn++;ship.private_state.trial.condition.damage.tracks.hangar.marked=1;
  const damaged=hangarOptions(s,ship);assert.equal(damaged.lossRequired,1);
  applyHangar(s,ship,{loss:[recovered.id]});assert.equal(recovered.status,'destroyed');assert.equal(recovered.damage,p.boxes);
 });
 test(id+' ship sensor bonus is free, specialist craft use full four-point detection and hidden contacts remain private',()=>{
  let s=battle(research),ship=s.ships[0];s.phase='ew_commit';
  const a=validateBattleMineEW(s,ship,{},h.sensorStrength);assert.equal(a.spent,0);
  assert.equal(battleView(s,'p1').minefield.contacts.length,0);assert.equal(battleView(s,'p1').minefield.options.find(x=>x.shipId==='a').bonus,p.bonus);
  commitBattleMineEW(s,ship,a);revealBattleMineEW(s);
  assert.equal(battleView(s,'p1').minefield.contacts.length,0);
  observeBattleMineMovement(s,ship,[{q:10,r:1}]);assert.equal(s.minefield.seen.p1['hidden-acar'].firstSeenTurn,1);
  assert.equal(s.minefield.general[ship.id]['hidden-acar'],p.bonus-3);
  assert.equal(s.minefield.specificLocks.length,0);
  s.phase='hangar';const c=own(s).find(isMinesweepingShuttle);applyHangar(s,ship,{launch:[c.id]});
  s.turn++;s.phase='ew_commit';resetMineDetectionSpend(s);c.q=9;c.r=1;
  const allocation=validateBattleMineEW(s,ship,{mineCraftDetection:{[c.id]:4}},h.sensorStrength);assert.equal(allocation.spent,0);
  assert.throws(()=>validateBattleMineEW(s,ship,{mineCraftDetection:{[c.id]:5}},h.sensorStrength),/allocation/);
  commitBattleMineEW(s,ship,allocation);revealBattleMineEW(s);assert.equal(s.minefield.general[c.id]['hidden-acar'],0);
  s=clone(s);assert.equal(s.minefield.allocations[c.id],4);assert.equal(own(s).find(x=>x.id===c.id).mineDetectionSpent,4);
 });
}
test('Leevan may replace an ordinary shuttle with a pod but never the fixed specialist complement',()=>{
 const h=scoped[1],s=battle(h,{shuttles:1}),craft=own(s);
 assert.equal(craft.filter(isMinesweepingShuttle).length,3);
 assert.equal(craft.filter(c=>c.kind==='shuttle'&&!isMinesweepingShuttle(c)&&c.slot===2).length,1);
 assert.ok(!craft.some(c=>c.id==='a-shuttle-1'));
 assert.throws(()=>boardingPurchase(h,{shuttles:3}),/Ordinary shuttle slots|pod limit/);
 assert.throws(()=>boardingPurchase(scoped[0],{shuttles:1}),/Ordinary shuttle slots/);
});
test('Tavor and Soladon remain outside the playable registry for distinct source blockers',()=>{
 assert.equal(hullProfile('centauri-tavor-v3-2e-wcr'),null);
 assert.equal(hullProfile('centauri-soladon-v1-2e-v6'),null);
 const mounts=evidence[2].systems.filter(s=>s.weaponId==='mass-driver');assert.equal(mounts.length,2);assert.ok(mounts.every(m=>m.arc===null));
 assert.equal(weaponRecord('mass-driver').verification.registeredForShipFire,false);
 const soladon=read('ship-imports-prepared/centauri-soladon-v1-2e-v6/ship.json');assert.equal(soladon.deployment,'Uncommon/Rare');assert.throws(()=>validateVariantCounts([{record:soladon,count:1}]),/Soladon deployment condition unresolved/);
});
