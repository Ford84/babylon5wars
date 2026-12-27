import test from 'node:test';
import assert from 'node:assert/strict';
import {SHIP_RACES,shipRaceId,shipsForRace} from '../shared/ship-races.mjs';
import {TFS_FACTION} from '../shared/tfs-faction.mjs';
import {weaponRecord} from '../shared/weapon-catalog.mjs';
test('TFS faction registration and catalogue isolation',()=>{
 assert.equal(SHIP_RACES.filter(r=>r.id===TFS_FACTION.id).length,1);
 const hull={id:'test-tfs',name:'Tirrith Free State Test',faction:TFS_FACTION.name};
 assert.equal(shipRaceId(hull),TFS_FACTION.id);
 assert.deepEqual(shipsForRace([hull,{id:'civilian',faction:'Civilian'}],TFS_FACTION.id),[hull]);
});
test('TFS equipment policy is available to subsequent stages',()=>{
 assert.equal(TFS_FACTION.independenceYear,2248);
 assert.deepEqual(TFS_FACTION.missileTypes,['basic','heavy','anti-fighter']);
 assert.equal(TFS_FACTION.mineSupplier,'Drazi');
 assert.equal(TFS_FACTION.orbitalSatelliteSupplier,'Drazi');
});
test('TFS reuses authoritative weapon cards',()=>{
 for(const [id,power,turns,fc,intercept,mode,dice,step] of [
 ['particle-cannon',7,2,[5,4,2],-1,'Raking',[2,10,15],2],
 ['standard-particle-beam',1,1,[4,4,4],-2,'Standard',[1,10,6],1]
 ]){
 const w=weaponRecord(id);
 assert.equal(w.id,id);assert.equal(w.powerRequired,power);assert.equal(w.armingTurns,turns);
 assert.deepEqual(w.fireControl,fc);assert.equal(w.intercept,intercept);assert.ok(w.modes.includes(mode));
 assert.equal(w.rangePenaltyPerHex,-1);assert.equal(w.rangeHexesPerStep,step);
 const d=w.firingOptions.find(o=>o.turns===turns).damageDice;
 assert.deepEqual([d.count,d.sides,d.bonus],dice);
 }
});
