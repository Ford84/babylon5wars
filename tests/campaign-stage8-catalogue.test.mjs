import test from 'node:test';
import assert from 'node:assert/strict';
import {newSetup,testEconomicCampaignDefinition,reduceSetup} from '../shared/campaign-setup.mjs';
import {campaignFleetRules as rules} from '../shared/campaign-fleet.mjs';
import {reduceEconomy} from '../shared/campaign-economy.mjs';
import {reduceMovement} from '../shared/campaign-movement.mjs';
import {validateCampaign} from '../shared/campaign-state.mjs';
test('reviewed Vorchan construction uses real purchase cost, hull revision and reinforcement validation',()=>{
 const scenario=testEconomicCampaignDefinition();scenario.economy.construction.find(x=>x.class==='heavy_combat').pulses=2;
 const s=newSetup({campaignId:'real-economy',ownerId:'p1',opponentId:'p2',seed:42,scenario,creationFingerprint:'a'.repeat(64)});
 const catalogId='centauri-vorchan-v3-2e-sf';
 reduceSetup(s,{type:'deploy',ships:[{catalogId,systemId:'west',hexId:'h-0-2'}]},'p1',rules);
 reduceSetup(s,{type:'accept'},'p2',rules);
 reduceSetup(s,{type:'deploy',ships:[{catalogId,systemId:'east',hexId:'h-4-2'}]},'p2',rules);
 reduceSetup(s,{type:'start'},'p1',rules);
 const initial=s.resources.find(x=>x.id==='p1').ep;
 reduceEconomy(s,{type:'build',queueId:'vorchan',facilityId:'west-yard',purchase:{catalogId},cp:0},'p1',rules);
 const q=s.queues[0];assert.equal(q.cost,rules.points(q.purchase));assert.equal(s.resources.find(x=>x.id==='p1').ep,initial-q.cost);
 for(let i=0;i<2;i++)for(const actor of ['p1','p2']){
  const pulse=s.pulse+1,orders=s.taskForces.filter(f=>f.ownerId===actor).map(f=>({taskForceId:f.id,mission:'combat',path:[]}));
  reduceMovement(s,{type:'orders',pulse,orders},actor,rules);reduceMovement(s,{type:'lock-orders',pulse},actor,rules);
 }
 assert.equal(q.status,'ready');reduceEconomy(s,{type:'deploy-reinforcement',queueId:q.id},'p1',rules);
 const u=s.units.find(x=>x.id===q.unitId);assert.equal(u.catalogId,catalogId);assert.equal(u.dataRevision,rules.lookup(catalogId).dataRevision);assert.equal(u.condition.initial,true);assert.equal(s.units.filter(x=>x.ownerId==='p1').length,2);validateCampaign(s);
});
