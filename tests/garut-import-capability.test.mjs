import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewedMobileEnormousHull} from '../shared/mobile-enormous-hull.mjs';
import {reviewedShipMechanic} from '../shared/ship-mechanic-registry.mjs';

const source={sha256:'1c8a21f8b49e9ae6f0a640f8f7a961d03a2ef49ff1b1e18e7b319641a113bbd8'};
const sourceMechanics=[{id:'enormous-ship-hull'},{id:'garut-structure-light-particle-hit'}];
function garut(refit=false){
 const weapon='weapon_11',structure='primary_structure',hitTarget=refit?weapon:structure;
 return {id:refit?'centauri-garut-v3-2e-s8-2006':'centauri-garut-v3-2e-s8',class:'enormous',faction:'Centauri Republic',source,combatPoints:refit?800:750,rammingFactor:690,accelerationCost:8,turnCostRatio:{numerator:2,denominator:1},turnDelayRatio:{numerator:2,denominator:1},limitedDeploymentPercent:10,limitedDeploymentFamily:'centauri-garut-v3-2e-s8',sourceMechanics,scs:{sections:['forward','port','starboard','aft','primary'],systems:[...['forward','port','starboard','aft'].map(section=>({id:section+'_structure',kind:'structure',section})),{id:structure,kind:'structure',section:'primary'},...(refit?[{id:weapon,kind:'weapon',section:'primary',weaponCardId:'light-particle-beam'}]:[])]},hitCharts:{primary:[[9,9,'structure_light_particle']]},hitLocationOverrides:{primary:{structure_light_particle:[hitTarget]}}};
}

test('Garut import class is source-fingerprinted, four-sided, and distinguishes the 2006 primary roll-9 refit',()=>{
 assert.equal(reviewedMobileEnormousHull(garut()),true);assert.equal(reviewedMobileEnormousHull(garut(true)),true);
 assert.equal(reviewedMobileEnormousHull({...garut(),limitedDeploymentPercent:undefined}),false);
 assert.equal(reviewedMobileEnormousHull({...garut(),id:'unreviewed-enormous-ship'}),false);
 assert.equal(reviewedMobileEnormousHull({...garut(),source:{sha256:'0'.repeat(64)}}),false);
 assert.equal(reviewedMobileEnormousHull({...garut(),scs:{...garut().scs,sections:['forward','aft','primary']}}),false);
 assert.equal(reviewedMobileEnormousHull({...garut(true),hitLocationOverrides:{primary:{structure_light_particle:['primary_structure']}}}),false);
});

test('Garut runtime mechanics are registered with full-hull regression coverage',()=>{
 assert.equal(reviewedShipMechanic('enormous-ship-hull'),true);
 assert.equal(reviewedShipMechanic('garut-structure-light-particle-hit'),true);
});
