import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewedVorlonFighterCarrier} from '../shared/vorlon-power.mjs';
import {repairFighterTurn} from '../shared/fighter-repair.mjs';
const carrier={powerModel:'capacitor',faction:'Vorlon Empire',class:'capital',hangar:{fighters:12,shuttles:2,allowedFighterIds:['vorlon-heavy-fighter-v2-2e-sf']},hangarRate:12,scs:{systems:[{id:'hangar',kind:'hangar',boxes:14,iconValue:12}]},sourceMechanics:[{id:'vorlon-fighter-carrier'}]};
test('carrier capability requires explicit source-reviewed hangar capacity and rate',()=>{
 assert.equal(reviewedVorlonFighterCarrier(carrier),true);
 for(const h of [null,{...carrier,scs:{}},{...carrier,sourceMechanics:[]},{...carrier,hangarRate:13},{...carrier,hangar:{...carrier.hangar,fighters:18}},{...carrier,hangar:{...carrier.hangar,allowedFighterIds:['wrong']}},{...carrier,hangar:{...carrier.hangar,bays:[{}]}}])assert.ok(!reviewedVorlonFighterCarrier(h));
});
test('autonomous repair progresses on two eligible hangar turns; persists half steps',()=>{
 let f={repairing:true,damage:3,droppedOut:true,repairLandedTurn:1};
 f=repairFighterTurn(f,2,{autonomous:true});assert.equal(f.damage,3);assert.equal(f.repairHalfSteps,1);
 assert.equal(repairFighterTurn(f,2,{autonomous:true}),f);
 assert.equal(repairFighterTurn(f,3,{autonomous:true,hangarAvailable:false}),f);
 f=repairFighterTurn(JSON.parse(JSON.stringify(f)),4,{autonomous:true});assert.equal(f.damage,2);assert.equal(f.repairTurns,1);
 f=repairFighterTurn(f,5);assert.equal(f.damage,1);
});
