import test from 'node:test';import assert from 'node:assert/strict';
import {ASTURIAS_SOURCE_HASH,ASTURIAS_PARENT,ASTURIAS_BASE,asturiasAvailability,asturiasConfiguration,asturiasDeploymentRecord,validateAsturiasDeployment} from '../shared/asturias-deployment.mjs';
import {fleetDeploymentLimits,addFleetPurchase} from '../shared/fleet-setup.mjs';
import {getBuiltinShip,listBuiltinShips} from '../shared/ship-catalog.mjs';
import {privateFleetPurchases} from '../shared/private-fleet.mjs';
import {fleetEntryFromStoredShip} from '../worker/battle-persistence.mjs';
const members=[{user_id:'p1'},{user_id:'p2'}],a=ASTURIAS_BASE,b=a+'-2005',c=a+'-2012';
const fixture=id=>({id,name:'Asturias Carrier',faction:'Centauri Republic',variantOf:ASTURIAS_PARENT,source:{sha256:ASTURIAS_SOURCE_HASH},deployment:'Specialty'});
const lookup=id=>[a,b,c].includes(id)?fixture(id):getBuiltinShip(id);
const carrier=(year,id=asturiasConfiguration(year),ownerId='p1')=>({catalogId:id,ownerId,asturiasScenarioYear:year});
const parent=(n,ownerId='p1')=>Array.from({length:n},(_,i)=>({catalogId:i%2?ASTURIAS_PARENT+'-1985':ASTURIAS_PARENT+'-2005',ownerId}));
const check=entries=>fleetDeploymentLimits(entries,members.filter(m=>entries.some(e=>e.ownerId===m.user_id)),lookup);
test('Asturias year and refit boundaries are independent',()=>{
 for(const [year,availability,id] of [[1985,'Unique',a],[2002,'Unique',a],[2003,'Rare',a],[2004,'Rare',a],[2005,'Rare',b],[2008,'Rare',b],[2009,'Uncommon',b],[2011,'Uncommon',b],[2012,'Uncommon',c],[2260,'Uncommon',c]]){
  assert.equal(asturiasAvailability(year),availability);assert.equal(asturiasConfiguration(year),id);
  const h=asturiasDeploymentRecord(fixture(id),year);assert.equal(h.deployment,availability==='Unique'?'Specialty':availability);assert.equal(h.uniqueVessel,availability==='Unique');
 }
 for(const year of [undefined,null,'2009',1984,2008.5,Infinity])assert.throws(()=>asturiasAvailability(year),/scenario year/);
 assert.throws(()=>asturiasDeploymentRecord(fixture(a),2005),/not in service/);
 assert.throws(()=>asturiasDeploymentRecord(fixture(b),2012),/not in service/);
 assert.throws(()=>asturiasDeploymentRecord(fixture(c),2011),/not in service/);
 assert.throws(()=>asturiasDeploymentRecord({...fixture(a),source:{sha256:'wrong'}},2000),/Unreviewed/);
 assert.throws(()=>asturiasDeploymentRecord({...fixture(a),variantOf:'other'},2000),/Unreviewed/);
 assert.equal(fixture(a).deployment,'Specialty');
});
test('unique Asturias applies across sides; year cannot be omitted or mixed',()=>{
 assert.equal(validateAsturiasDeployment([carrier(2002)],lookup),true);
 assert.throws(()=>check([carrier(2002),carrier(2002,a,'p2')]),/Unique Asturias/);
 assert.throws(()=>check([carrier(2002),carrier(2003,a,'p2')]),/same scenario year/);
 assert.throws(()=>check([{ownerId:'p1',catalogId:a}]),/scenario year/);
 assert.throws(()=>check([{...parent(1)[0],asturiasScenarioYear:2009}]),/belongs only/);
});
test('Astur family round-up counts use rare and uncommon date limits per fleet',()=>{
 const opponent={catalogId:ASTURIAS_PARENT,ownerId:'p2'};
 assert.equal(check([carrier(2003),opponent]),true);
 assert.throws(()=>check([carrier(2008),carrier(2008),...parent(7),opponent]),/Rare variant/);
 assert.equal(check([carrier(2008),carrier(2008),...parent(8),opponent]),true);
 assert.throws(()=>check([carrier(2009),carrier(2009),...parent(1),opponent]),/Uncommon/);
 assert.equal(check([carrier(2009),carrier(2009),...parent(2),opponent]),true);
 assert.equal(check([carrier(2012),carrier(2012,c,'p2')]),true);
 const publicShips=listBuiltinShips();assert.ok(publicShips.some(h=>h.id===ASTURIAS_PARENT+'-1985'&&h.historicalRefitOf===ASTURIAS_PARENT));
});
test('Asturias year survives private purchases, stored-row start and adding another carrier',()=>{
 const entry=carrier(2009);
 assert.equal(privateFleetPurchases(entry).asturiasScenarioYear,2009);
 const row={owner_id:'p1',q:1,r:1,facing:0,speed:0,public_state_json:'{}',private_state_json:JSON.stringify({trial:{libraryId:b,asturiasScenarioYear:2009}})};
 assert.equal(fleetEntryFromStoredShip(row).asturiasScenarioYear,2009);
 const added=addFleetPurchase([entry],{ownerId:'p1',catalogId:b,side:0,mapPreset:'standard',mode:'free'});
 assert.equal(added[1].asturiasScenarioYear,2009);
 const normal=addFleetPurchase([entry],{ownerId:'p1',catalogId:ASTURIAS_PARENT,side:0,mapPreset:'standard',mode:'free'});
 assert.equal(normal[1].asturiasScenarioYear,undefined);
});
