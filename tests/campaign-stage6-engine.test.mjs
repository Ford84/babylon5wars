import {refreshContacts} from '../shared/campaign-intelligence.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {newSetup,testCampaignDefinition,reduceSetup} from '../shared/campaign-setup.mjs';
import {campaignFleetRules as rules} from '../shared/campaign-fleet.mjs';
import {campaignBattleEngine} from '../worker/campaign-battle-engine.mjs';
import {prepareCampaignBattle} from '../shared/campaign-battle.mjs';
import {reduceAftermath} from '../shared/campaign-aftermath.mjs';
import {copy,validateCampaign} from '../shared/campaign-state.mjs';
import {SENTRI_FLIGHT_DATA} from '../shared/centauri-combat-data.mjs';
import {sensorSystem} from '../shared/lcv-rules.mjs';
function encounter(s){
 s.status='awaiting-battle';const location={kind:'system',systemId:'west',hexId:'h-1-2'};
 for(const f of s.taskForces){f.location=copy(location);f.mission='combat';delete f.retreat;}
 const id='encounter-'+s.pulse+'-0';
 s.movement={locked:[],encounters:[{id,pulse:s.pulse,location,taskForceIds:s.taskForces.map(f=>f.id),decisions:[{ownerId:'p1',choice:'fight'},{ownerId:'p2',choice:null}],status:'battle-requested'}]};
 refreshContacts(s,rules);
 return prepareCampaignBattle(s,id,'p1','game-'+s.pulse,campaignBattleEngine);
}
test('actual Primus carrier and Vorchan: damaged sensors and recovered fighters survive a second battle creation',()=>{
 const s=newSetup({campaignId:'real-aftermath',ownerId:'p1',opponentId:'p2',seed:42,scenario:testCampaignDefinition(),creationFingerprint:'e'.repeat(64)});
 reduceSetup(s,{type:'deploy',ships:[{catalogId:'centauri-primus-v3-2e-sf',fighterFlights:{[SENTRI_FLIGHT_DATA.id]:1},systemId:'west',hexId:'h-0-2'}]},'p1',rules);
 reduceSetup(s,{type:'accept'},'p2',rules);
 reduceSetup(s,{type:'deploy',ships:[{catalogId:'centauri-vorchan-v3-2e-sf',systemId:'east',hexId:'h-4-2'}]},'p2',rules);
 reduceSetup(s,{type:'start'},'p1',rules);
 s.pulse=1;const {battle,link}=encounter(s);
 const carrier=battle.ships.find(x=>x.owner_id==='p1'),t=carrier.private_state.trial;
 const sensor=sensorSystem(rules.lookup(t.libraryId));
 t.condition.damage.tracks[sensor.id].marked=sensor.boxes;
 const flight=battle.fighterFlights.find(f=>f.carrierId===carrier.id);flight.status='deployed';
 flight.fighters[0].damage=1;flight.fighters[0].droppedOut=true;flight.fighters[1].destroyed=true;
 battle.ships.find(x=>x.owner_id==='p2').withdrawn=true;
 battle.status='finished';battle.winner='p1';battle.turn=5;
 reduceAftermath(s,{gameId:link.gameId,battleRevision:7,winner:'p1',state:battle,unitMap:copy(link.unitMap)},'p1',rules);
 const u=s.units.find(x=>x.ownerId==='p1');
 assert.equal(rules.detectionRank(u),0);assert.equal(u.condition.condition.damage.tracks[sensor.id].marked,sensor.boxes);
 assert.equal(u.condition.fighterFlights.flatMap(x=>x.fighters).length,5);
 assert.ok(u.condition.fighterFlights.flatMap(x=>x.fighters).some(x=>x.damage===1&&x.repairing));
 // A later encounter fixture, after retreat and subsequent recontact.
 s.pulse=2;const next=encounter(s).battle,nextCarrier=next.ships.find(x=>x.owner_id==='p1');
 assert.equal(nextCarrier.private_state.trial.condition.damage.tracks[sensor.id].marked,sensor.boxes);
 assert.equal(next.fighterFlights.filter(f=>f.carrierId===nextCarrier.id).flatMap(f=>f.fighters).length,5);validateCampaign(s);
});
