import test from 'node:test';
import assert from 'node:assert/strict';
import {getBuiltinShip,listBuiltinShips} from '../shared/ship-catalog.mjs';
import {fleetDeploymentLimits} from '../shared/fleet-setup.mjs';
import {validateVariantCounts} from '../shared/variant-deployment.mjs';
const k='centauri-kendari-v3-2e-wcr',kr=k+'-1966',v='centauri-ventrus-v1-2e-v6',vr=v+'-2007',other='centauri-vorchan-v3-2e-sf';
const members=[{user_id:'p1'}],entries=ids=>ids.map(catalogId=>({ownerId:'p1',catalogId}));
const grouped=(ids,lookup=getBuiltinShip)=>fleetDeploymentLimits(entries(ids),members,lookup);
test('both Kendari refits count together for the 33 percent fleet limit',()=>{
 assert.equal(grouped([k,other,other]),true);assert.equal(grouped([kr,other,other]),true);
 assert.throws(()=>grouped([k,kr,other]),/Limited Deployment/);assert.equal(grouped([k,kr,other,other]),true);
 const publicShips=listBuiltinShips();const publicLookup=id=>publicShips.find(h=>h.id===id);assert.throws(()=>grouped([k,kr,other],publicLookup),/Limited Deployment/);
});
test('both Ventrus refits remain uncommon in the shared Kendari variant family',()=>{
 const count=(id,n)=>({record:getBuiltinShip(id),count:n});assert.equal(validateVariantCounts([count(kr,2),count(v,1)]),true);
 assert.throws(()=>validateVariantCounts([count(kr,1),count(v,1),count(vr,1)]),/Uncommon/);
 assert.equal(validateVariantCounts([count(k,2),count(kr,2),count(v,1),count(vr,1)]),true);
});
