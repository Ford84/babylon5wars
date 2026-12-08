import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {validateShipSchema} from '../scripts/ship-import-schema.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {shipWeapon,WEAPON_CATALOG} from '../shared/weapon-catalog.mjs';
import {shipCapabilityReport} from '../scripts/ship-capability-report.mjs';
import {modernMountCard} from '../shared/vorlon-modern-weapons.mjs';
const dir=new URL('../ship-imports/vorlon-stage2/',import.meta.url),raw=JSON.parse(readFileSync(new URL('battle-destroyer.draft.json',dir),'utf8'));
test('original destroyer passes v2 schema and exact damage track count',()=>{assert.equal(validateShipSchema(raw).valid,true);const boxes=raw.scs.systems.flatMap(s=>s.damageBoxes).concat(...raw.smallCraftDamageTracks.ordinaryShuttles);assert.equal(boxes.length,497);assert.equal(new Set(boxes.map(b=>b.rect.join(','))).size,497);assert.equal(raw.scs.systems.length,25);assert.equal(raw.scs.systems.find(s=>s.kind==='capacitor').boxes,24);assert.equal(validateShipRecord({...raw,weapons:raw.weapons.map(w=>shipWeapon(w.id,w.mounts))}).valid,true);});
test('dynamic-only cards exist and align with source-specific modern mount profile',()=>{for(const m of raw.weaponMounts){const w=WEAPON_CATALOG[m.weaponId],p=modernMountCard(raw,m);assert.equal(w.vorlonDynamicOnly,true);assert.equal(w.verification.registeredForShipFire,false);assert.equal(w.powerRequired,p.powerRequired);assert.deepEqual(w.fireControl,p.fireControl);assert.equal(w.firingOptions[0].shots,p.firingOptions[0].shots);}});
test('assets exactly match locally converted source',()=>{for(const [name,sha] of [['vorlon-battle-destroyer-live.svg','5aea267e4cd3bdb108255abd614c2d73dee6b085842236c3176d8beda74006d5'],['vorlon-battle-destroyer-v2-schematic.svg','4f36dfd12b9d3da5e896a1524b9576099d682ddc8c1711f1c03e865b428e3e97']]){const b=readFileSync(new URL(name,dir));assert.equal(createHash('sha256').update(b).digest('hex'),sha);}});
test('only the reviewed Battle Destroyer profile clears the source capability gate',()=>{const r=shipCapabilityReport(raw);assert.deepEqual(r.activation.blockers,[]);assert.equal(raw.selectable,false);assert.equal(raw.automaticCombatReady,false);for(const patch of [{id:'vorlon-other-v2-2e-sf'},{vorlonWeaponProfile:'lightCruiser'},{source:{...raw.source,sha256:'0'.repeat(64)}},{hangar:{...raw.hangar,fighters:6}}])assert.ok(shipCapabilityReport({...raw,...patch}).activation.blockers.length>0);});

// Actual importer preflight, not a schema-only check. Retain the fail-closed
// result until all capability findings are reviewed and executable.
test('report all remaining original Battle Destroyer import capability blockers',()=>{
 const r=shipCapabilityReport(raw); console.log('VORLON_IMPORT_PREFLIGHT '+JSON.stringify({counts:r.counts,blockers:r.activation.blockers}));
 assert.deepEqual(r.activation.blockers,[]);assert.equal(raw.selectable,false);
 for(const id of ['vorlon-capacitor-power','vorlon-lightning-attachment','vorlon-limited-autonomy'])assert.ok(!r.activation.blockers.some(f=>f.path==='sourceMechanics.'+id),id);
});

test('transactionally registered source Destroyer passes the receipt, SVG and fleet gates',async()=>{
 const {IMPORTED_SHIP_SOURCES,IMPORTED_SHIP_DEFINITIONS}=await import('../shared/imported-ships.mjs');
 const {registryProblems}=await import('../shared/ship-activation-registry.mjs');
 const {verifyActivation}=await import('../scripts/verify-ship-activation.mjs');
 const {hullProfile}=await import('../shared/hull-registry.mjs');
 const {validateFleet}=await import('../shared/fleet-setup.mjs');
 const {createBattle}=await import('../shared/automated-battle.mjs');
 const h=IMPORTED_SHIP_SOURCES.find(x=>x.id===raw.id),runtime=hullProfile(raw.id);assert.ok(h&&runtime);assert.equal(h.selectable,true);assert.equal(h.automaticCombatReady,true);assert.deepEqual(registryProblems(IMPORTED_SHIP_DEFINITIONS),[]);assert.deepEqual(await verifyActivation(h),[]);assert.equal(validateShipRecord(runtime).valid,true);
 const members=[{user_id:'p1'},{user_id:'p2'}],opponent='centauri-vorchan-v3-2e-sf',entries=[{ownerId:'p1',catalogId:raw.id,q:5,r:10,facing:1,speed:0,fighterFlights:{}},{ownerId:'p2',catalogId:opponent,q:9,r:10,facing:4,speed:0,fighterFlights:{}}];assert.equal(validateFleet(entries,members,'standard','free').length,2);
 const row=(hull,id,owner,q,facing)=>({id,label:hull.name,owner_id:owner,q,r:10,facing,speed:0,private_state:{trial:{libraryId:hull.id,shipDataRevision:hull.dataRevision,fighterFlights:{},fighterComplement:[]}}});const state=createBattle([row(runtime,'v','p1',5,1),row(hullProfile(opponent),'b','p2',9,4)],members,'standard',{operations:true});assert.equal(state.ships[0].private_state.trial.vorlonPower.capacitors.power_capacitor.charge,24);
});
