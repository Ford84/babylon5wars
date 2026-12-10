import test from 'node:test';
import assert from 'node:assert/strict';
import {advancedRechargeChoices,purchaseAdvancedRecharge,advancedJumpDetonationRisk} from '../shared/advanced-jump-recharge.mjs';
import {createBattle,executeBattle} from '../shared/automated-battle.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {jumpAvailability,closePoint,jumpCheck} from '../shared/jump-operations.mjs';
import {capacitorCharge} from '../shared/vorlon-power.mjs';
const args={jump:{readyTurn:12},turn:3,cost:5,charge:24,available:20};
test('advanced recharge pays for up to three additional turns, limited by readiness and stored power',()=>{
 assert.deepEqual(advancedRechargeChoices(args),{remaining:9,maximum:3,cost:5});
 const r=purchaseAdvancedRecharge({...args,extra:3});assert.equal(r.payment,15);assert.equal(r.jump.readyTurn,9);assert.equal(r.jump.extraRechargePoints,3);
 assert.throws(()=>purchaseAdvancedRecharge({...args,extra:4}),/Invalid/);
 assert.throws(()=>purchaseAdvancedRecharge({...args,extra:2,charge:9}),/Invalid/);
 assert.throws(()=>purchaseAdvancedRecharge({...args,extra:1,jump:r.jump}),/already/);
 assert.equal(advancedRechargeChoices({...args,jump:{readyTurn:4}}).maximum,1);
 assert.equal(advancedRechargeChoices({...args,jump:{readyTurn:12,maintaining:true}}).maximum,0);
 assert.equal(advancedRechargeChoices({...args,operational:false}).maximum,0);
});
test('detonation risk multiplies across the arming period and caps at certainty',()=>{
 assert.equal(advancedJumpDetonationRisk(4,16,0),25);
 assert.equal(advancedJumpDetonationRisk(4,16,1),25);
 assert.equal(advancedJumpDetonationRisk(4,16,3),75);
 assert.equal(advancedJumpDetonationRisk(4,16,5),100);
});
test('actual reviewed Battle Destroyer commits capacitor recharge and closes with reset risk',()=>{
 const h=hullProfile('vorlon-battle-destroyer-v2-2e-sf'),players=[{user_id:'a'},{user_id:'b'}],rows=players.map((p,i)=>({id:'s'+i,owner_id:p.user_id,q:5+i,r:10,facing:1,speed:0,private_state:{trial:{libraryId:h.id,shipDataRevision:h.dataRevision,firstOneEra:'primordial',fighterFlights:{}}}}));
 let s=createBattle(rows,players,'standard',{operations:true,combatFlow:'guided',interactiveDice:false});
 const ship=s.ships[0],t=ship.private_state.trial;t.jump.readyTurn=8;
 const old=capacitorCharge(t.vorlonPower);
 s=executeBattle(s,'a',{type:'power',shipId:ship.id,extraJumpRecharge:2},()=>1);
 const x=s.ships[0],n=x.private_state.trial;
 assert.equal(n.jump.readyTurn,6);assert.equal(n.jump.extraRechargePoints,2);assert.equal(n.powerAllocation.jumpRechargePower,10);assert.equal(capacitorCharge(n.vorlonPower),old-10);
 const engine=h.scs.systems.find(v=>v.kind==='jump-engine');n.condition.damage.tracks[engine.id].marked=4;
 assert.equal(jumpAvailability(s,x).risk,50);
 assert.equal(jumpCheck(s,x,()=>51).exploded,false);
 const point={id:'p',shipId:x.id,status:'open'};s.jumpPoints=[point];closePoint(s,point);
 assert.equal(n.jump.extraRechargePoints,undefined);assert.equal(jumpAvailability(s,x).risk,25);
});
