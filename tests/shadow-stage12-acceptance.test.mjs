import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattle,requiredActors,executeResearchStep} from '../shared/automated-battle.mjs';
import {SCENARIOS,seededDie} from '../scripts/ai-battle-simulation.mjs';
import {hullModel} from '../shared/ship-assets.mjs';
import {OUTPOST_ID,outpostScenarioId} from '../shared/shadow-outpost.mjs';
const players=['red','blue'].map(user_id=>({user_id,role:'player'}));
const scenario={shadowTelepathyScenario:{agreed:true,telepaths:[{unitId:'b1',kind:'ordinary',rating:8,location:'command'}],pilots:[{unitId:'r1',compatible:true,nativeShadowCPU:false,rating:2}]},shadowAutonomousScenario:{agreed:true,flights:[{ownerId:'red',count:2,q:7,r:15,facing:1,speed:0}]},shadowEnergyCloudScenario:{agreed:true,hexes:[{q:7,r:15}]}};
test('combined special scenario initialisation and persistence: autonomous deployment precedes exposure sampling',()=>{
 const s=createBattle(SCENARIOS['shadow-carrier'].rows(),players,'standard',{operations:true,combatFlow:'automatic',initialDie:seededDie(19),scenario});
 const f=s.fighterFlights.find(x=>x.scenarioDeployed);
 assert.ok(f);assert.equal(f.shadowCloud.exposure.consecutive,1);assert.equal(s.shadowTelepaths.scenarioPoints.blue,400);
 assert.equal(s.scenario.shadowAutonomousFighters.points.red,300);
 const reload=JSON.parse(JSON.stringify(s));
 assert.deepEqual(requiredActors(reload),requiredActors(s));
 assert.equal(reload.fighterFlights.find(x=>x.id===f.id).shadowCloud.exposure.turn,1);
 assert.equal(reload.scenario.shadowTelepathyScenario,undefined);
 assert.equal(reload.scenario.shadowAutonomousScenario,undefined);
 assert.equal(reload.scenario.shadowEnergyCloudScenario,undefined);
});
test('registered and valued Outpost resolve the same dedicated asset',()=>{
 const original=hullModel(OUTPOST_ID),priced=hullModel(outpostScenarioId(5000));
 assert.equal(original.format,'glb-gzip');assert.equal(priced.url,original.url);
 assert.equal(priced.mapSize,42);assert.equal(priced.previewSize,84);
});
