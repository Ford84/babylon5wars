import test from 'node:test';
import assert from 'node:assert/strict';
import {fleetDeploymentLimits,addFleetPurchase} from '../shared/fleet-setup.mjs';
import {validateVorlonFighterDeployment,vorlonAssaultDeploymentProfile,fleetFirstOneEra,reviewedVorlonDeploymentHull,VORLON_ASSAULT_ID as A,VORLON_HEAVY_FIGHTER_ID as H} from '../shared/vorlon-deployment.mjs';
import {fighterOptionsForCarrier} from '../shared/fighter-catalog.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import strike from '../ship-imports-pending/vorlon-strike-cruiser-v1-2e-wa/ship.json' with {type:'json'};
const C='vorlon-heavy-carrier-v2-2e-sf',members=[{user_id:'p1'}];
const entry=(h,a,era)=>({ownerId:'p1',catalogId:C,fighterFlights:{[H]:h,[A]:a},...(era?{firstOneEra:era}:{})});
test('Ancient limit counts one Heavy Fighter flight and one individual Assault Fighter as one family member',()=>{
 assert.ok(validateVorlonFighterDeployment([entry(0,1)]));
 assert.ok(validateVorlonFighterDeployment([entry(2,1)]));
 assert.throws(()=>validateVorlonFighterDeployment([entry(1,2)]),/Uncommon/);
 assert.ok(validateVorlonFighterDeployment([entry(2,2)]));
 assert.throws(()=>validateVorlonFighterDeployment([entry(3,3)]),/Uncommon/);
 assert.throws(()=>fleetDeploymentLimits([entry(1,1),entry(0,1)],members,hullProfile),/Uncommon/);
 assert.ok(fleetDeploymentLimits([entry(1,1),{...entry(1,1),catalogId:'vorlon-light-carrier-v2-2e-sf'}],members,hullProfile));
 assert.throws(()=>validateVorlonFighterDeployment([{fighterComplement:[{flightType:H},{flightType:A},{flightType:A}]}]),/Uncommon/);
});
test('Primordial service allows individual quantities, records Vorlon pilot eligibility; Ancient defaults to servants',()=>{
 assert.ok(fleetDeploymentLimits([entry(0,6,'primordial')],members,hullProfile));
 assert.equal(fleetFirstOneEra([entry(0,0)]),'ancient');
 assert.throws(()=>fleetDeploymentLimits([entry(0,1,'primordial'),entry(0,1,'ancient')],members,hullProfile),/age/);
 assert.throws(()=>fleetFirstOneEra([entry(0,0,'unknown')]),/age/);
 const a=vorlonAssaultDeploymentProfile(),p=vorlonAssaultDeploymentProfile('primordial');
 assert.equal(a.pilotKind,'servant');assert.equal(a.telepathEligible,false);assert.equal(p.pilotKind,'vorlon');assert.equal(p.telepathEligible,true);
 assert.ok(!fighterOptionsForCarrier(hullProfile(C)).some(x=>x.id===A));
});
test('source-backed Strike Cruiser 33 percent cap uses existing fleet percentage validator',()=>{
 const S=strike.id,lookup=id=>id===S?strike:hullProfile(id);
 const fleet=(n,total)=>Array.from({length:total},(_,i)=>({ownerId:'p1',catalogId:i<n?S:'vorlon-battle-destroyer-v2-2e-sf'}));
 assert.equal(reviewedVorlonDeploymentHull(strike).limitedDeploymentPercent,33);
 assert.equal(reviewedVorlonDeploymentHull({...strike,source:{sha256:'invalid'}}).limitedDeploymentPercent,undefined);
 assert.ok(fleetDeploymentLimits(fleet(1,1),members,lookup));
 assert.ok(fleetDeploymentLimits(fleet(1,3),members,lookup));
 assert.throws(()=>fleetDeploymentLimits(fleet(2,3),members,lookup),/33%/);
 assert.ok(fleetDeploymentLimits(fleet(2,4),members,lookup));
 assert.throws(()=>fleetDeploymentLimits(fleet(3,6),members,lookup),/33%/);
});
