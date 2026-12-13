import test from 'node:test';import assert from 'node:assert/strict';
import {IMPORTED_SHIP_SOURCES} from '../shared/imported-ships.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {verifyActivation} from '../scripts/verify-ship-activation.mjs';
import {fleetDeploymentLimits} from '../shared/fleet-setup.mjs';
const specs=[
 ['centauri-light-transport-v1-2e-rp2',30,45,0,0,0,0,1,null],
 ['centauri-light-transport-armed-v1-2e-rp2',70,49,1,0,0,0,2,null],
 ['centauri-armus-v2-2e-s8',175,410,3,3,0,0,3,null],
 ['centauri-capit-v2-2e-s8',210,380,3,3,0,0,3,40],
 ['centauri-asturias-v1-2e-v6',500,462,7,0,3,30,5,20],
 ['centauri-asturias-v1-2e-v6-2005',510,450,7,0,3,30,6,20],
 ['centauri-asturias-v1-2e-v6-2012',530,438,9,0,3,30,6,20]
];
test('Phase 9B actual enabled source records and craft tracks',async()=>{
 for(const [id,cp,boxes,mounts,cargo,shuttles,fighters,sensor,jump] of specs){
  const h=getBuiltinShip(id);assert.ok(h,id);assert.equal(h.selectable,true);assert.equal(h.automaticCombatReady,true);
  const s=IMPORTED_SHIP_SOURCES.find(x=>x.id===id);assert.ok(s,id);assert.deepEqual(await verifyActivation(s),[]);
  assert.deepEqual([h.combatPoints,h.damageDiagram.totalBoxes,h.weaponMounts.length,h.hangar.cargoFlyers??0,h.hangar.shuttles,h.hangar.fighters,h.sensorStrength,h.jumpDelay],[cp,boxes,mounts,cargo,shuttles,fighters,sensor,jump],id);
  if(cargo){assert.equal(h.hangar.cargoFlyerDamageBoxes,11);assert.equal(h.damageDiagram.cargoFlyerBoxes,33);}
  if(id.includes('light-transport'))assert.equal(h.atmosphericCapable,true);
 }
 const capit=getBuiltinShip('centauri-capit-v2-2e-s8').scs.systems.find(s=>s.kind==='jump-engine');
 assert.deepEqual([capit.boxes,capit.armour,capit.powerRequired],[12,4,3]);
});
test('Actual Asturias catalogue enforces availability by year',()=>{
 const base='centauri-asturias-v1-2e-v6',members=[{user_id:'p1'},{user_id:'p2'}];
 const carrier=(year,id=base,ownerId='p1')=>({catalogId:id,ownerId,asturiasScenarioYear:year});
 const check=entries=>fleetDeploymentLimits(entries,members.filter(m=>entries.some(e=>e.ownerId===m.user_id)),getBuiltinShip);
 assert.equal(check([carrier(2002)]),true);
 assert.throws(()=>check([carrier(2002),carrier(2002,base,'p2')]),/Unique Asturias/);
 assert.throws(()=>check([carrier(2012)]),/not in service/);
 assert.equal(check([carrier(2012,base+'-2012')]),true);
});
