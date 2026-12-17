import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattle,executeBattle} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {validateScenarioHazards} from '../shared/hyperspace-scenario-setup.mjs';
import {podOptions,refreshPods} from '../shared/breaching-pod-battle.mjs';
import {forcedUnitAvailable} from '../shared/forced-jump-entry.mjs';

const players=[{user_id:'p1'},{user_id:'p2'}];
const rows=()=>players.map((p,i)=>{
 const t=newVorchanTrialState('s'+i,p.user_id,3+i*8,10,i?4:1);
 if(!i)t.boarding={shuttles:1};
 return {id:'s'+i,owner_id:p.user_id,label:'Ship '+i,q:3+i*8,r:10,facing:i?4:1,speed:0,private_state:{trial:t}};
});
test('purchased pods start and attach during hyperspace operations with hazards',()=>{
 const hazards=[{id:'r',type:'hyperspace-rapids',hexes:[{q:3,r:10}],severity:3,flowDirection:1}];
 const {scenario}=validateScenarioHazards(hazards,{mapPreset:'standard',environment:'hyperspace',terrainType:'hyperspace',owners:['p1','p2']});
 let s=createBattle(rows(),players,'standard',{operations:true,mapEnvironment:'hyperspace',scenario:{...scenario,terrainType:'hyperspace'}});
 const p=s.shuttles.find(x=>x.craftType?.includes('breaching-pod'));
 assert.ok(p,'purchased pod is initialised');
 const target=s.ships[1];
 Object.assign(p,{status:'deployed',q:target.q,r:target.r,speed:0,facing:1,movement:{turn:1,remaining:0}});
 s.phase='boarding_approach';
 assert.ok(podOptions(s,'p1').some(o=>o.podId===p.id&&o.targetId===target.id));
 s=executeBattle(s,'p1',{type:'pod-attach',podId:p.id,targetId:target.id},()=>10);
 const attached=s.shuttles.find(x=>x.id===p.id);
 assert.equal(attached.podAttachment.targetId,target.id);
 assert.equal(forcedUnitAvailable(s,attached),false);
 Object.assign(s.ships[1],{q:12,r:10});refreshPods(s);
 assert.equal(attached.q,12);
});
