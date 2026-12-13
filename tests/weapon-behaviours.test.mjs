import test from 'node:test';
import assert from 'node:assert/strict';
import {WEAPON_BEHAVIOURS,composeWeaponBehaviours,hasWeaponBehaviour,weaponBehaviourRoute,activeWeaponBehaviourRoute,delegatedWeaponBehaviours} from '../shared/weapon-behaviours.mjs';
import {weaponRecord,weaponSpecialistCoverage,WEAPON_CATALOG,STAGED_WEAPON_CATALOG} from '../shared/weapon-catalog.mjs';
import {shipBallisticProfile,fighterBallisticProfile} from '../shared/ballistic-profiles.mjs';
import {FIGHTER_CATALOG} from '../shared/fighter-catalog.mjs';
import {existsSync} from 'node:fs';
test('twenty special behaviours registered including Quad Particle Array',()=>{
 assert.equal(Object.keys(WEAPON_BEHAVIOURS).length,20);
 assert.ok(Object.values(WEAPON_BEHAVIOURS).every(Object.isFrozen));
 assert.deepEqual(composeWeaponBehaviours(['quad-particle-array']),{independentGuns:4,arrayBarrelCritical:true});
});
test('behaviours compose independently of weapon identity',()=>{
 assert.deepEqual(composeWeaponBehaviours(['variable-charge','armour-erosion']),{variableCharge:true,armourErosion:true});
 assert.deepEqual(composeWeaponBehaviours(['deferred-structure-armour-reduction']),{deferredStructureArmourReduction:true});
 assert.deepEqual(composeWeaponBehaviours(),{});
});
test('unsupported and invalid behaviour assignments fail closed',()=>{
 for(const b of Object.values(WEAPON_BEHAVIOURS).filter(b=>b.status==='unsupported'))assert.throws(()=>composeWeaponBehaviours([b.id]),/Unsupported/);
 assert.throws(()=>composeWeaponBehaviours(['unknown']),/Unknown/);
 assert.throws(()=>composeWeaponBehaviours(['variable-charge','variable-charge']),/Invalid/);
});
test('existing catalogue behaviour assignments retained',()=>{
 assert.ok(hasWeaponBehaviour(weaponRecord('plasma-accelerator'),'variableCharge'));
 assert.ok(hasWeaponBehaviour(weaponRecord('plasma-stream'),'armourErosion'));
 assert.ok(hasWeaponBehaviour(weaponRecord('guardian-array'),'guardianInterception'));
 assert.equal(hasWeaponBehaviour(weaponRecord('twin-array'),'guardianInterception'),false);
 assert.equal(weaponRecord('plasma-stream').behaviour.rakingVolleySize,5);
 assert.equal(weaponRecord('battle-laser').behaviour.rakingVolleySize,10);
});

test('eight dedicated behaviour families expose exact reviewed scope; five unsupported remain closed',()=>{
 const delegated=Object.values(WEAPON_BEHAVIOURS).filter(b=>b.status==='delegated');
 assert.equal(delegated.length,8);
 assert.deepEqual(Object.values(WEAPON_BEHAVIOURS).filter(b=>b.status==='unsupported').map(b=>b.id).sort(),['repeat-on-hit','sustained-power-exception','combined-fire','overheat','hybrid-mode'].sort());
 for(const b of delegated){
  assert.ok(Object.isFrozen(b.routes));assert.ok(b.routes.every(Object.isFrozen));
  for(const p of b.modules)assert.ok(existsSync(new URL('../shared/'+p,import.meta.url)),p);
  for(const p of b.tests)assert.ok(existsSync(new URL('./'+p,import.meta.url)),p);
  assert.throws(()=>composeWeaponBehaviours([b.id]),/dedicated profile/);
 }
 assert.equal(activeWeaponBehaviourRoute('forced-movement','gravity-net','ship'),true);
 for(const id of ['interceptor-prototype','interceptor-mk-i','interceptor-mk-ii','heavy-interceptor-battery'])assert.equal(activeWeaponBehaviourRoute('energy-web',id,'ship'),true);
 for(const id of ['guardian-array','plasma-web','quad-particle-array'])assert.equal(activeWeaponBehaviourRoute('energy-web',id,'ship'),false);
 assert.equal(activeWeaponBehaviourRoute('automatic-proximity-defence','pulsar-mine','ship'),true);
 assert.equal(activeWeaponBehaviourRoute('tractor','tractor','equipment'),true);
 assert.equal(activeWeaponBehaviourRoute('tractor','tractor','ship'),false);
 assert.equal(activeWeaponBehaviourRoute('forced-movement','unreviewed-gravitic-weapon','ship'),false);
 assert.equal(weaponBehaviourRoute('toString','gravity-net','ship'),null);
 assert.equal(weaponBehaviourRoute('proximity-target','pulsar-mine','ship'),null);
 assert.equal(weaponSpecialistCoverage('ion-bolt','fighter')[0].id,'exclusive-energy-fire');
 assert.equal(weaponSpecialistCoverage('ion-bolt','ship').length,0);
});
test('delegated ballistic and ammunition routes match actual profiles without promoting staged cards',()=>{
 for(const r of WEAPON_BEHAVIOURS['ballistic-launch'].routes){
  const profile=(r.domain==='ship'?shipBallisticProfile:fighterBallisticProfile)(r.subject);
  assert.equal(profile.id,r.subject);
  const selectable=r.domain==='ship'?!!WEAPON_CATALOG[r.subject]?.firingOptions:FIGHTER_CATALOG.some(f=>f.selectable!==false&&f.ammunitionWeapon?.id===r.subject);
  assert.equal(selectable,r.status==='active',r.subject);
  assert.equal(activeWeaponBehaviourRoute('ballistic-launch',r.subject,r.domain),selectable);
 }
 assert.ok(STAGED_WEAPON_CATALOG['class-s-missile-rack']);
 assert.equal(Object.hasOwn(WEAPON_CATALOG,'class-s-missile-rack'),true);
 assert.equal(fighterBallisticProfile('light-molecular-torpedo').reloadRate,null);
 assert.equal(delegatedWeaponBehaviours('unknown','ship').length,0);
 assert.ok(weaponSpecialistCoverage('energy-mine').some(x=>x.id==='proximity-target'&&x.status==='active'));
});
