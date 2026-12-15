import test from 'node:test';
import assert from 'node:assert/strict';
import {newSetup,testCampaignDefinition,reduceSetup} from '../shared/campaign-setup.mjs';
import {campaignFleetRules} from '../shared/campaign-fleet.mjs';
import {campaignBattleEngine} from '../worker/campaign-battle-engine.mjs';
import {prepareCampaignBattle} from '../shared/campaign-battle.mjs';
import {campaignView,validateCampaign} from '../shared/campaign-state.mjs';
import {jumpAvailability} from '../shared/jump-operations.mjs';
import {jumpRechargeAfterShutdown} from '../shared/jump-power.mjs';

test('real engine: reviewed Vorchan encounter starts with mission-specific charge and linked identity',()=>{
 const s=newSetup({campaignId:'real-encounter',ownerId:'p1',opponentId:'p2',seed:42,scenario:testCampaignDefinition(),creationFingerprint:'a'.repeat(64)});
 for(const [actor,systemId,hexId] of [['p1','west','h-0-2'],['p2','east','h-4-2']]){
  if(actor==='p2')reduceSetup(s,{type:'accept'},actor,campaignFleetRules);
  reduceSetup(s,{type:'deploy',ships:[{catalogId:'centauri-vorchan-v3-2e-sf',systemId,hexId}]},actor,campaignFleetRules);
 }
 reduceSetup(s,{type:'start'},'p1',campaignFleetRules);
 s.pulse=1;s.status='awaiting-battle';const location={kind:'system',systemId:'west',hexId:'h-1-2'};s.taskForces.forEach(f=>{f.location={...location};f.mission=f.ownerId==='p1'?'silent-running':'combat';});
 s.movement={locked:[],encounters:[{id:'encounter-1-0',pulse:1,location,taskForceIds:s.taskForces.map(f=>f.id),decisions:[{ownerId:'p1',choice:'fight'},{ownerId:'p2',choice:null}],status:'battle-requested'}]};
 const {battle,link}=prepareCampaignBattle(s,'encounter-1-0','p1','game-1',campaignBattleEngine);validateCampaign(s);
 assert.equal(battle.operations,true);assert.equal(battle.ships.length,2);assert.equal(battle.status,'active');assert.equal(link.unitMap.length,2);
 const silent=battle.ships.find(x=>x.owner_id==='p1'),ready=battle.ships.find(x=>x.owner_id==='p2');
 for(const guns of Object.values(silent.private_state.trial.weaponReadiness))for(const h of Object.values(guns)){assert.equal(h.lastFiredTurn,0);assert.equal(h.lastActivatedTurn,1);}
 assert.equal(silent.private_state.trial.jump.readyTurn,jumpRechargeAfterShutdown(campaignBattleEngine.lookup(s.units.find(u=>u.ownerId==='p1').catalogId),1));assert.equal(jumpAvailability(battle,silent).ready,false);
 assert.ok(Object.values(ready.private_state.trial.weaponReadiness).flatMap(Object.values).every(h=>h.lastFiredTurn<0));
 assert.equal(campaignView(s,'p1').battleLinks[0].unitMap[0].battleUnitId,silent.id);
});
