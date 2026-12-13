import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattle,executeBattle,requiredActors,battleView} from '../shared/automated-battle.mjs';
import {SCENARIOS,seededDie} from '../scripts/ai-battle-simulation.mjs';
import {telepathyContext,shadowTelepathOptions,refreshShadowTelepathy,startShadowPsiMovement,finishShadowPsiMovement,applyShadowPsiInitiative} from '../shared/shadow-special-battle.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
const players=['red','blue'].map(user_id=>({user_id,role:'player'}));
const config={agreed:true,telepaths:[{unitId:'b1',kind:'ordinary',rating:8,location:'command'}],pilots:[{unitId:'r1',compatible:true,nativeShadowCPU:false,rating:2}]};
function make(c=config){const rows=SCENARIOS['shadow-carrier'].rows();return createBattle(rows,players,'standard',{operations:true,combatFlow:'automatic',initialDie:seededDie(57),scenario:{vorlonStartingChargePolicy:'full',...(c?{shadowTelepathyScenario:c}:{})}});}
const t=u=>u.private_state.trial;
test('scenario admission, points, private registry and ordinary-game default',()=>{
 const s=make();assert.equal(s.shadowTelepaths.scenarioPoints.blue,400);assert.equal(s.shadowTelepaths.scenarioPoints.red,100);
 assert.equal(s.scenario.shadowTelepathyScenario,undefined);assert.equal(make(null).shadowTelepaths,undefined);
 assert.throws(()=>make({...config,agreed:false}));assert.throws(()=>make({...config,telepaths:[{...config.telepaths[0],location:'missing'}]}));
 assert.equal(telepathyContext({privateFleets:true}),false);assert.equal(telepathyContext({environment:'hyperspace'}),false);
});
test('registered ships: owner options, resistance, successful lock and speed restoration',()=>{
 const s=make();s.phase='telepathic_attacks';s.telepathyPhaseTurn=s.turn;refreshShadowTelepathy(s);
 assert.deepEqual(shadowTelepathOptions(s,'red'),[]);const o=shadowTelepathOptions(s,'blue')[0];assert.equal(o.targets[0].targetId,'r1');assert.equal(o.targets[0].threshold,6);
 assert.deepEqual(requiredActors(s),['blue']);assert.equal(battleView(s,'red').shadowTelepathOptions.length,0);
 assert.throws(()=>executeBattle(s,'red',{type:'shadow-telepath',unitId:'b1',targetId:'r1'},()=>1));
 const next=executeBattle(s,'blue',{type:'shadow-telepath',unitId:'b1',targetId:'r1'},()=>1);
 assert.equal(next.shadowTelepaths.states.b1.lock.psi,6);const target=next.ships.find(x=>x.id==='r1');
 assert.equal(t(target).condition.damage.shadowTelepathy.weaponsBlocked,true);assert.equal(t(target).condition.damage.shadowTelepathy.fighterInitiativePenalty,2);
 const copy=structuredClone(next),u=copy.ships.find(x=>x.id==='r1');delete t(u).shadowPsiMovement;u.speed=7;startShadowPsiMovement(copy);assert.equal(u.speed,1);finishShadowPsiMovement(copy);assert.equal(u.speed,7);finishShadowPsiMovement(copy);assert.equal(u.speed,7);
});
test('fighter initiative penalty applied once',()=>{const s={turn:1,shadowTelepaths:{},fighterFlights:[{initiative:{turn:1,total:20,modifiers:{}},shadowPsiInitiativePenalty:2}]};assert.equal(applyShadowPsiInitiative(s),true);assert.equal(s.fighterFlights[0].initiative.total,18);assert.equal(applyShadowPsiInitiative(s),false);});
