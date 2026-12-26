import test from 'node:test';
import assert from 'node:assert/strict';
import {RAIDER_MAKO_POD,DRAZI_SHALLANA_POD,breachingPodProfileById,isArmedBreachingPod} from '../shared/breaching-pod-catalog.mjs';
import {boardingPurchase,createBreachingPods} from '../shared/breaching-pod-rules.mjs';
import {TROSHANTHI,armedShuttleProfile,armedShuttleArcs,createArmedShuttles} from '../shared/combat-flyers.mjs';
import {ITTAKA_SOURCE,fighterFlightData} from '../shared/fighter-catalog.mjs';
const carrier={id:'test',owner_id:'p1',q:0,r:0,facing:0,speed:0};
test('TFS purchases verified foreign pods and creates selected armed profile',()=>{
 const hull={faction:'Tirrith Free State',class:'base',combatPoints:400,hangar:{breachingPods:2}};
 const purchase=boardingPurchase(hull,{dedicated:2,armedCount:1});
 assert.equal(purchase.points,120);
 const pods=createBreachingPods(carrier,purchase);
 assert.deepEqual(pods.map(p=>p.craftType),[DRAZI_SHALLANA_POD.id,RAIDER_MAKO_POD.id]);
 assert.equal(breachingPodProfileById(pods[0].craftType),DRAZI_SHALLANA_POD);
 assert.equal(isArmedBreachingPod(pods[0]),true);
 assert.equal(isArmedBreachingPod(pods[1]),false);
 assert.equal(armedShuttleProfile(pods[0]).weapon.guns,2);
 assert.ok(armedShuttleArcs(pods[0])[1]);
});
test('Troshanthi creates three individually identified craft',()=>{
 const craft=createArmedShuttles(carrier,3,TROSHANTHI,3);
 assert.equal(craft.length,3);
 assert.equal(new Set(craft.map(c=>c.id)).size,3);
 assert.ok(craft.every(c=>armedShuttleProfile(c)===TROSHANTHI));
});
test('ItTaka registered but not available in ordinary fighter purchases',()=>{
 assert.equal(fighterFlightData(ITTAKA_SOURCE.id).structureBoxes,12);
 assert.equal(ITTAKA_SOURCE.combatPoints,30);
 assert.equal(ITTAKA_SOURCE.jinkingLimit,0);
 assert.equal(ITTAKA_SOURCE.selectable,false);
});
