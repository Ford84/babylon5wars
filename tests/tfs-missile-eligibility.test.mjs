import test from 'node:test';
import assert from 'node:assert/strict';
import {tfsMissileTypes,commitShipMissileTransfers,finishShipMissileTransfers,missileTransferChoices,purchaseShipMissiles} from '../shared/ship-missile-technology.mjs';
const hull={id:'tfs-test',faction:'Tirrith Free State',weaponMounts:[{id:'launcher',weaponId:'class-s-missile-rack'}],systems:[{id:'reload',kind:'reload-rack'}]};
const order=code=>({reloadId:'reload',launcherId:'launcher',code,direction:'load'});
const trial=()=>({ballisticLaunchers:{reload:{stored:2,missileCounts:{H:1,F:1}},launcher:{stored:0,missileCounts:{}}}});
const condition={destroyedSystems:[]},allocation={deactivated:[]};
test('TFS8: missile eligibility applies at purchase and transfer boundaries',()=>{
 assert.deepEqual(tfsMissileTypes(hull),['B','H','A']);
 assert.throws(()=>purchaseShipMissiles(hull,{launcher:{F:1}}),/TFS missile type/);
 assert.throws(()=>commitShipMissileTransfers(hull,trial(),1,[order('F')],condition,allocation),/not permitted/);
 const choices=missileTransferChoices(hull,trial(),1);
 assert.ok(choices.some(o=>o.code==='H'&&o.direction==='load'));
 assert.ok(!choices.some(o=>o.code==='F'));
 const planned=commitShipMissileTransfers(hull,trial(),1,[order('H')],condition,allocation);
 const done=finishShipMissileTransfers(hull,planned,1);
 assert.equal(done.trial.ballisticLaunchers.launcher.missileCounts.H,1);
 const forged={...planned,missileTransfers:[{...planned.missileTransfers[0],code:'F'}]};
 const rejected=finishShipMissileTransfers(hull,forged,1);
 assert.equal(rejected.cancelled.length,1);
 assert.equal(rejected.trial.ballisticLaunchers.launcher.stored,0);
});
test('TFS8: restrictions do not alter other factions or Freedom Station',()=>{
 assert.equal(tfsMissileTypes({faction:'Earth Alliance'}),null);
 assert.deepEqual(tfsMissileTypes({id:'civilian-freedom-station-2258'}),['B','H','A']);
});
