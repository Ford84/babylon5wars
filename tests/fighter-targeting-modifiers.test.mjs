import test from 'node:test';
import assert from 'node:assert/strict';
import {fighterAttackModifiers} from '../shared/fighter-targeting.mjs';
import {SENTRI_FLIGHT_DATA as sentri,RUTARIAN_FLIGHT_DATA as rutarian} from '../shared/fighter-catalog.mjs';
const fighter=(data,jinking=0)=>({kind:'fighter-flight',flightType:data.id,jinking});
test('jammer and jinking use strongest effect, not sum',()=>{
 const attacker=fighter(sentri),target=fighter(sentri,4);
 for(const [range,expected] of [[1,8],[2,6],[3,2]]){
 const m=fighterAttackModifiers({attacker,target,weapon:sentri.weapon,range,defence:7,targetSizeIndex:2,targetJammer:true});
 assert.equal(m.chanceToHit,expected);
 }
});
test('same hex ignores target jinking only when attacker is not jinking',()=>{
 const args={target:fighter(sentri,4),weapon:sentri.weapon,range:0,defence:7,targetSizeIndex:2};
 assert.equal(fighterAttackModifiers({...args,attacker:fighter(sentri)}).chanceToHit,14);
 assert.equal(fighterAttackModifiers({...args,attacker:fighter(sentri,1)}).chanceToHit,9);
});
test('Ion Bolt fire control differs between ship and fighter',()=>{
 const args={attacker:fighter(rutarian),weapon:rutarian.alternateWeapon,range:2,defence:6};
 assert.equal(fighterAttackModifiers({...args,target:{kind:'ship'},targetSizeIndex:0}).chanceToHit,9);
 assert.equal(fighterAttackModifiers({...args,target:fighter(sentri),targetSizeIndex:2}).chanceToHit,5);
});
