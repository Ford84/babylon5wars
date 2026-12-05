import test from 'node:test';
import assert from 'node:assert/strict';
import {STAGED_WEAPON_CATALOG,WEAPON_CATALOG,weaponRecord} from '../shared/weapon-catalog.mjs';
import {IMPORTED_WEAPON_DEFINITIONS} from '../shared/imported-weapons.mjs';
import {prepareWeapon} from '../shared/weapon-validation.mjs';
import {readFileSync} from 'node:fs';
const w=STAGED_WEAPON_CATALOG['molecular-disruptor'];
test('Molecular Disruptor source statistics match the Tigara weapon card',()=>{
 assert.equal(w.class,'Molecular');assert.equal(w.powerRequired,6);assert.equal(w.damage,'2d10+30');
 assert.equal(w.maximumRange,null);assert.equal(w.rangePenaltyPerHex,-1);assert.equal(w.rangeHexesPerStep,1);
 assert.deepEqual(w.fireControl,[4,2,-4]);assert.equal(w.intercept,null);assert.equal(w.armingTurns,4);
 assert.deepEqual(w.firingOptions,[{turns:4,shots:1,damageDice:{count:2,sides:10,bonus:30,perHex:0}}]);
 assert.deepEqual(w.source.printedModes,['Raking','Piercing']);assert.deepEqual(w.source.rulesTextModes,['Raking']);assert.deepEqual(w.modes,['Raking']);
 assert.equal(IMPORTED_WEAPON_DEFINITIONS.find(d=>d.record.id===w.id).modeOverrides.rakingVolleySize,10);
});
test('deferred permanent structure armour loss registered, with activation separate',()=>{
 assert.deepEqual(w.specialRules.structureArmourReduction,{amount:1,per:'successful-hit',target:'ship-facing-structure',timing:'critical-hit-step',permanent:true,requiresDamageToStructure:false,minimumArmour:0,excludesAdvancedArmour:true});
 assert.equal(w.verification.sourceReviewed,true);assert.equal(w.verification.readyForCombat,false);
 assert.deepEqual(w.verification.blockedBy,[]);
 assert.equal(Object.hasOwn(WEAPON_CATALOG,w.id),true);assert.equal(weaponRecord(w.id).behaviour.deferredStructureArmourReduction,true);assert.equal(weaponRecord(w.id).behaviour.armourErosion,undefined);
 assert.equal(Object.isFrozen(w.specialRules.structureArmourReduction),true);
});
test('archived generic import JSON independently validates the basic weapon statistics',()=>{
 const raw=JSON.parse(readFileSync(new URL('../weapon-imports/molecular-disruptor/weapon.json',import.meta.url),'utf8'));
 const p=prepareWeapon(raw);
 for(const k of ['id','name','class','powerRequired','maximumRange','rangePenaltyPerHex','rangeHexesPerStep','intercept','armingTurns','damage'])assert.equal(p[k],w[k],k);
 assert.deepEqual(p.modes,w.modes);assert.deepEqual(p.fireControl,w.fireControl);assert.deepEqual(p.firingOptions,w.firingOptions);
});
