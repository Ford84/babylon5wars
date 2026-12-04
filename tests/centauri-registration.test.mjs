import test from 'node:test';
import assert from 'node:assert/strict';
import {HULL_PROFILES,hullProfile} from '../shared/hull-registry.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {hullModel} from '../shared/ship-assets.mjs';
import {FIGHTER_CATALOG,fighterOptionsForCarrier} from '../shared/fighter-catalog.mjs';
import {fighterWeaponReadiness} from '../shared/fighter-weapons.mjs';
const slugs=['altarian','altarian-magnus','darkner','darmoti','elutarian','haven','kutai','octurion','sulust','vasachi'];
// During the transport-only commit these records do not yet exist. The registration
// workflow requires the separate verification below before committing.
test('audited batch is complete and remains disabled if registered',()=>{
 const hulls=slugs.map(slug=>hullProfile('centauri-'+slug+'-v2-2e-sf'));
 if(hulls.every(h=>!h))return;
 assert.equal(hulls.filter(Boolean).length,10);
 for(const h of hulls){
  assert.equal(getBuiltinShip(h.id),h);assert.equal(h.selectable,false);assert.equal(h.automaticCombatReady,false);
  assert.equal(h.modelDeferred,true);assert.equal(hullModel(h.id).format,'token');
  assert.equal(validateShipRecord(h).valid,true);
 }
 assert.equal(hulls.reduce((n,h)=>n+h.weaponMounts.length,0),85);
 assert.equal(hulls.reduce((n,h)=>n+h.scs.systems.length,0),237);
 const sitara=FIGHTER_CATALOG.find(f=>f.id==='centauri-sitara-v2-2e-sf');
 assert.ok(sitara);assert.equal(sitara.selectable,false);assert.equal(sitara.weapon.guns,1);assert.equal(sitara.weapon.rechargeTurns,2);
 assert.ok(!fighterOptionsForCarrier({faction:'Centauri Republic',hangar:{fighters:6}}).includes(sitara));
 assert.equal(fighterWeaponReadiness(sitara,{},1)[0].ready,true);
});
