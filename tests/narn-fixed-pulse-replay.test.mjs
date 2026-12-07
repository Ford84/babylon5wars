import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
import {initialWeaponHistory,resolveVorchanShipFire} from '../shared/weapon-resolution.mjs';
import {shipDamageDice} from '../shared/ship-damage-dice.mjs';
import {buildPulseDamage} from '../shared/advanced-fire-resolution.mjs';
import {checkMountArc} from '../shared/weapon-targeting.mjs';
import {advanceHex} from '../shared/movement-rules.mjs';
const specs=[
 ['narn-gquan-v3-2e-sf','light-pulse-cannon',1],
 ['narn-gkarith-v2-2e-sf','medium-pulse-cannon',2],
 ['narn-gsten-v2-2e-sf','heavy-pulse-cannon',3]
];
for(const [hullId,weaponId,interval] of specs)test('Fixed pulse interval '+weaponId+' survives actual hit and damage replay without an explicit player rate',()=>{
 const hull=hullProfile(hullId),mount=hull.weaponMounts.find(m=>m.weaponId===weaponId),weapon=hull.weapons.find(w=>w.id===weaponId);
 const make=(id,owner,h,q,r,facing)=>({id,owner_id:owner,q,r,facing,public_state:{libraryId:h.id},private_state:{trial:{libraryId:h.id,weaponReadiness:initialWeaponHistory(1,h.id),powerAllocation:{turn:1,deactivated:[]},ewAllocation:{turn:1,offensive:{},defensive:0}}}});
 const a=make('a','p1',hull,5,5,0),targetHull=hullProfile('centauri-primus-v3-2e-sf');
 const b=Array.from({length:6},(_,i)=>{let p=a;for(let j=0;j<3;j++)p=advanceHex(p,i);return make('b','p2',targetHull,p.q,p.r,(i+3)%6)}).find(x=>checkMountArc({shooter:a,target:x,arc:mount.arc}).allowed);
 assert.ok(b);
 a.private_state.trial.weaponReadiness[mount.id][1]={lastFiredTurn:1-interval,lastActivatedTurn:2-interval};
 const shot={shipId:a.id,mountId:mount.id,gun:1,mode:'Pulse',role:'offensive',targetId:b.id,order:1};
 const result=resolveVorchanShipFire({turn:1,ships:[a,b],declarations:[{playerId:'p1',fire:{shots:[shot]}}],defences:[],rolls:[{attackId:a.id+':'+mount.id+':1',roll:1}],terrainVerified:true});
 assert.equal(result.complete,true,JSON.stringify(result.results[0].blockers));const attack=result.results[0];assert.equal(attack.rateOfFireTurns,interval);assert.equal(attack.hit,true);
 const dice=shipDamageDice(weapon,attack,()=>3);
 const damage=buildPulseDamage({weapon,rateOfFireTurns:attack.rateOfFireTurns,targetNumber:attack.targetNumber,attackRoll:attack.roll,volleyRoll:dice.volleyRoll});
 assert.ok(damage.damage>0);assert.equal(damage.rateOfFireTurns,interval);
});
