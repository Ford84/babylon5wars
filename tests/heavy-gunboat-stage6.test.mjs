import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getBuiltinShip,listBuiltinShips} from '../shared/ship-catalog.mjs';
import {shipRaceId,shipsForRace} from '../shared/ship-races.mjs';
import {validateFleet,fleetTotals,defaultFleetPosition} from '../shared/fleet-setup.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {initialWeaponHistory} from '../shared/weapon-resolution.mjs';
import {purchaseBlastAmmo} from '../shared/freedom-refit-weapon-rules.mjs';
import {verifyActivation} from '../scripts/verify-ship-activation.mjs';
import {IMPORTED_SHIP_SOURCES} from '../shared/imported-ships.mjs';
import {typographyReview} from '../scripts/historical-scs-typography.mjs';
const id='belt-alliance-heavy-gunboat-v2-2e-sf2',h=getBuiltinShip(id);
const players=[{user_id:'p1'},{user_id:'p2'}];
const entry=(ownerId,catalogId,side,index=0)=>({ownerId,catalogId,fighterFlights:{},...defaultFleetPosition(side,index,'standard','free')});
test('standard Heavy Gunboat is registered with source-reviewed availability and artwork',async()=>{
 assert.ok(h);assert.equal(h.selectable,true);assert.equal(h.automaticCombatReady,true);
 assert.equal(h.verification.sourceReviewed,true);assert.equal(h.verification.readyForCombat,true);
 assert.equal(h.activationEvidence.approvalMode,'source-reviewed');
 assert.deepEqual(await verifyActivation(IMPORTED_SHIP_SOURCES.find(x=>x.id===id)),[]);
 assert.equal(shipRaceId(h),'belt-alliance');
 assert.ok(shipsForRace(listBuiltinShips(),'belt-alliance').some(x=>x.id===id));
 assert.equal(getBuiltinShip(id+'-prototype-2213'),null);
 assert.equal(typographyReview(id).sourceSha256,h.source.sha256);
 for(const path of [h.scsImage,h.scsImage.replace(/-v\d+-schematic\.svg$/,'-live.svg')])
  assert.match(readFileSync(new URL('../public'+path,import.meta.url),'utf8'),/<svg\b/);
});
test('fleet selection honours the standard service period, cost and deployment limit',()=>{
 const fleet=[entry('p1',id,0),entry('p2','centauri-primus-v3-2e-sf',1)];
 assert.throws(()=>validateFleet(fleet,players,'standard','free',{battleYear:2234}),/not available/);
 assert.equal(validateFleet(fleet,players,'standard','free',{battleYear:2235}).length,2);
 assert.equal(fleetTotals(fleet,players)[0].points,475);
 const over=[...fleet,entry('p1',id,0,1),entry('p1','centauri-primus-v3-2e-sf',0,2)];
 assert.throws(()=>validateFleet(over,players,'standard','free',{battleYear:2258}),/33%/);
 const allowed=[...over,entry('p1','centauri-primus-v3-2e-sf',0,3)];
 assert.equal(validateFleet(allowed,players,'standard','free',{battleYear:2258}).length,5);
});
test('game initialisation uses the registered physical and ammunition tracks',()=>{
 const condition=newCondition(id),history=initialWeaponHistory(1,id),purchase=purchaseBlastAmmo(h);
 assert.equal(Object.keys(condition.damage.tracks).length,24);
 assert.equal(h.scs.systems.reduce((n,s)=>n+s.damageBoxes.length,0),275);
 assert.deepEqual(['weapon_1','weapon_2','weapon_3','weapon_4'].map(k=>history[k][1].ammo.basic),[10,20,30,30]);
 assert.deepEqual(Object.values(purchase.ammunition).map(a=>a.basic),[10,20,30,30]);
 assert.equal(h.weaponMounts[0].weaponId,'heavy-blast-cannon');
 assert.equal(h.hangar.shuttles,2);assert.equal(h.hangar.fighters,0);
 assert.equal(h.smallCraftDamageTracks.ordinaryShuttles.length,2);
});
