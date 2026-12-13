import test from 'node:test';import assert from 'node:assert/strict';
import {createBattle} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {weaponReadiness} from '../shared/weapon-readiness.mjs';
const trial=()=>createBattle(['a','b'].map((id,i)=>({id,owner_id:id,label:id,q:3+i*3,r:10-i*3,facing:i*3,private_state:{trial:newVorchanTrialState(id,id,3+i*3,10-i*3,i*3)}})),[{user_id:'a'},{user_id:'b'}]).ships[0].private_state.trial;
const strengths=(t,turn)=>[1,2,3].filter(chargeTurns=>weaponReadiness({trial:t,turn,mountId:'plasma_forward',chargeTurns}).ready);
test('firing a full plasma shot permits strength one next turn, two after a skipped turn and three after two',()=>{
 const t=trial();assert.deepEqual(strengths(t,1),[1,2,3]);
 t.weaponReadiness.plasma_forward[1].lastFiredTurn=4;
 assert.deepEqual(strengths(t,4),[]);assert.deepEqual(strengths(t,5),[1]);assert.deepEqual(strengths(t,6),[1,2]);assert.deepEqual(strengths(t,7),[1,2,3]);assert.deepEqual(strengths(t,12),[1,2,3]);
 t.weaponReadiness.plasma_forward[1].lastFiredTurn=6;
 assert.deepEqual(strengths(t,7),[1]);
});
test('plasma reactivation starts the charge cycle again instead of restoring an old full charge',()=>{
 const t=trial();t.weaponReadiness.plasma_forward[1]={lastFiredTurn:5,lastActivatedTurn:6};
 assert.deepEqual(strengths(t,6),[1]);assert.deepEqual(strengths(t,7),[1,2]);assert.deepEqual(strengths(t,8),[1,2,3]);
});

import plasma from '../shared/weapons/plasma-accelerator.mjs';
import {weaponChargeOverview} from '../shared/weapon-rate-of-fire.mjs';
import {chargeDisplay} from '../src/weapon-charge-display.mjs';
function display(t,turn,powered=true){
 const history=t.weaponReadiness.plasma_forward[1];
 return chargeDisplay(weaponChargeOverview(plasma,history,turn,{powered}),o=>weaponReadiness({trial:t,turn,mountId:'plasma_forward',chargeTurns:o.turns}));
}
test('visible charge forecast starts fully armed and tracks each available damage option',()=>{
 const t=trial();
 let d=display(t,1);assert.equal(d.charged,3);assert.equal(d.maximum,3);assert.deepEqual(d.rows.map(o=>o.status),['Ready','Ready','Ready']);
 t.weaponReadiness.plasma_forward[1].lastFiredTurn=1;
 d=display(t,2);assert.equal(d.charged,1);assert.deepEqual(d.rows.map(o=>o.status),['Ready','Turn 3','Turn 4']);
 assert.deepEqual(d.rows.map(o=>o.damage),['1D10 + 4 − 1 Per Hex','2D10 + 8 − 1 Per Hex','4D10 + 12 − 1 Per Hex']);
 assert.deepEqual(display(t,3).rows.map(o=>o.status),['Ready','Ready','Turn 4']);
 assert.equal(display(t,4).charged,3);
 t.weaponReadiness.plasma_forward[1].lastFiredTurn=2;
 assert.deepEqual(display(t,3).rows.map(o=>o.status),['Ready','Turn 4','Turn 5']);
});
test('offline and missing history never appear ready; fixed three-turn weapons show their next turn',()=>{
 const t=trial();
 assert.ok(display(t,1,false).rows.every(o=>!o.ready&&o.status==='Offline'));
 delete t.weaponReadiness.plasma_forward[1];assert.ok(display(t,1).rows.every(o=>!o.ready&&o.status==='Arming History Unavailable'));
 const weapon={name:'Fixed Weapon',modes:['Standard'],armingTurns:3,firingOptions:[{turns:3,damageDice:{count:2,sides:10,bonus:0}}]};
 const d=chargeDisplay(weaponChargeOverview(weapon,{lastFiredTurn:1,lastActivatedTurn:-1},2),()=>({ready:false,reasons:['Weapon rearming']}));
 assert.equal(d.charged,1);assert.equal(d.rows[0].status,'Turn 4');
});
