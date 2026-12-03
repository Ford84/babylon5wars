import test from 'node:test';
import assert from 'node:assert/strict';
import {guardianMounts,guardianModeForMount,guardianPowerMode,guardianAllowsRole,isGuardianArray} from '../shared/guardian-array.mjs';
import {shipWeapon} from '../shared/weapon-catalog.mjs';

const guardian=shipWeapon('guardian-array',3);
const twin=shipWeapon('twin-array',4);
const ids=['guardian_5','guardian_6','guardian_7']; // official Maximus mount IDs
const hull={weapons:[guardian,twin],weaponMounts:[
 ...[1,2,3,4].map(i=>({id:'twin_'+i,weaponId:twin.id})),
 ...ids.map(id=>({id,weaponId:guardian.id}))
]};
const role=(trial,mountId,role,kind,weapon=guardian)=>guardianAllowsRole({weapon,trial,mountId,role,target:{kind}});

test('Maximus three Guardian mounts discovered via shared weapon capability',()=>{
 assert.deepEqual(guardianMounts(hull).map(m=>m.id),ids);
 const alias={...guardian,id:'future-guardian-variant'};
 assert.equal(isGuardianArray(alias),true);
 assert.equal(isGuardianArray(twin),false);
 assert.deepEqual(guardianMounts({weapons:[alias,twin],weaponMounts:[{id:'a',weaponId:alias.id},{id:'b',weaponId:twin.id}]}).map(m=>m.id),['a']);
});

test('Maximus three arrays choose modes independently and switch for a full inactive turn',()=>{
 const trial={guardianModes:Object.fromEntries(ids.map((id,i)=>[id,guardianPowerMode({},1,i===0?'offensive':'defensive',id)]))};
 assert.equal(role(trial,ids[0],'offensive','fighter-flight'),true);
 assert.equal(role(trial,ids[1],'defensive'),true);
 assert.equal(role(trial,ids[2],'defensive'),true);
 trial.guardianModes[ids[1]]=guardianPowerMode(trial,2,'offensive',ids[1]);
 assert.deepEqual(trial.guardianModes[ids[1]],{mode:'switching',pendingMode:'offensive',readyTurn:3});
 assert.equal(role(trial,ids[1],'defensive'),false);
 assert.equal(role(trial,ids[1],'offensive','shuttle'),false);
 assert.equal(role(trial,ids[0],'offensive','fighter-flight'),true);
 assert.equal(role(trial,ids[2],'defensive'),true);
 assert.throws(()=>guardianPowerMode(trial,2,'defensive',ids[1]),/already in progress/);
 trial.guardianModes[ids[1]]=guardianPowerMode(trial,3,undefined,ids[1]);
 assert.equal(role(trial,ids[1],'offensive','shuttle'),true);
 assert.equal(role(trial,ids[1],'offensive','ship'),false);
 assert.equal(role(trial,ids[1],'defensive'),false);
});

test('legacy single-array mode does not leak to unrelated mounts; ordinary weapons unaffected',()=>{
 const legacy={guardianMode:{mode:'offensive'}};
 assert.deepEqual(guardianModeForMount(legacy,'guardian'),{mode:'offensive'});
 assert.deepEqual(guardianModeForMount(legacy,ids[0]),{mode:'defensive'});
 assert.equal(role(legacy,ids[0],'offensive','fighter-flight'),false);
 assert.equal(role(legacy,ids[0],'defensive'),true);
 assert.equal(role(legacy,'twin_1','offensive','ship',twin),true);
 assert.equal(role(legacy,'twin_1','defensive',undefined,twin),true);
 const alias={...guardian,id:'future-guardian-variant'};
 assert.equal(role(legacy,ids[0],'offensive','ship',alias),false);
});
