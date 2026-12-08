import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {fighterOptionsForCarrier} from '../shared/fighter-catalog.mjs';
import {carrierFlyers,combatFlyerPurchase,shuttleBoxes,applyShuttleVolleys,shuttleDamageState} from '../shared/flyer-shuttle.mjs';
import {TKHAR,armedShuttleProfile,armedShuttleArcs,isAssaultShuttle,flyerAttackPreview,resolveFlyerShot} from '../shared/combat-flyers.mjs';
import {inherentMarines,podLimit} from '../shared/boarding-rules.mjs';
const ids=['narn-tloth-v3-2e-sf','narn-trann-v2-2e-sf','narn-tnarr-v2-2e-sf2'];
test('three reviewed T Loth-family ships use original geometry, movement, complement and variants',()=>{
 const h=ids.map(hullProfile);assert.ok(h.every(Boolean));assert.deepEqual(h.map(x=>x.combatPoints),[500,575,500]);
 assert.deepEqual(h.map(x=>x.damageDiagram.totalBoxes),[535,530,527]);assert.deepEqual(h.map(x=>x.hangar.fighters),[12,24,12]);assert.deepEqual(h.map(x=>x.extraPower),[0,2,0]);
 for(const x of h){assert.ok(x.selectable&&x.automaticCombatReady);assert.ok(validateShipRecord(x).valid);assert.equal(x.weaponMounts.length,10);assert.equal(x.hangarRate,12);assert.equal(x.turnDelay[11],12);assert.deepEqual(fighterOptionsForCarrier(x).map(f=>f.id),['narn-gorith-v2-2e-sf','narn-frazi-v3-2e-sf','narn-tarza-v2-2e-sf']);assert.equal(x.activationEvidence.approvalMode,'source-reviewed');}
 assert.equal(h[1].variantOf,ids[0]);assert.equal(h[1].deployment,'Uncommon');assert.equal(h[2].variantOf,ids[0]);assert.equal(h[2].deployment,'Common');
 assert.equal(inherentMarines(h[0]),4);assert.equal(podLimit(h[0]),4);
 assert.equal(h[0].smallCraftDamageTracks.assaultShuttles.length,12);assert.ok(h[0].smallCraftDamageTracks.assaultShuttles.every(x=>x.length===8));
});
test('T Khar purchase, individual gun, normal armour and damage tracks',()=>{
 const h=hullProfile(ids[0]),carrier={id:'s',owner_id:'p1',label:'T Loth',q:0,r:0,facing:0,speed:0};
 assert.equal(combatFlyerPurchase(h,12).points,360);assert.throws(()=>combatFlyerPurchase(h,13));
 const shuttles=carrierFlyers(carrier,h,12);assert.equal(shuttles.length,12);
 const x={...shuttles[0],status:'deployed',movement:{turn:1,complete:true}};
 assert.equal(armedShuttleProfile(x),TKHAR);assert.equal(shuttleBoxes(x),8);assert.ok(isAssaultShuttle(x));assert.equal(armedShuttleArcs(x)[1].coverageDegrees,60);
 assert.deepEqual([TKHAR.thrust,TKHAR.armour,TKHAR.rammingFactor,TKHAR.weapon.damage],[7,2,10,'1d6+5']);
 const preview=flyerAttackPreview(x,{id:'e',owner_id:'p2',status:'deployed'},{gun:1,turn:1,range:1,baseDefence:9,arcVerified:true,arcAllows:true,lineOfSight:true});
 assert.equal(preview.threshold,9);assert.equal(resolveFlyerShot(x,preview,1,6).result.damage,11);
 assert.equal(applyShuttleVolleys(x,shuttleDamageState(x),{damage:10}).state.shipDestroyed,true);
});
