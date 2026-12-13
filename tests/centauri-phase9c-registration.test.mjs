import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {CENTAURI_HISTORICAL_CONFIGURATIONS as profiles} from '../shared/centauri-historical-fighter-source.mjs';
import {fighterFlightData} from '../shared/fighter-catalog.mjs';
import {fighterPurchase} from '../shared/fleet-setup.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {newFighterFlight,resolveFighterVolleys} from '../shared/centauri-combat-data.mjs';
import {reloadFighterAmmunition,spendFighterAmmunition} from '../shared/fighter-ammunition.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
test('reviewed historical registrations are atomic and exact when present',()=>{
 const registered=profiles.filter(f=>f.selectable);if(!existsSync('shared/centauri-historical-fighter-registration.mjs')){assert.equal(registered.length,0);return;}
 assert.equal(registered.length,5);
 const hull=getBuiltinShip('centauri-sakar-v3-2e-wcr');
 let total=0;
 for(const f of registered){
  const r=JSON.parse(readFileSync('fighter-imports/centauri/'+f.id+'/source-review.json','utf8'));
  assert.equal(r.source.sha256,f.source.sha256);assert.equal(r.visualAcceptance,'accepted');
  assert.equal(r.sourceTracks.length,48);total+=r.verifiedCellCount;
  assert.equal(fighterFlightData(f.id),f);
  for(const a of Object.values(r.assets))assert.equal(sha(readFileSync('public'+a.path)),a.sha256);
  assert.throws(()=>fighterPurchase(hull,{[f.id]:1},{},{historicalFighterYear:f.serviceYear-1}),/until/);
  const p=fighterPurchase(hull,{[f.id]:1},{},{historicalFighterYear:2260});assert.equal(p.flights[0].fighters.length,6);
 }
 assert.equal(total,3168);
});
