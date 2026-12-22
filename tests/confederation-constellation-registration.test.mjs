import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prepareShip} from '../scripts/import-ship.mjs';
import {verifyActivation} from '../scripts/verify-ship-activation.mjs';
import {shipCapabilityReport} from '../scripts/ship-capability-report.mjs';
import {IMPORTED_SHIP_SOURCES} from '../shared/imported-ships.mjs';
import {getBuiltinShip,listBuiltinShips} from '../shared/ship-catalog.mjs';
import {shipsForRace} from '../shared/ship-races.mjs';
import {validateFleet,fleetTotals,defaultFleetPosition} from '../shared/fleet-setup.mjs';
import {newVorchanTrialState,VORCHAN_LIBRARY_RECORD as LIB} from '../shared/vorchan-trial-library.mjs';
import {createBattle,executeBattle,battleView} from '../shared/automated-battle.mjs';

const id='confederation-constellation-v1-2e-st';
test('only the reviewed Constellation passes import and activation',async()=>{
 const raw=JSON.parse(readFileSync(new URL('../ship-imports/'+id+'/ship.json',import.meta.url),'utf8'));
 const prepared=prepareShip(raw,[]);
 assert.deepEqual(shipCapabilityReport(raw).activation.blockers,[]);
 const source=IMPORTED_SHIP_SOURCES.find(h=>h.id===id);
 assert.ok(source.selectable&&source.automaticCombatReady);
 assert.deepEqual(await verifyActivation(source),[]);
 assert.deepEqual(prepared.scs,getBuiltinShip(id).scs);
 raw.warpDrive.delay=999;
 assert.ok(shipCapabilityReport(raw).activation.blockers.length);
});

test('Confederation fleet purchase enters battle with its own systems and no shuttle complement',()=>{
 const members=[{user_id:'p1'},{user_id:'p2'}];
 assert.deepEqual(shipsForRace(listBuiltinShips(),'confederation').map(h=>h.id).sort(),[id,'federation-constellation-v4-2e-st'].sort());
 const hull=getBuiltinShip(id);
 assert.equal(hull.shuttles,0);
 assert.equal(hull.hangar.shuttles,0);
 assert.equal(hull.hangarRate,6);
 assert.equal(hull.scs.systems.find(s=>s.kind==='hangar').damageBoxes.length,6);
 const entries=[id,LIB.id].map((catalogId,side)=>({ownerId:members[side].user_id,catalogId,...defaultFleetPosition(side,0,'standard','meeting')}));
 assert.equal(validateFleet(entries,members,'standard','meeting').length,2);
 assert.deepEqual(fleetTotals(entries,members).map(x=>x.points),[1175,360]);
 const rows=entries.map(({ownerId,catalogId},i)=>{
  const [q,r,facing]=i?[6,7,3]:[3,10,0];
  const trial=newVorchanTrialState('s'+i,ownerId,q,r,facing);
  trial.libraryId=catalogId;
  trial.shipDataRevision=getBuiltinShip(catalogId).dataRevision;
  return {id:trial.id,owner_id:ownerId,label:'Ship '+i,q,r,facing,speed:0,private_state:{trial}};
 });
 let state=createBattle(rows,members,'standard',{combatFlow:'automatic'});
 const ship=state.ships.find(s=>s.id==='s0');
 assert.equal(ship.public_state.libraryId,id);
 const trial=ship.private_state.trial;
 assert.equal(trial.ballisticLaunchers.photon_forward.stored,4);
 assert.deepEqual(Object.values(trial.condition.damage.regenerativeShields.strength),[36,36,36,36]);
 assert.ok(trial.condition.damage.warpDrive.engines);
 for(const type of ['power','initiative'])for(const actor of ['p1','p2'])state=executeBattle(state,actor,{type},()=>1);
 assert.equal(state.phase,'ballistic_launch');
 assert.ok(battleView(state,'p1').ballisticOptions.some(o=>o.mountId==='photon_forward'));
});
