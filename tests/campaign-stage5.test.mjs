import test from 'node:test';
import assert from 'node:assert/strict';
import {copy,validateCampaign,campaignView,campaignRoll} from '../shared/campaign-state.mjs';
import {newSetup,testCampaignDefinition} from '../shared/campaign-setup.mjs';
import {encounterPlan,prepareCampaignBattle,finishedBattleHandoff} from '../shared/campaign-battle.mjs';
import {reduceMovement} from '../shared/campaign-movement.mjs';

const L=(hexId,systemId='west')=>({kind:'system',systemId,hexId});
function fixture(){
 const s=newSetup({campaignId:'battle-fixture',ownerId:'p1',opponentId:'p2',seed:42,scenario:testCampaignDefinition(),creationFingerprint:'b'.repeat(64)});
 s.status='awaiting-battle';s.pulse=1;s.revision=3;s.setup.consent.forEach(c=>{c.accepted=true;c.ready=true;});
 s.taskForces=[{id:'a',ownerId:'p1',mission:'combat',location:L('h-1-2')},{id:'b',ownerId:'p2',mission:'intercept',location:L('h-1-2')},{id:'remote',ownerId:'p2',mission:'ambush',location:L('h-4-2','east')}];
 s.units=s.taskForces.map((f,i)=>({id:'unit-'+i,ownerId:f.ownerId,taskForceId:f.id,catalogId:'hull-'+i,kind:'ship',condition:{initial:true},dataRevision:1,purchase:{catalogId:'hull-'+i},combatPoints:200}));
 s.movement={locked:[],encounters:[{id:'encounter-1-0',pulse:1,location:L('h-1-2'),taskForceIds:['a','b'],decisions:[{ownerId:'p1',choice:'fight'},{ownerId:'p2',choice:null}],status:'battle-requested'}]};
 return validateCampaign(s);
}
function engine(){
 let n=0;return {lookup:id=>({id,selectable:true,automaticCombatReady:true,dataRevision:1}),newId:()=> 'battle-unit-'+(++n),die:(sides,s)=>campaignRoll(s,sides),
 makeRow:({unit,position,battleUnitId})=>({id:battleUnitId,owner_id:unit.ownerId,label:unit.catalogId,...position,public_state_json:'{}',private_state_json:'{}'}),
 validateRows(rows,players,year){assert.equal(year,2259);assert.equal(players.length,2);assert.equal(rows.length,2);},
 create(rows,players,die){return {status:'active',turn:1,phase:'power',journal:[],scenario:{id:'campaign-encounter'},mapEnvironment:'normal-space',ships:rows.map(r=>({...r,public_state:{},private_state:{trial:{condition:{marker:die(10)}}}}))};},
 applyReadiness(ship,entry){ship.private_state.trial.readiness=entry.readiness;ship.private_state.trial.jumpCold=entry.jumpCold;}
 };
}
test('encounter only launches after fight and includes exactly participating fleets',()=>{
 const s=fixture(),plan=encounterPlan(s,'encounter-1-0','p1');assert.equal(plan.entries.length,2);
 assert.throws(()=>encounterPlan(s,'encounter-1-0','outsider'),RangeError);
 const declined=copy(s);declined.movement.encounters[0].status='declined';declined.movement.encounters[0].decisions.forEach(d=>d.choice='decline');declined.status='active';
 assert.throws(()=>encounterPlan(declined,'encounter-1-0','p1'),RangeError);
 const p=prepareCampaignBattle(s,'encounter-1-0','p2','game-1',engine());assert.equal(p.battle.ships.length,2);assert.equal(p.rows[0].r,0);assert.equal(p.rows[1].r,31);assert.equal(p.rows[0].facing,2);assert.equal(p.rows[1].facing,5);assert.equal(s.battleLinks.length,1);assert.equal(s.movement.encounters[0].status,'battle-active');assert.equal(s.status,'awaiting-battle');assert.equal(s.rolls.length,2);validateCampaign(s);
 const replay=prepareCampaignBattle(s,'encounter-1-0','p1','ignored',engine());assert.equal(replay.existing.gameId,'game-1');assert.equal(s.battleLinks.length,1);
 const v=campaignView(s,'p1');assert.deepEqual(v.battleLinks[0].unitMap,[{campaignUnitId:'unit-0',battleUnitId:'battle-unit-1'}]);assert.equal(v.movement.encounters[0].battleId,'game-1');assert.equal(v.units.some(u=>u.id==='unit-1'),false);
 assert.equal(v.battleLinks[0].unitMap.some(m=>m.campaignUnitId==='unit-1'),false);
 assert.throws(()=>reduceMovement(s,{type:'orders',pulse:2,orders:[]},'p1',{}),RangeError);
});
test('mission readiness classification, cruise and surprise launch, invalid damage rejection',()=>{
 const s=fixture();s.taskForces[0].mission='silent-running';let p=encounterPlan(s,'encounter-1-0','p1');assert.equal(p.entries[0].readiness,'unarmed');assert.equal(p.entries[0].jumpCold,true);
 s.taskForces[1].mission='ambush';p=encounterPlan(s,'encounter-1-0','p1');assert.equal(p.entries[0].readiness,'surprised');assert.equal(prepareCampaignBattle(copy(s),'encounter-1-0','p1','game-1',engine()).battle.ships[0].private_state.trial.readiness,'surprised');assert.equal(s.battleLinks.length,0);
 s.taskForces[0].mission='combat';p=encounterPlan(s,'encounter-1-0','p1');assert.equal(p.entries[0].readiness,'ready');assert.equal(p.entries[0].jumpCold,true);
 s.taskForces[1].mission='convoy';assert.equal(prepareCampaignBattle(copy(s),'encounter-1-0','p1','game-1',engine()).battle.ships[1].private_state.trial.readiness,'cruise');
 s.taskForces[1].mission='combat';s.units[0].condition={initial:false,damage:{hull:5}};assert.throws(()=>prepareCampaignBattle(s,'encounter-1-0','p1','game-1',engine()),RangeError);assert.equal(s.battleLinks.length,0);
});
test('finished battle handoff requires matching revision, roster and engine outcome',()=>{
 const s=fixture();const {battle,link}=prepareCampaignBattle(s,'encounter-1-0','p1','game-1',engine());
 const game={id:'game-1',revision:2,status:'finished'},stored={revision:2,state_json:JSON.stringify(battle)};
 assert.throws(()=>finishedBattleHandoff(link,stored,game),RangeError);
 battle.status='finished';battle.winner='p1';stored.state_json=JSON.stringify(battle);
 const handoff=finishedBattleHandoff(link,stored,game);assert.equal(handoff.winner,'p1');assert.equal(handoff.battleRevision,2);assert.equal(handoff.unitMap.length,2);assert.equal(s.status,'awaiting-battle');
 assert.throws(()=>finishedBattleHandoff(link,{...stored,revision:1},game),RangeError);
 battle.ships.pop();assert.throws(()=>finishedBattleHandoff(link,{...stored,state_json:JSON.stringify(battle)},game),RangeError);
});
