import {refreshContacts} from '../shared/campaign-intelligence.mjs';
import {createVorlonPower,prepareVorlonAllocation,settleVorlonMovement,capacitorCharge,payVorlon} from '../shared/vorlon-power.mjs';
import {sectionalRecoverySupply} from '../shared/campaign-readiness.mjs';
import {basePowerNetwork,isStarbase} from '../shared/starbase-rules.mjs';
import {generalSystemPower} from '../shared/advanced-ship-state.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {reduceLogistics} from '../shared/campaign-logistics.mjs';
import {testLogisticsCampaignDefinition} from '../shared/campaign-setup.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {newSetup,testCampaignDefinition,reduceSetup} from '../shared/campaign-setup.mjs';
import {campaignFleetRules as rules,campaignHullSupported} from '../shared/campaign-fleet.mjs';
import {campaignBattleEngine,prepareCampaignCarrier} from '../worker/campaign-battle-engine.mjs';
import {prepareCampaignBattle} from '../shared/campaign-battle.mjs';
import {reduceAftermath} from '../shared/campaign-aftermath.mjs';
import {requiredActors,executeBattle,battleView} from '../shared/automated-battle.mjs';
import {copy,validateCampaign} from '../shared/campaign-state.mjs';
import {getBuiltinShip,listBuiltinShips} from '../shared/ship-catalog.mjs';
function create(scenario){return newSetup({campaignId:'specialist-engine',ownerId:'p1',opponentId:'p2',seed:42,scenario,creationFingerprint:'e'.repeat(64)});}
function encounter(s){
 s.status='awaiting-battle';s.pulse++;const location={kind:'system',systemId:'west',hexId:'h-1-2'};
 for(const f of s.taskForces){f.location=copy(location);f.mission='combat';delete f.retreat;}
 const id='encounter-'+s.pulse+'-0';s.movement={locked:[],encounters:[{id,pulse:s.pulse,location,taskForceIds:s.taskForces.map(f=>f.id),decisions:[{ownerId:'p1',choice:'fight'},{ownerId:'p2',choice:null}],status:'battle-requested'}]};
 refreshContacts(s,rules);
 return prepareCampaignBattle(s,id,'p1','game-'+s.pulse,campaignBattleEngine);
}
test('actual independent Sentri and Gorith flights initialise a fighter-only engine encounter, with no fictitious ship',()=>{
 const s=create({...testCampaignDefinition(),independentFighters:true,endurance:false});
 reduceSetup(s,{type:'deploy',ships:[],fighters:[{catalogId:'centauri-sentri-v3-2e-sf',systemId:'west',hexId:'h-0-2'}]},'p1',rules);
 reduceSetup(s,{type:'accept'},'p2',rules);
 reduceSetup(s,{type:'deploy',ships:[],fighters:[{catalogId:'narn-gorith-v2-2e-sf',systemId:'east',hexId:'h-4-2'}]},'p2',rules);
 reduceSetup(s,{type:'start'},'p1',rules);
 const {battle,link}=encounter(s);validateCampaign(s);
 assert.equal(battle.ships.length,0);assert.equal(battle.fighterFlights.length,2);assert.equal(battle.phase,'initiative');
 assert.deepEqual(requiredActors(battle).sort(),['p1','p2']);
 // Engine-only fixture uses deterministic immediate dice, not production prompts.
 let b={...battle,interactiveDice:false};
 b=executeBattle(b,'p1',{type:'initiative',unitId:b.fighterFlights.find(f=>f.owner_id==='p1').id},()=>10);
 b=executeBattle(b,'p2',{type:'initiative',unitId:b.fighterFlights.find(f=>f.owner_id==='p2').id},()=>11);
 assert.notEqual(b.phase,'initiative');assert.equal(b.status,'active');
 assert.ok(battleView(b,'p1'));assert.ok(battleView(b,'p2'));
 // Controlled finished snapshot: verifies actual persistent engine handoff.
 b.status='finished';b.winner='p1';b.fighterFlights.find(f=>f.owner_id==='p2').status='escaped';b.fighterFlights.find(f=>f.owner_id==='p1').fighters[0].damage=2;
 reduceAftermath(s,{gameId:link.gameId,battleRevision:7,winner:'p1',state:b,unitMap:copy(link.unitMap)},'p1',rules);
 const next=encounter(s).battle;assert.equal(next.fighterFlights.find(f=>f.owner_id==='p1').fighters[0].damage,2);
});
test('actual ready-only Vorlon capacitor persists charge and damage into another encounter',()=>{
 const id='vorlon-battle-destroyer-v2-2e-sf',h=getBuiltinShip(id);
 assert.equal(campaignHullSupported(h),false);assert.equal(campaignHullSupported(h,true),true);
 const s=create({...testCampaignDefinition(),specialistReady:true,missions:false,endurance:false});
 reduceSetup(s,{type:'deploy',ships:[{catalogId:id,systemId:'west',hexId:'h-0-2'}]},'p1',rules);
 reduceSetup(s,{type:'accept'},'p2',rules);
 reduceSetup(s,{type:'deploy',ships:[{catalogId:'centauri-vorchan-v3-2e-sf',systemId:'east',hexId:'h-4-2'}]},'p2',rules);
 reduceSetup(s,{type:'start'},'p1',rules);
 const {battle,link}=encounter(s),v=battle.ships.find(x=>x.owner_id==='p1'),t=v.private_state.trial,cap=h.scs.systems.find(x=>x.kind==='capacitor');
 t.vorlonPower.capacitors[cap.id].charge=3;t.vorlonPower.turn=4;t.vorlonPower.recharged=true;t.vorlonPower.payments={old:{cost:1}};
 t.condition.damage.tracks[cap.id].marked=2;battle.turn=4;battle.status='finished';battle.winner='p1';battle.ships.find(x=>x.owner_id==='p2').withdrawn=true;
 reduceAftermath(s,{gameId:link.gameId,battleRevision:7,winner:'p1',state:battle,unitMap:copy(link.unitMap)},'p1',rules);
 const next=encounter(s).battle,restored=next.ships.find(x=>x.owner_id==='p1').private_state.trial;
 assert.equal(restored.vorlonPower.capacitors[cap.id].charge,3);assert.equal(restored.vorlonPower.capacitors[cap.id].intact,cap.boxes-2);assert.equal(restored.vorlonPower.turn,0);
 assert.deepEqual(restored.vorlonPower.payments,{});assert.equal(restored.condition.damage.tracks[cap.id].marked,2);
});

test('actual Primus initial preparation and strategic disembark preserve purchased fighter slots and do not create a battle',()=>{
 const id='centauri-primus-v3-2e-sf',fighter='centauri-sentri-v3-2e-sf';
 const s=create({...testLogisticsCampaignDefinition(),independentFighters:true,endurance:false});
 reduceSetup(s,{type:'deploy',ships:[{catalogId:id,systemId:'west',hexId:'h-0-2',fighterFlights:{[fighter]:1}}]},'p1',rules);
 reduceSetup(s,{type:'accept'},'p2',rules);
 reduceSetup(s,{type:'deploy',ships:[{catalogId:'centauri-vorchan-v3-2e-sf',systemId:'east',hexId:'h-4-2'}]},'p2',rules);
 reduceSetup(s,{type:'start'},'p1',rules);
 const carrier=s.units.find(u=>u.ownerId==='p1'),r={...rules,prepareCarrier:prepareCampaignCarrier};
 reduceLogistics(s,{type:'prepare-carrier',carrierId:carrier.id},'p1',r);
 assert.equal(carrier.condition.fighterFlights.length,1);assert.equal(carrier.condition.fighterFlights[0].fighters.length,6);assert.equal(s.battleLinks.length,0);
 assert.throws(()=>reduceLogistics(s,{type:'prepare-carrier',carrierId:carrier.id},'p1',r),RangeError);
 const f=carrier.condition.fighterFlights[0];reduceLogistics(s,{type:'disembark-fighters',carrierId:carrier.id,flightId:f.id,transferId:'first-flight'},'p1',r);
 assert.equal(carrier.condition.fighterFlights.length,0);assert.equal(s.units.find(u=>u.id==='transfer-alpha-first-flight').condition.flight.fighters.length,6);validateCampaign(s);
});

test('actual ready-only unmanned open-space satellite loses control from restored command damage; no reset next encounter',()=>{
 const h=listBuiltinShips().map(x=>getBuiltinShip(x.id)).find(x=>['osat','orbital_satellite'].includes(x.class)&&x.unmanned===true&&x.selectable&&x.automaticCombatReady&&!x.scenarioOnly);
 assert.ok(h,'reviewed unmanned satellite exists');assert.equal(campaignHullSupported(h,true),true);
 const s=create({...testCampaignDefinition(),specialistReady:true,missions:false,endurance:false,sides:testCampaignDefinition().sides.map(x=>({...x,budget:10000}))});
 const a={systemId:'west',hexId:'h-0-2'},b={systemId:'east',hexId:'h-4-2'},controller='centauri-vorchan-v3-2e-sf';
 reduceSetup(s,{type:'deploy',ships:[{catalogId:h.id,satelliteControl:'open-space',...a},{catalogId:controller,...a}]},'p1',rules);
 reduceSetup(s,{type:'accept'},'p2',rules);reduceSetup(s,{type:'deploy',ships:[{catalogId:controller,...b}]},'p2',rules);reduceSetup(s,{type:'start'},'p1',rules);
 const {battle,link}=encounter(s),sat=battle.ships.find(x=>x.private_state.trial.libraryId===h.id),command=battle.ships.find(x=>x.owner_id==='p1'&&x!==sat),t=command.private_state.trial;
 assert.equal(!!sat.private_state.trial.osatControlLost,false);
 for(const sys of getBuiltinShip(controller).scs.systems.filter(x=>x.kind==='command'))t.condition.damage.tracks[sys.id].marked=sys.boxes;
 battle.status='finished';battle.winner='p1';battle.turn=3;battle.ships.find(x=>x.owner_id==='p2').withdrawn=true;
 // Simulate a saved command-damaged controller without relying on fresh
 // hulls at the next encounter to decide command authority.
 reduceAftermath(s,{gameId:link.gameId,battleRevision:7,winner:'p1',state:battle,unitMap:copy(link.unitMap)},'p1',rules);
 const next=encounter(s).battle,ns=next.ships.find(x=>x.private_state.trial.libraryId===h.id);
 assert.equal(ns.private_state.trial.osatControlLost,true);
});

test('sectional reactor surprise restores actual generation in 25 percent steps without clearing permanent loss',()=>{
 assert.deepEqual([1,2,3,4,5,6,7].map(t=>sectionalRecoverySupply(47,3,t)),[0,0,9,21,32,44,44]);
 const h=listBuiltinShips().map(x=>getBuiltinShip(x.id)).find(x=>isStarbase(x)&&campaignHullSupported(x,true,true)&&x.extraPower===0);
 assert.ok(h,'reviewed reactor base available');
 const fixed=generalSystemPower(h),damage=newCondition(h.id).damage,deactivated=Object.keys(fixed);
 const full=basePowerNetwork({hull:h,systemPower:fixed,damage,deactivated}),cold=basePowerNetwork({hull:h,systemPower:fixed,damage,deactivated,surpriseTurn:1}),quarter=basePowerNetwork({hull:h,systemPower:fixed,damage,deactivated,surpriseTurn:3});
 assert.ok(full.valid&&cold.valid&&quarter.valid);assert.ok(cold.sections.every(x=>x.supply===0));assert.ok(quarter.sections.every(x=>x.supply===Math.round(full.sections.find(y=>y.reactorId===x.reactorId).supply/4)));
 const organic=getBuiltinShip('vorlon-battle-destroyer-v2-2e-sf');assert.equal(campaignHullSupported(organic,true,true),true);assert.equal(campaignHullSupported(organic,true,false),true);
 const s=create({...testCampaignDefinition(),specialistReady:true,missions:true});assert.equal(s.definition.missions,true);assert.equal(s.definition.specialistReady,true);
});

test('approved capacitor surprise preserves charge for two turns, then resumes ordinary recharge and spending',()=>{
 const h=getBuiltinShip('vorlon-battle-destroyer-v2-2e-sf'),cap=h.scs.systems.find(x=>x.kind==='capacitor');
 let t={libraryId:h.id,condition:newCondition(h.id),campaignReadiness:{mode:'surprised',checkedTurn:1},vorlonPower:createVorlonPower(h,{[cap.id]:3})};
 const e={freeThrust:5,sensorStrength:0,destroyedSystems:[]};
 for(const turn of [1,2]){
  assert.throws(()=>prepareVorlonAllocation({hull:h,trial:t,turn,condition:e,purchasedThrust:1}),RangeError);
  const p=prepareVorlonAllocation({hull:h,trial:t,turn,condition:e,shutdown:true});
  assert.equal(capacitorCharge(p.state),3);assert.equal(p.allocation.availablePower,0);assert.equal(p.allocation.reactorShutdown,false);assert.equal(p.state.shutdown,false);
  assert.throws(()=>payVorlon(p.state,{turn,eventId:'shot',purpose:'weapon',cost:1}),RangeError);
  t=settleVorlonMovement(h,{...t,vorlonPower:p.state,powerAllocation:p.allocation},turn);assert.equal(capacitorCharge(t.vorlonPower),3);
 }
 t.campaignReadiness.checkedTurn=3;const p=prepareVorlonAllocation({hull:h,trial:t,turn:3,condition:{...e,sensorStrength:5}});
 t=settleVorlonMovement(h,{...t,vorlonPower:p.state,powerAllocation:p.allocation},3);
 assert.equal(capacitorCharge(t.vorlonPower),Math.min(cap.boxes,3+cap.rechargeRate));assert.equal(t.vorlonPower.campaignRestricted,undefined);
 assert.equal(capacitorCharge(payVorlon(t.vorlonPower,{turn:3,eventId:'shot',purpose:'weapon',cost:1})),capacitorCharge(t.vorlonPower)-1);
});
