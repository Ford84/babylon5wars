import test from 'node:test';
import assert from 'node:assert/strict';
import {SENTRI_FLIGHT_DATA} from '../shared/fighter-catalog.mjs';
import {newSentriFlight,newRazikFlight} from '../shared/centauri-combat-data.mjs';
import {moveFighter,fighterMovementOptions,newFighterMovement} from '../shared/small-craft-movement.mjs';
import {movementHeading} from '../shared/movement-rules.mjs';
import {jammerAgainst,jammerBlocksLink} from '../shared/advanced-defences.mjs';
import {jammerState} from '../shared/jammers.mjs';
import {fighterAttackModifiers} from '../shared/fighter-targeting.mjs';
import {resolveFighterCritical,fighterOperationalStats} from '../shared/fighter-support.mjs';
// Synthetic reviewed-mechanic fixture, not a substitute Nial control sheet.
// Node test files run in isolated processes; always restore the catalogue.
function fixture(run){
 const oldRules=SENTRI_FLIGHT_DATA.specialRules,oldFaction=SENTRI_FLIGHT_DATA.faction;
 SENTRI_FLIGHT_DATA.specialRules={graviticDrive:true,jammer:true};SENTRI_FLIGHT_DATA.faction='Minbari';
 try{return run();}finally{SENTRI_FLIGHT_DATA.specialRules=oldRules;SENTRI_FLIGHT_DATA.faction=oldFaction;}
}
const unit=(make,id,owner)=>({...make(),id,owner_id:owner,kind:'fighter-flight',status:'deployed',q:0,r:0,speed:3,facing:1,motionFacing:0});
test('gravitic fighter accelerates while pivoted and may retain relative pivot on turn',()=>fixture(()=>{
 const f=unit(newSentriFlight,'n','a');newFighterMovement(f,2);
 const a=moveFighter(f,{type:'speed',change:2});assert.equal(a.speed,5);assert.equal(a.facing,1);assert.equal(movementHeading(a),0);assert.equal(a.movement.spent,2);
 const turn=moveFighter(a,{type:'turn',steps:1,retainPivot:true});assert.equal(turn.facing,2);assert.equal(movementHeading(turn),1);assert.equal(turn.movement.spent,4);
 const aligned=moveFighter(a,{type:'turn',steps:1});assert.equal(aligned.facing,1);assert.equal(movementHeading(aligned),1);
 assert.ok(fighterMovementOptions(f).some(o=>o.action.retainPivot));
 const c=unit(newRazikFlight,'c','b');newFighterMovement(c,2);
 assert.throws(()=>moveFighter(c,{type:'speed',change:2}));assert.throws(()=>moveFighter(c,{type:'turn',steps:1,retainPivot:true}));
}));
test('fighter jammer applies to foreign attackers, Minbari craft penetrate and critical removes it',()=>fixture(()=>{
 const f=unit(newSentriFlight,'n','a'),c=unit(newRazikFlight,'c','b'),peer=unit(newSentriFlight,'peer','b');
 assert.equal(jammerState(jammerAgainst(c,f,2)),'full');assert.equal(jammerBlocksLink(peer,f,2),false);
 f.fighters[0].lastDamagedTurn=2;const r=resolveFighterCritical(f,2,()=>12);
 assert.equal(r.result.effect,'special');assert.equal(jammerBlocksLink(c,r.flight,2),false);
 assert.equal(fighterOperationalStats(r.flight).specialRules.jammer,false);
 assert.equal(fighterOperationalStats(r.flight).specialRules.graviticDrive,true);
}));
test('fighter target uses larger of jinking and jammer, not both',()=>fixture(()=>{
 const f={...unit(newSentriFlight,'n','a'),jinking:4},c=unit(newRazikFlight,'c','b'),weapon={rangePenaltyPerHex:-2,fireControl:null};
 const preview=range=>fighterAttackModifiers({attacker:c,target:f,weapon,range,defence:8,targetSizeIndex:2});
 assert.equal(preview(1).defensivePenalty,-4);assert.equal(preview(1).rangePenalty,-2);assert.equal(preview(1).ew.targetJinking,-4);
 assert.equal(preview(3).defensivePenalty,-6);assert.equal(preview(3).rangePenalty,-12);assert.equal(preview(3).ew.targetJinking,0);
 assert.equal(preview(3).lockedOn,false);
 assert.equal(preview(0).defensivePenalty,0);
 const p=fighterAttackModifiers({attacker:unit(newSentriFlight,'peer','b'),target:f,weapon,range:3,defence:8,targetSizeIndex:2});assert.equal(p.rangePenalty,-6);assert.equal(p.ew.targetJinking,-4);assert.equal(p.lockedOn,true);
}));
