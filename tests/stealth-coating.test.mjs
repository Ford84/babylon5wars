import test from 'node:test';
import assert from 'node:assert/strict';
import {stealthDefenceModifier} from '../shared/stealth-coating.mjs';
import {fighterAttackModifiers} from '../shared/fighter-targeting.mjs';
import {SENTRI_FLIGHT_DATA as sentri,RUTARIAN_FLIGHT_DATA as rutarian} from '../shared/fighter-catalog.mjs';
test('stealth only modifies locked-on attacks',()=>{
 for(const stealth of [false,true])for(const lockedOn of [false,true])assert.equal(stealthDefenceModifier({stealth,lockedOn}),stealth&&lockedOn?-1:0);
});
test('Rutarian stealth applies to all aspects without modifying printed defence',()=>{
 for(const defence of Object.values(rutarian.defence)){
 const args={attacker:{kind:'fighter-flight',flightType:sentri.id},target:{kind:'fighter-flight',flightType:rutarian.id},weapon:sentri.weapon,range:1,defence,targetSizeIndex:2};
 const a=fighterAttackModifiers({...args,lockedOn:true}),b=fighterAttackModifiers({...args,lockedOn:false});
 assert.equal(a.stealthModifier,-1);assert.equal(b.stealthModifier,0);assert.equal(a.chanceToHit,b.chanceToHit-1);
 }
});
