import test from 'node:test';
import assert from 'node:assert/strict';
import {newSetup,testLogisticsCampaignDefinition,reduceSetup} from '../shared/campaign-setup.mjs';
import {campaignFleetRules as rules} from '../shared/campaign-fleet.mjs';
import {newCondition,effectiveCondition} from '../shared/ship-condition.mjs';
import {recordRepairableCritical} from '../shared/critical-repair.mjs';
import {reduceLogistics} from '../shared/campaign-logistics.mjs';
import {reduceMovement} from '../shared/campaign-movement.mjs';
import {copy,validateCampaign} from '../shared/campaign-state.mjs';

test('reviewed Vorchan: actual critical contributions repair, fatigue modifies tactical stats, and supply resets age',()=>{
 const s=newSetup({campaignId:'real-logistics',ownerId:'p1',opponentId:'p2',seed:42,scenario:testLogisticsCampaignDefinition(),creationFingerprint:'a'.repeat(64)});
 const catalogId='centauri-vorchan-v3-2e-sf';
 reduceSetup(s,{type:'deploy',ships:[{catalogId,systemId:'west',hexId:'h-0-2'}]},'p1',rules);
 reduceSetup(s,{type:'accept'},'p2',rules);
 reduceSetup(s,{type:'deploy',ships:[{catalogId,systemId:'east',hexId:'h-4-2'}]},'p2',rules);
 reduceSetup(s,{type:'start'},'p1',rules);
 const u=s.units.find(x=>x.ownerId==='p1'),h=rules.lookup(catalogId),engine=h.scs.systems.find(x=>x.kind==='engine');
 const t={libraryId:catalogId,campaignReadiness:{mode:'ready'},condition:newCondition(catalogId)};
 const old=copy(t);t.condition.damage.tracks[engine.id].marked=1;t.condition.effects.engineLoss=2;
 recordRepairableCritical(old,t,h,engine,1,{effects:['Free Thrust Reduced By 2']});
 assert.equal(t.condition.repairCriticals.length,1);
 const nominal=effectiveCondition(t,1),fatigued=effectiveCondition({...t,campaignEndurancePenalty:1},1);
 assert.equal(fatigued.freeThrust,Math.max(0,nominal.freeThrust-1));
 assert.equal(fatigued.sensorStrength,Math.max(0,nominal.sensorStrength-1));
 assert.equal(fatigued.initiativeModifier,nominal.initiativeModifier-1);
 u.condition={version:1,initial:false,catalogId,dataRevision:u.dataRevision,sourceTurn:1,condition:t.condition,inventory:{},advanced:{},jump:null,fighterFlights:[],shuttles:[]};
 u.enduranceAge=42;u.endurancePenalty=1;u.enduranceImmobile=false;
 reduceLogistics(s,{type:'repair',queueId:'engine',unitId:u.id,mode:'self',systemId:engine.id},'p1',rules);
 assert.equal(s.queues[0].duration,2);
 for(let i=0;i<2;i++)for(const actor of ['p1','p2']){
  const pulse=s.pulse+1,orders=s.taskForces.filter(f=>f.ownerId===actor).map(f=>({taskForceId:f.id,mission:'combat',path:[]}));
  reduceMovement(s,{type:'orders',pulse,orders},actor,rules);reduceMovement(s,{type:'lock-orders',pulse},actor,rules);
 }
 assert.equal(u.enduranceAge,0);assert.equal(u.condition.condition.damage.tracks[engine.id].marked,0);assert.equal(u.condition.condition.effects.engineLoss,0);assert.equal(s.queues[0].status,'completed');validateCampaign(s);
});
