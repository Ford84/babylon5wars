import test from 'node:test';
import assert from 'node:assert/strict';
import {HULL_PROFILES,hullProfile} from '../shared/hull-registry.mjs';
import {dimensionalHullAdmission,dimensionalDriveProfile,dimensionalPurchaseAdmission,firstOneAcceptanceReport} from '../shared/first-one-release-policy.mjs';
test('capability admission covers activated reviewed advanced jump hulls and excludes unsupported equipment',()=>{
 const report=firstOneAcceptanceReport(HULL_PROFILES),eligible=report.filter(x=>x.dimensional.allowed);
 assert.ok(eligible.length>2);
 for(const row of eligible){assert.equal(row.active,true);assert.equal(row.dimensional.drive.type,'advanced');assert.ok(row.dimensional.drive.systemId);}
 for(const id of ['vorlon-battle-destroyer-v2-2e-sf','vorlon-light-cruiser-v2-2e-sf','vorlon-heavy-destroyer-v1-2e-wa','vorlon-strike-cruiser-v1-2e-wa','vorlon-scout-v2-2e-sf'])assert.ok(dimensionalHullAdmission(hullProfile(id)).allowed,id);
 for(const id of ['vorlon-planet-killer-v2-2e-sf','vorlon-transport-v2-2e-sf','minbari-white-star-v3-2e-sf','centauri-vorchan-v3-2e-sf'])assert.equal(dimensionalHullAdmission(hullProfile(id)).allowed,false,id);
});
test('explicit unsupported drives never inherit operational advanced drive authority',()=>{
 const h=hullProfile('vorlon-battle-destroyer-v2-2e-sf');
 for(const driveType of ['traveller','phasing','extra-dimensional','unknown']){const copy={...h,firstOne:{...h.firstOne,driveType}};assert.equal(dimensionalDriveProfile(copy).operational,false);assert.equal(dimensionalHullAdmission(copy).allowed,false);}
 assert.equal(dimensionalHullAdmission({...h,selectable:false}).allowed,false);
 assert.equal(dimensionalHullAdmission({faction:'Vorlon Empire',selectable:true,automaticCombatReady:true}).allowed,false);
});
test('empty loadouts are allowed; specialist craft and unsupported purchases remain gated',()=>{
 assert.equal(dimensionalPurchaseAdmission({fighterFlights:{f:0},boarding:{shuttles:0},hangarConversions:{hangar:0}}),true);
 for(const p of [{fighterFlights:{f:1}},{fighterComplement:[{}]},{combatFlyers:1},{boarding:{shuttles:1}},{hangarConversions:{hangar:1}},{missileLoadout:{x:1}},{chameleonDisguiseHullId:'test'}])assert.equal(dimensionalPurchaseAdmission(p),false);
});

test('reviewed carrier heavy fighters may be carried; other flight types remain gated',()=>{
 const h=hullProfile('vorlon-heavy-cruiser-v2-2e-sf');assert.equal(dimensionalPurchaseAdmission({fighterFlights:{'vorlon-heavy-fighter-v2-2e-sf':1}},h),true);assert.equal(dimensionalPurchaseAdmission({fighterFlights:{'vorlon-assault-fighter-v2-2e-sf2':1}},h),false);assert.equal(dimensionalPurchaseAdmission({fighterFlights:{'vorlon-heavy-fighter-v2-2e-sf':1}},hullProfile('vorlon-battle-destroyer-v2-2e-sf')),false);
});
