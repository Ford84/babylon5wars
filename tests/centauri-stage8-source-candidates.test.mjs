import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {shipCapabilityReport} from '../scripts/ship-capability-report.mjs';
import {validateShipSchema} from '../scripts/ship-import-schema.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {shipWeapon} from '../shared/weapon-catalog.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {carrierCargoFlyers,initialiseCargoHolds,planCargoTransfers,reconcileFlyer} from '../shared/cargo-rules.mjs';
import {fighterOptionsForCarrier} from '../shared/fighter-catalog.mjs';
import {fighterPurchase,fleetDeploymentLimits} from '../shared/fleet-setup.mjs';
import {gateImportedActivation} from '../shared/ship-activation.mjs';
import {chameleonEquipmentIssues,initialiseChameleon} from '../shared/chameleon-sensors.mjs';
const read=name=>JSON.parse(readFileSync(new URL('../ship-imports-prepared/centauri-'+name+'-v2-2e-sf/ship.json',import.meta.url),'utf8'));
const lias=read('lias'),dargan=read('dargan');
const runtime=h=>({...h,weapons:h.weapons.map(w=>shipWeapon(w.id,w.mounts))});
for(const h of [lias,dargan])test(h.name+' candidate satisfies versioned source schema and structural rules',()=>{
 const schema=validateShipSchema(h),r=validateShipRecord(runtime(h));
 assert.equal(schema.valid,true,JSON.stringify(schema.issues));
 assert.equal(r.valid,true,JSON.stringify(r.issues));
 assert.equal(h.selectable,false);assert.equal(h.automaticCombatReady,false);
 const active=hullProfile(h.id);assert.equal(active?.automaticCombatReady,true);assert.equal(active?.selectable,true);assert.equal(active.activationEvidence.sourceSha256,h.source.sha256);
 // This older prepared bundle retains its historical mechanic ID and disabled flags.
 // The canonical registered record uses the independently reviewed suite ID.
 if(h===dargan){assert.ok(active.sourceMechanics.some(m=>m.id==='chameleon-sensor-suite'));assert.deepEqual(chameleonEquipmentIssues(active),[]);}
 const findings=shipCapabilityReport(h).findings.filter(f=>['missing-or-invalid','unsupported'].includes(f.status));
 const allowed=h===dargan?['sourceMechanics.chameleon-sensors']:[];
 assert.deepEqual(findings.filter(f=>!allowed.includes(f.path)),[],JSON.stringify(findings));
 if(h===dargan)assert.ok(findings.some(f=>f.path==='sourceMechanics.chameleon-sensors'));
 for(const [sec,chart] of Object.entries(h.hitCharts))for(const [,,token] of chart){if(token==='primary')continue;const ids=h.hitLocationOverrides[sec][token];assert.ok(ids.length);assert.ok(ids.every(id=>h.scs.systems.some(s=>s.id===id&&s.section===sec)));}
});
test('Lias original cargo holds and five dedicated Centauri shuttles execute transfer and loss rules',()=>{
 const h=runtime(lias),ship={id:'l',owner_id:'p1',label:h.name,q:2,r:3,facing:0};
 assert.equal(h.damageDiagram.totalBoxes,542);assert.equal(h.damageDiagram.cargoFlyerBoxes,50);assert.equal(h.weaponMounts.length,4);
 const systems=h.scs.systems.filter(s=>s.kind==='cargo');assert.deepEqual(systems.map(s=>[s.id,s.boxes,s.transferRate]),[['cargo_a',28,4],['cargo_b',28,4],['cargo_c',40,4],['cargo_d',40,4]]);
 const flyers=carrierCargoFlyers(ship,h),holds=initialiseCargoHolds(h,{tracks:{}},{cargo_a:8,cargo_b:4});
 assert.equal(flyers.length,5);assert.ok(flyers.every(x=>x.stats.boxes===10&&x.stats.weapon===null));
 const orders=flyers.slice(0,4).map(c=>({craftId:c.id,holdId:'cargo_a',direction:'load'}));
 const r=planCargoTransfers({holds,systems,flyers,turn:1,orders});
 assert.equal(r.holds.cargo_a.units,4);assert.throws(()=>planCargoTransfers({holds,systems,flyers,turn:1,orders:[...orders,{craftId:flyers[4].id,holdId:'cargo_a',direction:'load'}]}));
 assert.equal(reconcileFlyer({...r.flyers[0],damage:1}).cargoUnits,0);
});
test('Dargan original ELINT CSS installation, Rutarian-only hangar and restricted fleet limit',()=>{
 const h=runtime(dargan);assert.equal(h.damageDiagram.totalBoxes,479);assert.equal(h.damageDiagram.smallCraftBoxes,20);assert.equal(h.weaponMounts.length,10);assert.equal(h.scs.systems.find(s=>s.id==='hangar').boxes,14);
 assert.deepEqual(chameleonEquipmentIssues(h),[]);const c=initialiseChameleon(h);assert.equal(c.revealed,true);
 assert.deepEqual(fighterOptionsForCarrier(h).map(f=>f.id),['centauri-rutarian-v2-2e-sf']);
 assert.equal(fighterPurchase(h,{'centauri-rutarian-v2-2e-sf':2}).count,12);
 assert.equal(fighterPurchase(h,{}).count,0);
 const entry={ownerId:'p1',catalogId:h.id},members=[{user_id:'p1'}];
 assert.equal(fleetDeploymentLimits([entry],members,id=>id===h.id?h:null),true);
 assert.throws(()=>fleetDeploymentLimits([entry,entry],members,id=>id===h.id?h:null),/10%/);
 assert.equal(gateImportedActivation({...h,selectable:true,automaticCombatReady:true}).selectable,false);
});

test('Dargan numbered mounts, armour, weapon counts and hit tables match the audited SCS',()=>{
 const mounts=dargan.weaponMounts;
 assert.deepEqual(mounts.map(m=>[m.mountNumber,m.weaponId,m.section,m.armour,m.damageBoxes]),[
  [1,'matter-cannon','forward',3,7],[2,'matter-cannon','port',3,7],[3,'matter-cannon','starboard',3,7],
  [4,'battle-laser','port',3,6],[5,'battle-laser','starboard',3,6],
  [6,'twin-array','forward',3,6],[7,'twin-array','forward',3,6],[8,'twin-array','forward',3,6],[9,'twin-array','forward',3,6],
  [10,'twin-array','primary',4,6]
 ]);
 assert.deepEqual(dargan.weapons,[{id:'matter-cannon',mounts:3},{id:'battle-laser',mounts:2},{id:'twin-array',mounts:5}]);
 assert.deepEqual(dargan.hitCharts,{
  forward:[[1,3,'retro_thrust'],[4,5,'matter_cannon'],[6,9,'twin_array'],[10,18,'forward_structure'],[19,20,'primary']],
  port:[[1,3,'side_thrust'],[4,6,'battle_laser'],[7,9,'matter_cannon'],[10,18,'side_structure'],[19,20,'primary']],
  starboard:[[1,3,'side_thrust'],[4,6,'battle_laser'],[7,9,'matter_cannon'],[10,18,'side_structure'],[19,20,'primary']],
  aft:[[1,7,'main_thrust'],[8,12,'jump_drive'],[13,18,'aft_structure'],[19,20,'primary']],
  primary:[[1,8,'primary_structure'],[9,10,'twin_array'],[11,13,'sensors'],[14,15,'engine'],[16,17,'hangar'],[18,19,'reactor'],[20,20,'command']]
 });
 assert.equal(dargan.source.sha256,'e46e46496dbef3fbd5d96226257a3715954b4b64e049c02cb94fc47384a78cd1');
});
