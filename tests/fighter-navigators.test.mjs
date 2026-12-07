import test from 'node:test';import assert from 'node:assert/strict';
import {fighterFlightData} from '../shared/fighter-catalog.mjs';
import {fighterPurchase} from '../shared/fleet-setup.mjs';
import {fighterOperationalStats} from '../shared/fighter-support.mjs';
import {navigatorBonus} from '../shared/fighter-navigators.mjs';
import {fighterBallisticOptions,commitFighterBallistics,lightTorpedoGuidance} from '../shared/fighter-ballistic.mjs';
const id='earth-thunderbolt-v3-2e-sf',data=fighterFlightData(id),carrier={faction:'Earth Alliance',hangar:{fighters:6}};
const flight=nav=>({...fighterPurchase(carrier,{[id]:1},{navigator:nav}).flights[0],id:'f',owner_id:'a',kind:'fighter-flight',status:'deployed',q:0,r:0,facing:0});
test('Thunderbolt is selectable, navigator costs 10 per fighter, all active crews required',()=>{
 const plain=fighterPurchase(carrier,{[id]:1}),nav=fighterPurchase(carrier,{[id]:1},{navigator:true});
 assert.equal(plain.points,768);assert.equal(nav.points,828);assert.equal(navigatorBonus(nav.flights[0],data),1);assert.equal(fighterOperationalStats(flight(true)).initiativeBonus,17);assert.equal(fighterOperationalStats(flight(false)).initiativeBonus,16);
 const mixed=flight(true);mixed.fighters[0].navigator=false;assert.equal(navigatorBonus(mixed,data),0);mixed.fighters[0].destroyed=true;assert.equal(navigatorBonus(mixed,data),1);
 assert.throws(()=>fighterPurchase(carrier,{}, {navigator:true}));assert.throws(()=>fighterPurchase(carrier,{[id]:1},{navigator:'yes'}));
});
test('navigator chooses one launched target; simultaneous gun fire and out-of-arc guidance permitted for that target only',()=>{
 const f=flight(true),t={id:'t',owner_id:'b',q:1,r:-1,facing:3},u={...t,id:'u',q:2,r:-2};
 const options=fighterBallisticOptions(f,[f,t,u],1);assert.equal(options[0].navigatorAvailable,true);
 const order={mountId:data.ammunitionWeapon.id,navigatorTargetId:'t',salvos:[{targetId:'t',count:2},{targetId:'u',count:1}]};
 assert.throws(()=>commitFighterBallistics(f,[f,t,u],1,[{...order,navigatorTargetId:'unknown'}]));assert.throws(()=>commitFighterBallistics(flight(false),[f,t,u],1,[order]));
 const {flight:launched}=commitFighterBallistics(f,[f,t,u],1,[order]);
 assert.equal(launched.navigatorGuidanceTarget,'t');assert.equal(lightTorpedoGuidance({...launched,facing:3,ballisticOtherFire:true},t,1),5);assert.equal(lightTorpedoGuidance({...launched,facing:3,ballisticOtherFire:true},u,1),0);assert.equal(lightTorpedoGuidance({...launched,facing:3,ballisticOtherFire:true},t,2),0);assert.equal(lightTorpedoGuidance({...launched,status:'lost'},t,1),0);
});
