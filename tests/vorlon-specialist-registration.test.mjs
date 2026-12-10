import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fighterFlightData,fighterOptionsForCarrier,fighterSelectionBoxes,fighterPurchaseLimit} from '../shared/fighter-catalog.mjs';
import {fighterPurchase,validateFleet,fleetEntryPoints} from '../shared/fleet-setup.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {IMPORTED_SHIP_SOURCES} from '../shared/imported-ships.mjs';
import {verifyActivation} from '../scripts/verify-ship-activation.mjs';
import {reviewedStrikeCruiserProfile} from '../shared/vorlon-power.mjs';
import {shipCapabilityReport} from '../scripts/ship-capability-report.mjs';
const A='vorlon-assault-fighter-v2-2e-sf2',H='vorlon-heavy-fighter-v2-2e-sf',C='vorlon-light-carrier-v2-2e-sf';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
test('public Assault Fighter purchases retain weighted capacity, individual identities, and source assets',()=>{
 const carrier=hullProfile(C),f=fighterFlightData(A);
 assert.equal(f.selectable,true);assert.equal(f.fighterCount,1);assert.equal(f.combatPoints,295);
 assert.equal(fighterOptionsForCarrier(carrier).filter(x=>x.id===A).length,1);
 assert.equal(fighterPurchaseLimit(carrier,f,{[H]:1}),3);
 assert.equal(fighterSelectionBoxes({[H]:1,[A]:3}),12);
 const p=fighterPurchase(carrier,{[H]:1,[A]:3});assert.equal(p.points,1935);assert.equal(p.hangarBoxes,12);assert.equal(p.flights.length,4);
 assert.throws(()=>fighterPurchase(carrier,{[H]:1,[A]:4}));
 assert.equal(fighterPurchaseLimit(carrier,f,{[H]:1},2),2);
 for(const name of ['vorlon-assault-fighter-live.svg','vorlon-assault-fighter-v2-schematic.svg']){
  const source=read('fighter-imports-pending/'+A+'/'+name),publicAsset=read('public/images/'+name);assert.equal(sha(source),sha(publicAsset));
 }
 assert.equal(f.modelDeferred,false);
});
test('normal public fleet validates selected age and rejects illegal Ancient complement',()=>{
 const members=[{user_id:'p1'},{user_id:'p2'}],fleet=[{ownerId:'p1',catalogId:C,q:5,r:10,facing:1,speed:0,fighterFlights:{[A]:3},firstOneEra:'primordial'},{ownerId:'p2',catalogId:'centauri-vorchan-v3-2e-sf',q:8,r:10,facing:4,speed:0,fighterFlights:{}}];
 assert.equal(validateFleet(fleet,members,'standard','free').length,2);
 assert.equal(fleetEntryPoints(fleet[0]),hullProfile(C).combatPoints+885);
 assert.throws(()=>validateFleet([{...fleet[0],firstOneEra:'ancient'},fleet[1]],members,'standard','free'),/Uncommon/);
});
test('Strike Cruiser exact source is registered with verified receipt and public fleet access',async()=>{
 const h=JSON.parse(read('ship-imports/vorlon-strike-cruiser-v1-2e-wa/ship.json'));
 assert.ok(reviewedStrikeCruiserProfile(h));assert.equal(h.selectable,false);
 const live=hullProfile(h.id),source=IMPORTED_SHIP_SOURCES.find(x=>x.id===h.id);
 assert.equal(live.selectable,true);assert.equal(live.automaticCombatReady,true);assert.equal(live.combatPoints,2950);
 assert.equal(live.activationEvidence.approvalMode,'source-reviewed');assert.deepEqual(await verifyActivation(source),[]);
 const members=[{user_id:'p1'},{user_id:'p2'}],fleet=[{ownerId:'p1',catalogId:h.id,q:5,r:10,facing:1,speed:0,fighterFlights:{}},{ownerId:'p2',catalogId:'centauri-vorchan-v3-2e-sf',q:9,r:10,facing:4,speed:0,fighterFlights:{}}];
 assert.equal(validateFleet(fleet,members,'standard','free').length,2);assert.equal(fleetEntryPoints(fleet[0]),2950);
 assert.ok(!reviewedStrikeCruiserProfile({...h,source:{sha256:'0'.repeat(64)}}));
 assert.ok(!reviewedStrikeCruiserProfile({...h,weaponMounts:h.weaponMounts.slice(1)}));
 const report=shipCapabilityReport(h);
 assert.ok(!report.activation.blockers.some(x=>/powerModel|vorlonProfile|vorlon-ship-petals/.test(JSON.stringify(x))),JSON.stringify(report.activation.blockers));
});
