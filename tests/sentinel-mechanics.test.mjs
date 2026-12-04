import test from 'node:test';
import assert from 'node:assert/strict';
import {weaponRecord} from '../shared/weapon-catalog.mjs';
import {conventionalInterception} from '../shared/interception-policy.mjs';
import {guardianAllowsRole,defensiveProtectionGeometry,canProtectFriendly,isGuardianArray} from '../shared/guardian-array.mjs';
import {ballisticInterception} from '../shared/ballistic-weapons.mjs';
import {weaponChargeOverview} from '../shared/weapon-rate-of-fire.mjs';
const s=weaponRecord('sentinel-point-defence');
test('Sentinel can reserve but never fire offensively or switch like Guardian',()=>{
 assert.equal(isGuardianArray(s),false);assert.equal(canProtectFriendly(s),true);assert.equal(guardianAllowsRole({weapon:s,role:'defensive'}),true);for(const kind of ['ship','fighter-flight','shuttle'])assert.equal(guardianAllowsRole({weapon:s,role:'offensive',target:{kind}}),false);
 assert.equal(weaponChargeOverview(s,{lastFiredTurn:1,lastActivatedTurn:1},2).rows[0].damage,'Defensive Only');
});
test('multiple Sentinels suppress extra contributions in conventional and ballistic fire',()=>{
 const c=[{gunId:'a',base:-3,nonStackingGroup:'sentinel'},{gunId:'b',base:-3,nonStackingGroup:'sentinel'},{gunId:'c',base:-2}];const x=conventionalInterception(c),y=ballisticInterception(c);assert.equal(x.total,-4);assert.equal(y.total,-5);for(const z of [x,y]){assert.equal(z.contributions[1].modifier,0);assert.equal(z.contributions[1].suppressedByNonStacking,true);}
 assert.equal(conventionalInterception(c.slice(0,2)).total,-3);assert.equal(ballisticInterception(c.slice(0,2)).total,-3);assert.equal(conventionalInterception(c.slice(0,2).map(a=>({...a,flightReduction:1}))).total,-2);
});
test('ordinary interception still stacks with its original penalties',()=>{const c=[{gunId:'a',base:-3},{gunId:'b',base:-3}];assert.equal(conventionalInterception(c).total,-5);assert.equal(ballisticInterception(c).total,-6);});
test('friendly protection uses arc, ownership and closer-to-attacker geometry',()=>{
 const target={id:'t',owner_id:'blue',q:0,r:0,facing:0},source={id:'s',owner_id:'red',q:4,r:0,facing:0},defender={id:'d',owner_id:'blue',q:2,r:0,facing:0},mount={id:'sentinel',arc:{verified:true,start:0,end:360,coverageDegrees:360}};const args={target,source,defender,mount,weapon:s};assert.equal(defensiveProtectionGeometry(args),true);assert.equal(defensiveProtectionGeometry({...args,defender:{...defender,owner_id:'red'}}),false);assert.equal(defensiveProtectionGeometry({...args,defender:{...defender,q:9}}),false);assert.equal(defensiveProtectionGeometry({...args,defender:{...defender,q:-2}}),false);assert.equal(defensiveProtectionGeometry({...args,mount:{...mount,arc:{verified:true,start:180,end:240,coverageDegrees:60}}}),false);assert.equal(defensiveProtectionGeometry({...args,weapon:weaponRecord('twin-array')}),false);
});
