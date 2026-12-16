import {campaignFighterMaintenanceSupported,planFighterMaintenance,completeFighterMaintenance} from '../shared/campaign-fighter-maintenance.mjs';
import {independentFighterReadyOn,advanceCampaignReadiness,surpriseInitiativeGroup,surpriseAdvantage} from '../shared/campaign-readiness.mjs';
import {fighterFlightData} from '../shared/fighter-catalog.mjs';
import {fighterOperationalStats} from '../shared/fighter-support.mjs';
import {fighterWeaponReadiness} from '../shared/fighter-weapons.mjs';
import {settleCampaignCraft} from '../shared/campaign-craft-aftermath.mjs';
import {reconcileRebuiltCampaignMagazines} from '../shared/campaign-fleet.mjs';
import {settleShadowCampaignBombs,expireShadowCampaignLinks,validateShadowCampaignCondition,restoreShadowCampaignCondition} from '../shared/campaign-shadow-bombs.mjs';
import {initialBombLedger,launchBomb,bombAvailability,syncBombStructure} from '../shared/shadow-fighter-bombs.mjs';
import {refreshSatelliteControl} from '../shared/orbital-satellite.mjs';
import {reduceLogistics} from '../shared/campaign-logistics.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {transferCampaignFighters,prepareCarrierComplement,recoverCampaignFieldFighter,recoverCampaignCaptiveFighter} from '../shared/campaign-carrier-transfer.mjs';
import {newSetup,testProgressionCampaignDefinition,validateDefinition,reduceSetup} from '../shared/campaign-setup.mjs';
import {reduceMovement} from '../shared/campaign-movement.mjs';
import {reduceEconomy} from '../shared/campaign-economy.mjs';
import {prepareCampaignBattle,finishedBattleHandoff} from '../shared/campaign-battle.mjs';
import {reduceAftermath} from '../shared/campaign-aftermath.mjs';
import {captureCampaignCondition,restoreCampaignCondition} from '../shared/campaign-condition.mjs';
import {recordRepairableCritical,recordSpecialistDiffuserCritical,restoreCompletedCriticals} from '../shared/critical-repair.mjs';
import {campaignView,validateCampaign,copy,canonical,campaignRoll} from '../shared/campaign-state.mjs';
import {campaignFighterPurchase,newCampaignFighter,validateIndependentFighterRoster,independentMovementCapability,independentBattleFlight,validateIndependentBattleFlights,independentAftermath,survivingIndependentOwners} from '../shared/campaign-fighters.mjs';
const sentri='centauri-sentri-v3-2e-sf',gorith='narn-gorith-v2-2e-sf';
const rules={fighterPurchase:campaignFighterPurchase,newFighter:newCampaignFighter,validateFighters:validateIndependentFighterRoster,movementCapability:independentMovementCapability,fighterAftermath:independentAftermath,validateCombined(){},detectionRank:()=>0,settleCraft:()=>[]};
function setup({near=false,endurance=true,enabled=true}={}){
 const scenario=testProgressionCampaignDefinition();scenario.independentFighters=enabled;scenario.endurance=endurance;scenario.economy.income.forEach(i=>i.ep=0);
 scenario.economy.construction.push({class:'fighter',pulses:1,costPercent:100,limit:2});
 scenario.sides[0].faction='Centauri';scenario.sides[1].faction='Narn Regime';
 if(near)scenario.sides[1].deployment=[{systemId:'west',hexId:'h-2-2'}];
 const s=newSetup({campaignId:'fighter-test',ownerId:'p1',opponentId:'p2',seed:42,scenario,creationFingerprint:'a'.repeat(64)});
 reduceSetup(s,{type:'accept'},'p2',rules);return s;
}
function deploy(s){for(const [actor,catalogId,side] of [['p1',sentri,0],['p2',gorith,1]])reduceSetup(s,{type:'deploy',ships:[],fighters:[{catalogId,...s.definition.sides[side].deployment[0]}]},actor,rules);reduceSetup(s,{type:'start'},'p1',rules);return validateCampaign(s);}
function pulse(s,paths={}){for(const actor of ['p1','p2']){const orders=s.taskForces.filter(f=>f.ownerId===actor).map(f=>({taskForceId:f.id,mission:'combat',path:paths[f.id]??[]}));reduceMovement(s,{type:'orders',pulse:s.pulse+1,orders},actor,rules);reduceMovement(s,{type:'lock-orders',pulse:s.pulse+1},actor,rules);}validateCampaign(s);}
test('fighter-only deployment validates scenario, faction, points and dates',()=>{
 const s=setup();assert.throws(()=>campaignFighterPurchase(s,'p1',{kind:'fighter',catalogId:gorith}),RangeError);
 assert.throws(()=>campaignFighterPurchase(setup({enabled:false}),'p1',{kind:'fighter',catalogId:sentri}),RangeError);
 const early=setup();early.definition.year=2000;assert.throws(()=>campaignFighterPurchase(early,'p1',{kind:'fighter',catalogId:sentri}),RangeError);
 s.definition.sides[0].budget=1;assert.throws(()=>reduceSetup(s,{type:'deploy',ships:[],fighters:[{catalogId:sentri,...s.definition.sides[0].deployment[0]}]},'p1',rules),RangeError);
 s.definition.sides[0].budget=1500;deploy(s);assert.equal(s.units.length,2);assert.ok(s.taskForces.every(f=>f.fighterOnly));assert.equal(campaignView(s,'p1').contacts.length,0);
 assert.throws(()=>reduceMovement(s,{type:'orders',pulse:1,orders:[{taskForceId:s.taskForces[0].id,mission:'combat',path:[],jump:{routeId:'link',destinationHexId:'h-0-2'}}]},'p1',rules),RangeError);
});
test('fighter production is paid once; supply and two-pulse attrition apply',()=>{
 const s=deploy(setup());const f=s.taskForces.find(x=>x.ownerId==='p1'),cost=campaignFighterPurchase(s,'p1',{kind:'fighter',catalogId:sentri}).combatPoints;
 reduceEconomy(s,{type:'build',queueId:'flight',facilityId:'west-yard',purchase:{catalogId:sentri,kind:'fighter'},cp:0},'p1',rules);
 assert.equal(s.resources.find(x=>x.id==='p1').ep,1000-cost);pulse(s);assert.equal(s.queues[0].status,'ready');
 reduceEconomy(s,{type:'deploy-reinforcement',queueId:'build-alpha-flight'},'p1',rules);assert.equal(s.units.filter(u=>u.ownerId==='p1').length,2);
 assert.throws(()=>reduceEconomy(s,{type:'deploy-reinforcement',queueId:'build-alpha-flight'},'p1',rules),RangeError);
 pulse(s,{[f.id]:['h-1-2']});assert.equal(s.units.find(u=>u.taskForceId===f.id).enduranceAge,1);
 pulse(s,{[f.id]:['h-2-2']});assert.ok(!s.units.some(u=>u.taskForceId===f.id));assert.equal(s.units.find(u=>u.id==='build-alpha-flight-fighter').enduranceAge,0);
});
test('independent encounter handoff retains active survivors without recreating a ship',()=>{
 const s=deploy(setup({near:true,endurance:false})),a=s.taskForces[0],b=s.taskForces[1];pulse(s,{[a.id]:['h-1-2'],[b.id]:['h-1-2']});
 const e=s.movement.encounters[0];reduceMovement(s,{type:'encounter-decision',encounterId:e.id,choice:'fight'},'p1',rules);let seq=0;
 const engine={makeFighter:independentBattleFlight,newId:()=> 'tactical-'+(++seq),die:(n,s)=>campaignRoll(s,n),validateRows(rows,players,year,flights){assert.equal(rows.length,0);validateIndependentBattleFlights(flights,players,'standard');},create(rows,players,die,flights){return {status:'active',turn:1,phase:'initiative',ships:[],fighterFlights:flights,shuttles:[],journal:[],campaignIndependentFlights:true};}};
 const {battle,link}=prepareCampaignBattle(s,e.id,'p1','fighter-battle',engine);
 assert.equal(battle.ships.length,0);assert.equal(survivingIndependentOwners(battle).length,2);assert.ok(link.unitMap.every(m=>m.kind==='fighter'));
 const winner=battle.fighterFlights.find(f=>f.owner_id==='p1'),loser=battle.fighterFlights.find(f=>f.owner_id==='p2');winner.fighters[0].damage=2;winner.fighters[1].destroyed=true;loser.status='escaped';
 battle.status='finished';battle.winner='p1';battle.turn=4;
 const handoff=finishedBattleHandoff(link,{revision:7,state_json:JSON.stringify(battle)},{id:link.gameId,revision:7,status:'finished'});
 reduceAftermath(s,handoff,'p1',rules);validateCampaign(s);const u=s.units.find(u=>u.ownerId==='p1');assert.equal(u.condition.flight.fighters.length,5);assert.equal(u.condition.flight.fighters[0].damage,2);assert.equal(s.taskForces.find(f=>f.ownerId==='p2').retreat.duePulse,s.pulse+1);
 const next=independentBattleFlight(u,'next',{q:0,r:0,facing:2,speed:0});assert.equal(next.fighters.length,5);assert.equal(next.fighters[0].damage,2);
 const before=canonical(s);reduceAftermath(s,handoff,'p1',rules);assert.equal(canonical(s),before);
});
test('specialist carryover resets local clocks without restoring charge, ratings or pilot wounds',()=>{
 const u={catalogId:'specialist',dataRevision:1},old={id:'old',owner_id:'p1',private_state:{trial:{libraryId:u.catalogId,shipDataRevision:1,condition:{damage:{tracks:{cap:{marked:2}},specialist:{pilot:{wounds:2,damageByTurn:{4:6,5:3}},diffusers:{systems:[{lastDischargeTurn:5,rating:2}],indeterminateAspects:{old:'front'}}}},effects:{}},vorlonPower:{turn:5,recharged:true,payments:{spent:4},capacitors:{cap:{charge:3,intact:8,penalty:1}}}}}};
 const p=captureCampaignCondition({status:'finished',turn:5,ships:[old],fighterFlights:[],shuttles:[]},old);
 const fresh={id:'new',owner_id:'p1',q:0,r:0,facing:2,speed:0,private_state:{trial:{condition:{damage:{tracks:{cap:{marked:0}}},effects:{}}}}};
 const t=restoreCampaignCondition({fighterFlights:[],shuttles:[]},fresh,p,u);
 assert.equal(t.vorlonPower.turn,0);assert.deepEqual(t.vorlonPower.payments,{});assert.equal(t.vorlonPower.capacitors.cap.charge,3);assert.equal(t.vorlonPower.capacitors.cap.penalty,1);assert.equal(t.condition.damage.tracks.cap.marked,2);
 assert.equal(t.condition.damage.specialist.pilot.wounds,2);assert.deepEqual(t.condition.damage.specialist.pilot.damageByTurn,{'-1':6,'0':3});assert.equal(t.condition.damage.specialist.diffusers.systems[0].lastDischargeTurn,0);assert.deepEqual(t.condition.damage.specialist.diffusers.indeterminateAspects,{});
});

test('specialist reactor option can coexist with optional missions; organic admission is separately guarded',()=>{
 const d=testProgressionCampaignDefinition();d.specialistReady=true;d.missions=true;assert.equal(validateDefinition(d).definition.missions,true);
 d.missions=false;const result=validateDefinition(d);assert.equal(result.definition.specialistReady,true);assert.equal(result.definition.missions,false);
});
test('strategic repair reverses only recorded sectional and capacitor penalties',()=>{
 const h={sourceMechanics:[{id:'base-section-arcs',printedData:{sections:{primary:{}}}}],scs:{systems:[]}};
 const prior={campaignReadiness:{mode:'ready'},condition:{damage:{},effects:{baseSensorLoss:{sensor:1},baseReactors:{reactor:{powerLoss:2,isolated:false}}}},vorlonPower:{capacitors:{cap:{penalty:1,charge:3}}}};
 const t=copy(prior);t.condition.effects.baseSensorLoss.sensor=3;t.condition.effects.baseReactors.reactor={powerLoss:6,isolated:true};t.vorlonPower.capacitors.cap.penalty=3;
 recordRepairableCritical(prior,t,h,{kind:'sensor',id:'sensor'},2,{effects:['Sensor Output Reduced By 2']});
 recordRepairableCritical(prior,t,h,{kind:'reactor',id:'reactor'},2,{effects:['Section Reactor Power Reduced By 4','Reactor Isolated']});
 recordRepairableCritical(prior,t,h,{kind:'capacitor',id:'cap'},2,{effects:['Capacitor Recharge Reduced By 2']});
 const before=copy(t);for(const r of t.condition.repairCriticals)r.completedTurn=3;
 restoreCompletedCriticals(before,t);assert.equal(t.condition.effects.baseSensorLoss.sensor,1);assert.equal(t.condition.effects.baseReactors.reactor.powerLoss,2);assert.equal(t.condition.effects.baseReactors.reactor.isolated,false);assert.equal(t.vorlonPower.capacitors.cap.penalty,1);assert.equal(t.vorlonPower.capacitors.cap.charge,3);
});
test('specialist diffuser repair restores ratings without restoring energy or destroyed segments',()=>{
 const h={scs:{systems:[]}},prior={campaignReadiness:{mode:'ready'},condition:{damage:{specialist:{diffusers:{systems:[{id:'d',dischargeRate:4}],segments:[{id:'a',systemId:'d',capacity:6,stored:4},{id:'b',systemId:'d',capacity:5}]}}}}};
 const t=copy(prior),d=t.condition.damage.specialist.diffusers;d.systems[0].dischargeRate=2;d.segments[0].capacity=4;d.segments[0].stored=1;d.segments[1].destroyed=true;d.segments[1].capacity=0;
 recordSpecialistDiffuserCritical(prior,t,h,{id:'d'},2);const before=copy(t);assert.equal(t.condition.repairCriticals.length,1);t.condition.repairCriticals[0].completedTurn=3;restoreCompletedCriticals(before,t);
 assert.equal(d.systems[0].dischargeRate,4);assert.equal(d.segments[0].capacity,6);assert.equal(d.segments[0].stored,1);assert.equal(d.segments[1].capacity,0);assert.equal(d.segments[1].destroyed,true);
});

test('strategic transfer conserves airframes, requires capacity, and preserves damage through a carrier relocation',()=>{
 const s=deploy(setup({endurance:false})),u=s.units.find(x=>x.ownerId==='p1'),l=copy(s.taskForces.find(f=>f.id===u.taskForceId).location);
 u.condition={version:1,initial:false,flight:{flightType:sentri,fighters:[{slot:1,damage:2},{slot:3,damage:0}]}};
 const carrier={id:'carrier',ownerId:'p1',taskForceId:'carrier-fleet',kind:'ship',catalogId:'carrier-profile',purchase:{catalogId:'carrier-profile'},dataRevision:1,combatPoints:100,condition:{version:1,initial:false,catalogId:'carrier-profile',dataRevision:1,sourceTurn:4,condition:{damage:{tracks:{}},effects:{}},inventory:{},advanced:{},jump:null,fighterFlights:[],shuttles:[]}};
 s.units.push(carrier);s.taskForces.push({id:carrier.taskForceId,ownerId:'p1',location:l,mission:'combat'});
 const cmd={type:'embark-fighters',carrierId:carrier.id,unitId:u.id},before=canonical(s);
 assert.throws(()=>transferCampaignFighters(s,cmd,'p2',rules,()=>({})),RangeError);
 assert.throws(()=>transferCampaignFighters(s,cmd,'p1',rules,b=>b.fighterFlights.length?null:{}),RangeError);
 assert.equal(canonical(s),before);
 transferCampaignFighters(s,cmd,'p1',rules,()=>({}));
 assert.ok(!s.units.some(x=>x.id===u.id));assert.equal(carrier.condition.fighterFlights[0].fighters.length,2);
 assert.equal(carrier.condition.fighterFlights[0].fighters[0].damage,2);
 assert.throws(()=>transferCampaignFighters(s,cmd,'p1',rules,()=>({})),RangeError);
 // Simulate the carrier arriving at a second friendly facility after its jump.
 const other={kind:'system',systemId:'east',hexId:'h-0-0'};
 s.definition.facilities.push({id:'arrival-yard',slot:'alpha',systemId:'east',hexId:'h-0-0',repairCapacity:1,productionCapacity:1,supply:true});
 s.taskForces.find(f=>f.id===carrier.taskForceId).location=other;
 const off={type:'disembark-fighters',carrierId:carrier.id,flightId:carrier.condition.fighterFlights[0].id,transferId:'release'};
 transferCampaignFighters(s,off,'p1',rules,()=>({}));
 const released=s.units.find(x=>x.id==='transfer-alpha-release');
 assert.equal(carrier.condition.fighterFlights.length,0);assert.equal(released.condition.flight.fighters[0].damage,2);
 assert.deepEqual(s.taskForces.find(f=>f.id===released.taskForceId).location,other);
 assert.throws(()=>transferCampaignFighters(s,off,'p1',rules,()=>({})),RangeError);
 assert.equal(campaignView(s,'p1').definition.independentFighters,true);
});

test('initial carrier preparation is owner/facility gated, atomic on adapter rejection and irreversible',()=>{
 const s=deploy(setup({endurance:false})),u=s.units.find(x=>x.ownerId==='p1'),l=copy(s.taskForces.find(f=>f.id===u.taskForceId).location);
 const carrier={id:'carrier',ownerId:'p1',taskForceId:'carrier-fleet',kind:'ship',catalogId:'carrier-profile',purchase:{catalogId:'carrier-profile'},dataRevision:1,combatPoints:100,condition:{initial:true}};
 s.units.push(carrier);s.taskForces.push({id:carrier.taskForceId,ownerId:'p1',location:l,mission:'combat'});
 const cmd={type:'prepare-carrier',carrierId:carrier.id},before=canonical(s);
 const bad={...rules,prepareCarrier(draft){campaignRoll(draft,10);throw new RangeError('failed')}};
 assert.throws(()=>prepareCarrierComplement(s,cmd,'p2',bad),RangeError);assert.throws(()=>prepareCarrierComplement(s,cmd,'p1',bad),RangeError);assert.equal(canonical(s),before);
 const good={...rules,prepareCarrier(draft,du){campaignRoll(draft,10);return {version:1,initial:false,catalogId:du.catalogId,dataRevision:du.dataRevision,sourceTurn:1,condition:{damage:{tracks:{}},effects:{}},inventory:{},advanced:{},jump:null,fighterFlights:[],shuttles:[]};}};
 prepareCarrierComplement(s,cmd,'p1',good);assert.equal(carrier.condition.version,1);assert.equal(s.rolls.length,1);assert.equal(s.battleLinks.length,0);
 assert.throws(()=>prepareCarrierComplement(s,cmd,'p1',good),RangeError);assert.equal(s.rolls.length,1);validateCampaign(s);
});

test('scenario-defined overhaul and replenishment conserve fighter inventory, cost, and stationary pulse timing',()=>{
 const s=deploy(setup({endurance:false}));s.definition.logistics.fighterMaintenance={boxesPerPulse:2,epPerBox:3};
 const u=s.units.find(x=>x.ownerId==='p1');u.condition={version:1,initial:false,flight:{flightType:sentri,fighters:[{slot:1,damage:2,repairedBoxes:1},{slot:3,damage:1}]}};
 const cmd={type:'repair-fighters',queueId:'overhaul',unitId:u.id,facilityId:'west-yard',cp:2};
 const balance=copy(s.resources.find(x=>x.id==='p1'));assert.throws(()=>reduceLogistics(s,cmd,'p2',rules),RangeError);
 reduceLogistics(s,cmd,'p1',rules);assert.equal(s.queues[0].duration,2);assert.equal(s.queues[0].cost,12);assert.equal(s.resources.find(x=>x.id==='p1').ep,balance.ep-10);assert.equal(s.resources.find(x=>x.id==='p1').cp,balance.cp-2);
 assert.throws(()=>reduceLogistics(s,cmd,'p1',rules),RangeError);pulse(s);assert.equal(u.condition.flight.fighters[0].damage,2);pulse(s);assert.equal(s.queues[0].status,'completed');assert.equal(u.condition.flight.fighters[0].damage,0);assert.equal(u.condition.flight.fighters[0].repairedBoxes,undefined);assert.equal(u.condition.flight.fighters.length,2);
 const l=copy(s.taskForces.find(f=>f.id===u.taskForceId).location),v=newCampaignFighter(s,'p1',{catalogId:sentri,kind:'fighter'},'donor','donor-fleet');v.condition={version:1,initial:false,flight:{flightType:sentri,fighters:[{slot:1,damage:1},{slot:2,damage:0},{slot:3,damage:0},{slot:4,damage:0},{slot:5,damage:0}]}};
 s.units.push(v);s.taskForces.push({id:v.taskForceId,ownerId:'p1',fighterOnly:true,location:l,mission:'combat'});const before=copy(s.resources);
 reduceLogistics(s,{type:'combine-fighters',unitId:u.id,donorId:v.id,facilityId:'west-yard'},'p1',rules);assert.equal(u.condition.flight.fighters.length,6);assert.equal(v.condition.flight.fighters.length,1);assert.equal(u.condition.flight.fighters.reduce((n,x)=>n+x.damage,0),1);assert.deepEqual(s.resources,before);validateCampaign(s);
 assert.throws(()=>reduceLogistics(s,{type:'combine-fighters',unitId:u.id,donorId:v.id,facilityId:'west-yard'},'p1',rules),RangeError);
});

test('satellite control refresh uses saved C&C, does not restore lost control, and distinguishes planetary sites',()=>{
 const hulls={sat:{class:'osat',unmanned:true,scs:{systems:[]}},ship:{class:'capital',scs:{systems:[{id:'command',kind:'command'}]}}},lookup=id=>hulls[id],effective=t=>({shipDestroyed:false,destroyedSystems:t.destroyedSystems??[]});
 const u=(id,lib,extra={})=>({id,owner_id:'p1',private_state:{trial:{libraryId:lib,...extra}}});
 const a=u('a','sat'),b=u('b','sat',{satelliteControl:'planetary'}),c=u('c','ship',{destroyedSystems:['command']}),s={ships:[a,b,c],turn:1,phase:'power',scenario:{},journal:[]};
 refreshSatelliteControl(s,lookup,effective);assert.equal(a.private_state.trial.osatControlLost,true);assert.equal(!!b.private_state.trial.osatControlLost,false);assert.equal(s.journal.length,1);
 c.private_state.trial.destroyedSystems=[];refreshSatelliteControl(s,lookup,effective);assert.equal(a.private_state.trial.osatControlLost,true);assert.equal(s.journal.length,1);
 s.scenario.planetaryControlLostOwners=['p1'];refreshSatelliteControl(s,lookup,effective);assert.equal(b.private_state.trial.osatControlLost,true);assert.equal(s.journal.length,2);
});

test('integrated Shadow fighters retain original structure links, losses, finite allowance and stored diffuser energy',()=>{
 const l=initialBombLedger({carrierId:'old',structureId:'structure',structureBoxes:8,printedCapacity:4,purchased:4});const launched=launchBomb(l,{turn:2,count:3,range:3,inArc:true});
 const u={id:'carrier',ownerId:'p1',catalogId:'shadow',dataRevision:1},old={id:'old',owner_id:'p1',private_state:{trial:{libraryId:'shadow',shipDataRevision:1,condition:{damage:{tracks:{structure:{marked:0}},shadowBombs:launched.ledger},effects:{}}}}};
 const f={id:'flight',carrierId:'old',owner_id:'p1',flightType:'shadow-medium-fighter-v2-2e-sf',status:'deployed',fighters:launched.links.map((x,i)=>({slot:i+1,shadowBombLink:x.id,damage:i,shadowDiffuser:{tendrils:[1,2],dischargedTurn:2},destroyed:i===1}))};
 const b={status:'finished',turn:5,ships:[old],fighterFlights:[f],shuttles:[]};const result=settleShadowCampaignBombs(b,3,'p1');assert.equal(result.filter(x=>x.disposition==='shadow-linked').length,2);assert.equal(old.private_state.trial.condition.damage.tracks.structure.marked,1);assert.equal(b.fighterFlights.length,0);
 const p=captureCampaignCondition(b,old);validateShadowCampaignCondition(p,u);assert.equal(p.shadowFlights[0].fighters.length,2);assert.equal(bombAvailability(p.condition.damage.shadowBombs,5).maximum,1);
 const next={id:'new',owner_id:'p1',q:0,r:0,facing:2,speed:0,private_state:{trial:{condition:{damage:{tracks:{structure:{marked:0}}},effects:{}}}}},nb={fighterFlights:[],shuttles:[]};restoreCampaignCondition(nb,next,p,u);
 assert.equal(nb.fighterFlights[0].carrierId,'new');assert.equal(nb.fighterFlights[0].fighters[1].damage,2);assert.deepEqual(nb.fighterFlights[0].fighters[1].shadowDiffuser.tendrils,[1,2]);assert.equal(nb.fighterFlights[0].launchedTurn,0);assert.equal(bombAvailability(next.private_state.trial.condition.damage.shadowBombs,1).maximum,1);
 u.condition=p;assert.equal(expireShadowCampaignLinks(u,4,2).lost,0);assert.equal(expireShadowCampaignLinks(u,5,2).lost,2);assert.equal(p.shadowFlights.length,0);assert.equal(p.condition.damage.tracks.structure.marked,3);assert.equal(bombAvailability(p.condition.damage.shadowBombs,5).maximum,1);assert.equal(expireShadowCampaignLinks(u,6,2).lost,0);
});
test('severed integrated fighter expires at scenario end without a second structure loss',()=>{
 const l=launchBomb(initialBombLedger({carrierId:'old',structureId:'structure',structureBoxes:5,printedCapacity:2,purchased:2}),{turn:1,count:1,range:1,inArc:true});
 const ship={id:'old',owner_id:'p1',private_state:{trial:{condition:{damage:{tracks:{structure:{marked:1}},shadowBombs:l.ledger}}}}};const b={ships:[ship],fighterFlights:[{id:'flight',owner_id:'p1',carrierId:'old',flightType:'shadow-medium-fighter-v2-2e-sf',status:'escaped',fighters:[{slot:1,damage:0,shadowBombLink:l.links[0].id}]}]};
 settleShadowCampaignBombs(b,1,'p1');assert.equal(ship.private_state.trial.condition.damage.tracks.structure.marked,1);assert.equal(ship.private_state.trial.condition.damage.shadowBombs.links[0].status,'lost');assert.equal(b.campaignShadowFlights.length,0);
});

test('field overflow is recovered once at its original hex without repairing or replacing ammunition',()=>{
 const s=deploy(setup({endurance:false})),l=copy(s.taskForces.find(f=>f.ownerId==='p1').location);
 const carrier={id:'field-carrier',ownerId:'p1',taskForceId:'field-fleet',kind:'ship',catalogId:'carrier-profile',purchase:{catalogId:'carrier-profile'},dataRevision:1,combatPoints:100,condition:{version:1,initial:false,catalogId:'carrier-profile',dataRevision:1,sourceTurn:4,condition:{damage:{tracks:{}},effects:{}},inventory:{},advanced:{},jump:null,fighterFlights:[],shuttles:[]}};
 s.units.push(carrier);s.taskForces.push({id:carrier.taskForceId,ownerId:'p1',location:l,mission:'combat'});
 const maps=s.units.filter(u=>u.kind==='fighter').map((u,i)=>({campaignUnitId:u.id,battleUnitId:'old-'+i,ownerId:u.ownerId,taskForceId:u.taskForceId,kind:'fighter'}));
 const entry={ownerId:'p1',craftId:'old-0',slot:1,kind:'fighter',disposition:'recovered-awaiting-transport',flightType:sentri,fighter:{slot:1,damage:2,droppedOut:true,ammunition:0},sourceTurn:8,flight:{id:'old-0',owner_id:'p1',flightType:sentri,kind:'fighter-flight',fighters:[]},location:l};
 s.battleLinks.push({id:'field-battle',encounterId:'field-battle',gameId:'field-game',pulse:s.pulse,status:'resolved',winner:'p1',battleRevision:1,taskForceIds:maps.map(m=>m.taskForceId),unitMap:maps,outcomes:maps.map(m=>({campaignUnitId:m.campaignUnitId,originalOwnerId:m.ownerId,ownerId:m.ownerId,taskForceId:m.taskForceId,disposition:'survived'})),craft:[entry]});
 const cmd={type:'recover-field-fighter',carrierId:carrier.id,encounterId:'field-battle',craftId:entry.craftId,slot:1},before=canonical(s);
 assert.throws(()=>recoverCampaignFieldFighter(s,cmd,'p2',rules,()=>({})),RangeError);
 assert.throws(()=>recoverCampaignFieldFighter(s,cmd,'p1',rules,()=>null),RangeError);assert.equal(canonical(s),before);
 assert.equal(campaignView(s,'p2').battleLinks[0].craft.length,0);
 recoverCampaignFieldFighter(s,cmd,'p1',rules,()=>({}));const x=carrier.condition.fighterFlights[0].fighters[0];
 assert.equal(x.damage,2);assert.equal(x.ammunition,0);assert.equal(x.repairing,true);assert.equal(x.repairLandedTurn,4);assert.equal(entry.transportReceipt.carrierId,carrier.id);
 assert.throws(()=>recoverCampaignFieldFighter(s,cmd,'p1',rules,()=>({})),RangeError);validateCampaign(s);
});

test('boarded prisoners survive on the actual host, occupy capacity and retain original allegiance on restoration',()=>{
 const host={id:'host',owner_id:'p2',q:1,r:2,facing:3,speed:0,private_state:{trial:{libraryId:'test',shipDataRevision:1,condition:{damage:{tracks:{}},effects:{}}}}};
 const prisoner={id:'prisoner',owner_id:'p1',carrierId:'enemy',capturedBy:'host',status:'captured',flightType:sentri,capturedTurn:2,hangarBayId:'bay',resistingPilot:{hangarId:'bay',structureId:'structure',slotId:'old',protectedTurn:3},fighters:[{slot:1,damage:2,ammunition:{test:0}}]};
 const b={status:'finished',turn:4,ships:[host],fighterFlights:[prisoner],shuttles:[]};
 const result=settleCampaignCraft(b,[host],'p2',()=>null);assert.equal(result[0].disposition,'captured');assert.equal(b.fighterFlights.length,0);assert.equal(b.campaignCaptives.length,1);
 const u={catalogId:'test',dataRevision:1},p=captureCampaignCondition(b,host);assert.equal(p.captives[0].craft.owner_id,'p1');
 const next={...copy(host),id:'next'},nb={fighterFlights:[],shuttles:[]};restoreCampaignCondition(nb,next,p,u);
 const captive=nb.fighterFlights[0];assert.equal(captive.capturedBy,'next');assert.equal(captive.carrierId,'next');assert.equal(captive.owner_id,'p1');assert.equal(captive.fighters[0].damage,2);assert.deepEqual(captive.fighters[0].ammunition,{test:0});assert.equal(captive.resistingPilot.protectedTurn,undefined);assert.equal(next.private_state.trial.fighterComplement.length,0);
 next.owner_id='p1';nb.turn=3;settleCampaignCraft(nb,[next],'p1',()=>({bayId:'bay'}));assert.equal(nb.campaignCaptives.length,0);assert.equal(nb.fighterFlights[0].status,'aboard');assert.equal(nb.fighterFlights[0].fighters[0].damage,2);assert.equal(nb.fighterFlights[0].capturedBy,undefined);
});

test('facility replacement of a destroyed magazine retains zero stock',()=>{
 const h={scs:{systems:[{id:'rack',kind:'weapon',boxes:4,section:'primary'},{id:'intact',kind:'weapon',boxes:4,section:'primary'}]}},p={inventory:{ballisticLaunchers:{rack:{magazineDestroyed:true,stored:0,missileCounts:{},online:false,chargedTurns:0},intact:{stored:2,missileCounts:{standard:2}}}}};
 reconcileRebuiltCampaignMagazines(p,h,{mode:'self',targets:[{id:'rack',marked:4}]});assert.equal(p.inventory.ballisticLaunchers.rack.magazineDestroyed,true);
 reconcileRebuiltCampaignMagazines(p,h,{mode:'facility',targets:[{id:'rack',marked:4}]});assert.equal(p.inventory.ballisticLaunchers.rack.magazineDestroyed,false);assert.equal(p.inventory.ballisticLaunchers.rack.stored,0);assert.deepEqual(p.inventory.ballisticLaunchers.rack.missileCounts,{});assert.equal(p.inventory.ballisticLaunchers.intact.stored,2);
});

test('independent fighters use printed surprise restrictions and cold weapon arming without carrier pilots',()=>{
 const s=deploy(setup({endurance:false})),u=s.units.find(x=>x.ownerId==='p1'),d=fighterFlightData(sentri),f=independentBattleFlight(u,'flight',{q:0,r:0,facing:2,speed:0},'surprised'),ambusher=independentBattleFlight(u,'ambusher',{q:0,r:0,facing:2,speed:0},'ready',true);
 const b={ships:[],fighterFlights:[f],turn:1};assert.equal(surpriseInitiativeGroup(f,1),0);assert.equal(surpriseInitiativeGroup({...f,private_state:{trial:{initiative:{}}}},1),0);assert.equal(surpriseAdvantage(ambusher,f,1),true);
 assert.equal(fighterOperationalStats(f).freeThrust,Math.ceil(d.freeThrust/2));assert.equal(fighterOperationalStats(f).offensiveBonus,Math.ceil(d.offensiveBonus/2));assert.ok(fighterWeaponReadiness(d,f,1).every(w=>!w.ready));assert.ok(fighterWeaponReadiness(d,f,2).every(w=>!w.ready));
 b.turn=3;advanceCampaignReadiness(b,()=>1);assert.equal(fighterOperationalStats(f).initiativeBonus,d.initiativeBonus-4);assert.equal(fighterOperationalStats(f).freeThrust,Math.min(d.freeThrust,Math.ceil(d.freeThrust/2)+2));assert.equal(fighterOperationalStats(f).offensiveBonus,d.offensiveBonus);assert.equal(surpriseInitiativeGroup(f,3),1);assert.equal(independentFighterReadyOn(f,3),5);assert.equal(surpriseAdvantage(ambusher,f,3),false);
 const cold=independentBattleFlight(u,'cold',{q:0,r:0,facing:2,speed:0},'unarmed');assert.equal(independentFighterReadyOn(cold,3),3);assert.equal(independentFighterReadyOn(ambusher,3),1);
});

test('liberated captive is transferred only once to a friendly compatible carrier',()=>{
 const s=deploy(setup({endurance:false})),l=copy(s.taskForces.find(f=>f.ownerId==='p1').location);
 const make=id=>({id,ownerId:'p1',taskForceId:id+'-fleet',kind:'ship',catalogId:'carrier-profile',purchase:{catalogId:'carrier-profile'},dataRevision:1,combatPoints:100,condition:{version:1,initial:false,catalogId:'carrier-profile',dataRevision:1,sourceTurn:4,condition:{damage:{tracks:{}},effects:{}},inventory:{},advanced:{},jump:null,fighterFlights:[],shuttles:[]}});
 const donor=make('donor'),carrier=make('recipient');donor.condition.captives=[{kind:'fighter',craft:{id:'liberated',owner_id:'p1',carrierId:donor.id,capturedBy:donor.id,status:'captured',flightType:sentri,fighters:[{slot:1,damage:2,ammunition:0}]}}];
 for(const u of [donor,carrier]){s.units.push(u);s.taskForces.push({id:u.taskForceId,ownerId:'p1',location:l,mission:'combat'});}
 const c={type:'recover-captive-fighter',carrierId:carrier.id,donorId:donor.id,craftId:'liberated'},before=canonical(s);
 assert.throws(()=>recoverCampaignCaptiveFighter(s,c,'p2',rules,()=>({})),RangeError);
 assert.throws(()=>recoverCampaignCaptiveFighter(s,c,'p1',rules,()=>null),RangeError);assert.equal(canonical(s),before);
 recoverCampaignCaptiveFighter(s,c,'p1',rules,()=>({bayId:'bay'}));assert.equal(donor.condition.captives,undefined);assert.equal(carrier.condition.fighterFlights[0].fighters[0].damage,2);assert.equal(carrier.condition.fighterFlights[0].fighters[0].ammunition,0);assert.throws(()=>recoverCampaignCaptiveFighter(s,c,'p1',rules,()=>({})),RangeError);validateCampaign(s);
});

test('carried conventional specialist ordnance persists through paid airframe overhaul without independent flights enabled',()=>{
 const s=deploy(setup({endurance:false})),d=fighterFlightData(sentri),l=copy(s.taskForces.find(f=>f.ownerId==='p1').location);s.definition.independentFighters=false;s.definition.logistics.fighterMaintenance={boxesPerPulse:2,epPerBox:3};s.definition.facilities=[{id:'base',slot:'alpha',...l,repairCapacity:1}];
 const u={id:'carrier',ownerId:'p1',kind:'ship',taskForceId:'carrier-fleet',condition:{version:1,fighterFlights:[{id:'f',owner_id:'p1',status:'aboard',flightType:sentri,fighters:[{slot:1,damage:2,ammunition:{test:0},pilot:'wounded'}]}]}};s.units.push(u);s.taskForces.push({id:u.taskForceId,ownerId:'p1',location:l});
 assert.equal(campaignFighterMaintenanceSupported({...d,ammunitionWeapon:{id:'specialist'}}),true);assert.equal(campaignFighterMaintenanceSupported({...d,faction:'Shadow'}),false);
 const q=planFighterMaintenance(s,{type:'repair-fighters',queueId:'q',unitId:u.id,flightId:'f',facilityId:'base'},'p1');assert.equal(q.duration,1);assert.equal(q.cost,6);completeFighterMaintenance(u,q);const x=u.condition.fighterFlights[0].fighters[0];assert.equal(x.damage,0);assert.deepEqual(x.ammunition,{test:0});assert.equal(x.pilot,'wounded');
});
