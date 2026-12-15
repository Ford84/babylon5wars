import test from 'node:test';
import assert from 'node:assert/strict';
import {newSetup,testCampaignDefinition} from '../shared/campaign-setup.mjs';
import {copy,validateCampaign,campaignView,canonical} from '../shared/campaign-state.mjs';
import {reduceAftermath} from '../shared/campaign-aftermath.mjs';
import {reduceMovement} from '../shared/campaign-movement.mjs';
import {encounterPlan} from '../shared/campaign-battle.mjs';
import {restoreCampaignCondition} from '../shared/campaign-condition.mjs';
const L=hexId=>({kind:'system',systemId:'west',hexId});
const rules={destroyed:x=>!!x.private_state.trial.condition.damage.shipDestroyed,settleCraft:()=>[],detectionRank:u=>u.condition.condition?.effects.sensorLoss===8?0:1,movementCapability:u=>({mobile:u.condition.condition?.effects.engineLoss!==10,jump:true,elint:false,shadowRange:1,commerce:true})};
function fixture(){
 const s=newSetup({campaignId:'aftermath',ownerId:'p1',opponentId:'p2',seed:42,scenario:testCampaignDefinition(),creationFingerprint:'d'.repeat(64)});
 s.status='awaiting-battle';s.pulse=1;s.revision=4;s.setup.consent.forEach(c=>{c.accepted=true;c.ready=true;});
 s.taskForces=['a','b'].map((id,i)=>({id,ownerId:'p'+(i+1),mission:'combat',location:L('h-1-2')}));
 s.units=s.taskForces.map((f,i)=>({id:'u'+i,ownerId:f.ownerId,taskForceId:f.id,catalogId:'hull-'+i,kind:'ship',condition:{initial:true},dataRevision:1,purchase:{catalogId:'hull-'+i},combatPoints:200}));
 const unitMap=s.units.map(u=>({campaignUnitId:u.id,battleUnitId:'battle-'+u.id,ownerId:u.ownerId,taskForceId:u.taskForceId}));
 const link={id:'encounter-1-0',encounterId:'encounter-1-0',gameId:'game-1',pulse:1,taskForceIds:['a','b'],unitMap,status:'active'};
 s.battleLinks=[link];
 s.movement={locked:[],encounters:[{id:link.id,pulse:1,location:L('h-1-2'),taskForceIds:['a','b'],decisions:[{ownerId:'p1',choice:'fight'},{ownerId:'p2',choice:null}],status:'battle-active',battleId:link.gameId}]};
 const state={status:'finished',turn:5,winner:'p1',ships:s.units.map((u,i)=>({id:'battle-'+u.id,owner_id:u.ownerId,withdrawn:i===1,private_state:{trial:{libraryId:u.catalogId,shipDataRevision:1,condition:{damage:{tracks:{hull:{marked:3+i}}},effects:{sensorLoss:8,engineLoss:0},lastCriticalTurn:5},ammunitionReserve:2-i,jump:{readyTurn:8,powered:true}}}})),fighterFlights:[],shuttles:[]};
 return {s:validateCampaign(s),handoff:{gameId:link.gameId,battleRevision:7,winner:'p1',unitMap:copy(unitMap),state}};
}
test('finished result preserves surviving ship identities and finite stores; losing fleet must retreat on its next move',()=>{
 const {s,handoff}=fixture();reduceAftermath(s,handoff,'p1',rules);
 assert.equal(s.status,'active');assert.equal(s.battleLinks[0].status,'resolved');assert.equal(s.battleLinks[0].battleRevision,7);
 assert.equal(s.units.find(u=>u.id==='u0').condition.condition.damage.tracks.hull.marked,3);
 assert.equal(s.units.find(u=>u.id==='u1').condition.inventory.ammunitionReserve,1);
 assert.equal(s.taskForces.find(f=>f.id==='a').location.hexId,'h-1-2');
 assert.equal(s.taskForces.find(f=>f.id==='b').retreat.duePulse,2);
 const before=canonical(s);reduceAftermath(s,handoff,'p2',rules);assert.equal(canonical(s),before);
 assert.throws(()=>reduceAftermath(s,{...handoff,battleRevision:8},'p2',rules),RangeError);
 assert.throws(()=>reduceMovement(s,{type:'orders',pulse:2,orders:[{taskForceId:'b',mission:'combat',path:[]}]},'p2',rules),RangeError);
 assert.throws(()=>reduceMovement(s,{type:'orders',pulse:2,orders:[{taskForceId:'b',mission:'convoy',path:['h-2-2']}]},'p2',rules),RangeError);
 for(const [actor,id,path] of [['p1','a',[]],['p2','b',['h-2-2']]]){
  reduceMovement(s,{type:'orders',pulse:2,orders:[{taskForceId:id,mission:'combat',path}]},actor,rules);
  reduceMovement(s,{type:'lock-orders',pulse:2},actor,rules);
 }
 assert.equal(s.pulse,2);assert.equal(s.taskForces.find(f=>f.id==='b').location.hexId,'h-2-2');assert.equal(s.taskForces.find(f=>f.id==='b').retreat,undefined);
 assert.equal(s.movement.encounters.length,0);assert.equal(encounterPlan(s,'encounter-1-0','p1').existing.gameId,'game-1');validateCampaign(s);
});
test('destroyed ships and empty fleets removed; archived mappings survive and remain private',()=>{
 const {s,handoff}=fixture();handoff.state.ships[1].private_state.trial.condition.damage.shipDestroyed=true;
 reduceAftermath(s,handoff,'p2',rules);
 assert.equal(s.units.length,1);assert.equal(s.taskForces.length,1);assert.equal(s.status,'active');
 assert.equal(s.battleLinks[0].outcomes[1].disposition,'destroyed');
 assert.equal(campaignView(s,'p1').battleLinks[0].outcomes.length,1);
 assert.equal(campaignView(s,'p2').battleLinks[0].outcomes[0].disposition,'destroyed');
 assert.equal(campaignView(s,'p2').units.length,0);validateCampaign(s);
});
test('authoritative capture transfers the existing unit and does not create a duplicate',()=>{
 const {s,handoff}=fixture();handoff.state.ships[1].owner_id='p1';handoff.state.ships[1].withdrawn=false;
 handoff.state.ships[1].private_state.trial.capturedWeaponsLocked=true;
 handoff.state.ships[1].private_state.trial.marineCapture={crewRemaining:1};
 reduceAftermath(s,handoff,'p1',rules);
 assert.equal(s.units.length,2);assert.equal(s.units.find(u=>u.id==='u1').ownerId,'p1');assert.equal(s.units.find(u=>u.id==='u1').taskForceId,'a');assert.equal(s.taskForces.length,1);
 assert.equal(s.units.find(u=>u.id==='u1').condition.inventory.capturedWeaponsLocked,true);
 assert.equal(s.units.find(u=>u.id==='u1').condition.inventory.marineCapture.crewRemaining,1);
 assert.equal(s.battleLinks[0].outcomes[1].disposition,'captured');validateCampaign(s);
});
test('immobile defeated vessel is archived as abandoned, not destroyed or magically moved',()=>{
 const {s,handoff}=fixture();handoff.state.ships[1].private_state.trial.condition.effects.engineLoss=10;
 reduceAftermath(s,handoff,'p1',rules);const o=s.battleLinks[0].outcomes[1];
 assert.equal(o.disposition,'abandoned');assert.deepEqual(o.location,L('h-1-2'));assert.equal(o.condition.condition.effects.engineLoss,10);
 assert.equal(s.units.length,1);validateCampaign(s);
});
test('another unresolved encounter keeps movement paused; declining it resumes movement',()=>{
 const {s,handoff}=fixture();const l=L('h-3-2');
 s.taskForces.push({id:'c',ownerId:'p1',location:l,mission:'combat'},{id:'d',ownerId:'p2',location:l,mission:'combat'});
 for(const [i,f] of s.taskForces.slice(2).entries())s.units.push({id:'extra-'+i,ownerId:f.ownerId,taskForceId:f.id,catalogId:'hull-extra',kind:'ship',condition:{initial:true}});
 s.movement.encounters.push({id:'encounter-1-1',pulse:1,location:l,taskForceIds:['c','d'],decisions:[{ownerId:'p1',choice:null},{ownerId:'p2',choice:null}],status:'pending'});
 reduceAftermath(s,handoff,'p1',rules);assert.equal(s.status,'awaiting-battle');
 for(const actor of ['p1','p2'])reduceMovement(s,{type:'encounter-decision',encounterId:'encounter-1-1',choice:'decline'},actor,rules);
 assert.equal(s.status,'active');validateCampaign(s);
});
test('draw requires surviving mobile fleets of both sides to leave; malformed handoffs fail closed',()=>{
 const {s,handoff}=fixture();
 assert.throws(()=>reduceAftermath(copy(s),handoff,'outsider',rules),RangeError);
 const bad=copy(handoff);bad.state.ships[0].private_state.trial.libraryId='wrong';
 assert.throws(()=>reduceAftermath(copy(s),bad,'p1',rules),RangeError);
 const notFinished=copy(handoff);notFinished.state.status='active';
 assert.throws(()=>reduceAftermath(copy(s),notFinished,'p1',rules),RangeError);
 handoff.winner=null;handoff.state.winner=null;
 reduceAftermath(s,handoff,'p1',rules);assert.ok(s.taskForces.every(f=>f.retreat?.duePulse===2));
});
test('next-battle portable import preserves the exact surviving damage and ammunition',()=>{
 const {s,handoff}=fixture();reduceAftermath(s,handoff,'p1',rules);const u=s.units.find(x=>x.id==='u0');
 const ship={id:'next',owner_id:'p1',q:0,r:0,facing:2,speed:0,private_state:{trial:{condition:{damage:{tracks:{hull:{marked:0}}},effects:{}},ammunitionReserve:99,jump:{readyTurn:1}}}};
 restoreCampaignCondition({fighterFlights:[],shuttles:[]},ship,u.condition,u);
 assert.equal(ship.private_state.trial.condition.damage.tracks.hull.marked,3);assert.equal(ship.private_state.trial.ammunitionReserve,2);assert.equal(ship.private_state.trial.jump.readyTurn,3);
});
