import test from 'node:test';
import assert from 'node:assert/strict';
import {HULL_PROFILES,hullProfile} from '../shared/hull-registry.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {newCondition,effectiveCondition,criticalChecksForShip,resolveShipCritical,finishShipTurn} from '../shared/ship-condition.mjs';
import {isLightCombatVessel,validateLcvEW,validateLcvDriveAllocation,lcvCalledShotAllowed} from '../shared/lcv-rules.mjs';
import {reactorOverloadAllowed} from '../shared/reactor-survival.mjs';
import {vorchanHitToken} from '../shared/vorchan-damage.mjs';
import {applyVorchanStage} from '../shared/vorchan-stage-server.mjs';
import {advancedTurnPlan,applyAgileOrientation,skinDanceEligibility,resolveSkinDance} from '../shared/advanced-movement.mjs';
import {newStagedMovement} from '../shared/staged-movement.mjs';
import {resolveAtmospherePass} from '../shared/terrain-hazards.mjs';
import {fleetDeploymentLimits} from '../shared/fleet-setup.mjs';
import {validateElint,elintAttackEffects,disruptionQueue,selectDisruption,ewPositionSnapshot} from '../shared/elint.mjs';
import {vulnerabilityCriticalModifier} from '../shared/critical-modifiers.mjs';
import {commandSystems} from '../shared/command-systems.mjs';
const vor='centauri-vorchan-v3-2e-sf',k='centauri-kendari-v3-2e-wcr',up='centauri-kendari-upgraded-v2-2e-sf2';
const lupa=['escort','matter','particle','plasma'].map(v=>'centauri-lupa-'+v+'-v2-2e-v4');
const profile=id=>{const h=hullProfile(id);assert.ok(h&&getBuiltinShip(id)?.selectable&&getBuiltinShip(id)?.automaticCombatReady,id);return h;};
const trial=id=>({libraryId:id,condition:newCondition(id)});
const move=()=>newStagedMovement({q:5,r:10,facing:0,speed:1});
const entries=ids=>ids.map(catalogId=>({ownerId:'p1',catalogId}));
const limit=ids=>fleetDeploymentLimits(entries(ids),[{user_id:'p1'}]);
for(const id of lupa)test('Centauri Lupa actual combined drive, control, EW, agile manoeuvres and reactor: '+id,()=>{
 const h=profile(id);assert.ok(isLightCombatVessel(h));assert.equal(h.agile,true);assert.equal(h.atmosphericCapable,true);
 assert.equal(h.initiativeBonus,14);assert.deepEqual(Object.keys(h.hitCharts),['primary']);
 assert.equal(h.scs.systems.find(s=>s.kind==='drive').iconValue,6);
 const t=trial(id),e=effectiveCondition(t,1);assert.equal(e.sensorStrength,5);assert.equal(e.freeThrust,6);assert.equal(e.hangarCapacity,0);
 for(let n=1;n<=20;n++){
  const hits=['forward','aft','port','starboard'].map(incoming=>vorchanHitToken({incoming,locationRoll:n,libraryId:id}));
  for(const a of hits.slice(1)){assert.equal(a.token,hits[0].token);assert.deepEqual(a.candidates,hits[0].candidates);}
 }
 assert.equal(validateLcvEW({available:5,offensive:{enemy:3},defensive:2}),true);
 assert.throws(()=>validateLcvEW({available:5,offensive:{enemy:2},defensive:3}));
 assert.equal(validateLcvDriveAllocation(h,{drive:3},3),true);
 assert.throws(()=>validateLcvDriveAllocation(h,{invented:3},3));
 const input={ship:{q:5,r:10,facing:0,speed:1},privateState:{trial:t},turn:1};
 const pivot=applyVorchanStage({...input,action:{type:'agile-pivot',direction:1,steps:3,thrusterPair:'forward-port',thrusters:{drive:3}}});
 assert.equal(pivot.nextShip.facing,3);assert.equal(pivot.movement.motionFacing,0);assert.equal(pivot.engineThrustSpent,3);
 assert.deepEqual(pivot.nextPrivateState.trial.movement.pendingOverthrustChecks,[]);
 assert.throws(()=>applyVorchanStage({...input,action:{type:'agile-pivot',direction:1,steps:3,thrusterPair:'forward-port',thrusters:{fake:3}}}));
 const snap=advancedTurnPlan(move(),{direction:1,steps:3},h);assert.equal(snap.cost,3);
 assert.equal(applyAgileOrientation(move(),{type:'agile-roll'},h,1,6).rolled,true);
 assert.equal(resolveAtmospherePass({thickness:2,speed:7,profile:h,atmosphericCapable:h.atmosphericCapable}).damage,0);
 assert.equal(lcvCalledShotAllowed({kind:'weapon'}),true);assert.equal(lcvCalledShotAllowed({kind:'drive'}),false);
 t.condition.damage.tracks.control.marked=1;t.condition.damage.criticalCandidates=['control'];
 const [check]=criticalChecksForShip(t,1);assert.equal(check.kind,'damage');
 assert.equal(resolveShipCritical(t,1,check,14).trial.condition.effects.sensorLoss,1);
 t.condition.damage.tracks.control.marked=h.scs.systems.find(s=>s.kind==='control').boxes;
 assert.equal(effectiveCondition(t,1).sensorStrength,0);assert.equal(effectiveCondition(t,1).commandDisabled,false);
 assert.equal(criticalChecksForShip(t,1)[0].kind,'control-destroyed');
 const finished=finishShipTurn(t,1,()=>1);assert.equal(finished.results.length,1);assert.equal(criticalChecksForShip(finished.trial,2).length,0);
 const d=trial(id);d.condition.damage.tracks.drive.marked=h.scs.systems.find(s=>s.kind==='drive').boxes;assert.equal(effectiveCondition(d,1).freeThrust,0);
 const r=trial(id);r.condition.damage.tracks.reactor.marked=h.scs.systems.find(s=>s.kind==='reactor').boxes;
 assert.equal(effectiveCondition(r,1).shipDestroyed,false);assert.equal(effectiveCondition(r,1).powerOff,true);assert.equal(reactorOverloadAllowed(h),false);
});
test('Lupa canonical class qualifies for source skin dance eligibility and die calculation',()=>{
 const h=profile(lupa[0]),garut=profile('centauri-garut-v3-2e-s8');
 const dancer={...h,speed:5,facing:0,motionFacing:0,q:5,r:10,remaining:0};
 const target={...garut,speed:2,facing:0,motionFacing:0,q:5,r:10,movementComplete:true};
 assert.equal(skinDanceEligibility({dancer,target}).eligible,true);
 assert.equal(resolveSkinDance({dancer,target,roll:15,turn:1}).outcome,'success');
 assert.equal(resolveSkinDance({dancer,target,roll:16,turn:1}).outcome,'abort');
 assert.equal(skinDanceEligibility({dancer,target:{...target,speed:6}}).eligible,false);
});
test('source-listed Centauri agile and atmosphere-capable hulls retain traits',()=>{
 for(const id of ['javelin-v1-2e-rp2','privateer-mogortha-v1-2e-rp2','haven-v2-2e-sf','maximus-v2-2e-sf','mograth-v2-2e-sf','mogratti-v2-2e-sf','jenas-v3-2e-wcr'].map(x=>'centauri-'+x)){
  assert.equal(profile(id).agile,true,id);
 }
 for(const id of ['centauri-javelin-v1-2e-rp2','centauri-jenas-v3-2e-wcr','centauri-tatros-v3-2e-wcr',...lupa]){
  const h=profile(id);assert.equal(h.atmosphericCapable,true,id);
  assert.deepEqual(resolveAtmospherePass({thickness:2,speed:7,profile:h,atmosphericCapable:h.atmosphericCapable}),{effectiveThickness:2,speedAfter:5,damage:0,armourApplies:false});
 }
 assert.equal(resolveAtmospherePass({thickness:2,speed:7,profile:profile(vor),atmosphericCapable:false}).damage,14);
});
for(const [id,suffix,end,traits] of [['centauri-plasma-kutai-v1-2e-s5','-2206',2205,['vulnerable-to-criticals']],['centauri-accelerator-primus-v1-2e-s5','-2206',2205,['vulnerable-to-criticals']],[up,'-2196',2195,['vulnerable-to-criticals','ablated-armour','sluggish']]])test('source historical unreliable trait boundary: '+id,()=>{
 const early=profile(id),late=profile(id+suffix);
 assert.deepEqual(early.traits??[],[]);assert.deepEqual(late.traits,traits);
 assert.equal(early.servicePeriod.end,end);assert.equal(late.servicePeriod.start,end+1);
 for(const [h,bonus] of [[early,0],[late,1]]){
  assert.equal(vulnerabilityCriticalModifier(h),bonus);
  const t=trial(h.id),sensor=h.scs.systems.find(s=>s.kind==='sensor');
  t.condition.damage.tracks[sensor.id].marked=1;t.condition.damage.criticalCandidates=[sensor.id];
  const result=resolveShipCritical(t,1,criticalChecksForShip(t,1)[0],12);
  assert.equal(result.result.modifierBreakdown.vulnerability??0,bonus);
  assert.equal(result.result.total,13+bonus);
 }
});
test('nested Kendari deployment restrictions count refits and are independent of selection order',()=>{
 for(const id of [k,k+'-1966'])assert.equal(profile(id).limitedDeploymentPercent,33);
 for(const id of [up,up+'-2196'])assert.equal(profile(id).limitedDeploymentPercent,10);
 const ordinary=n=>Array(n).fill(vor);
 const allowed=[k,k+'-1966',up,...ordinary(7)];
 const restricted=[up,up+'-2196',k,...ordinary(7)];
 const family=[k,k,k+'-1966',k+'-1966',up,...ordinary(5)];
 for(const reverse of [false,true]){
  const order=xs=>reverse?[...xs].reverse():xs;
  assert.equal(limit(order(allowed)),true);
  assert.throws(()=>limit(order(restricted)),/Limited Deployment \(10%\)/);
  assert.throws(()=>limit(order(family)),/Limited Deployment \(33%\)/);
 }
});
test('all printed Centauri deployment percentages are enforced, including public catalogue',()=>{
 for(const [id,p] of [['centauri-covran-v2-2e-sf',33],['centauri-octurion-v2-2e-sf',33],['centauri-privateer-pillum-v1-2e-v6',33],['centauri-garut-v3-2e-s8',10],['centauri-garut-v3-2e-s8-2006',10]]){
  assert.equal(profile(id).limitedDeploymentPercent,p,id);assert.equal(getBuiltinShip(id).limitedDeploymentPercent,p,id);
  assert.equal(limit([id,...Array(9).fill(vor)]),true);
  assert.throws(()=>limit(Array(10).fill(id)),/Limited Deployment/);
 }
});
const scoutIds=['centauri-vorchar-v2-2e-sf','centauri-covran-v2-2e-sf',k,k+'-1966',up,up+'-2196','centauri-garut-v3-2e-s8','centauri-garut-v3-2e-s8-2006'];
const unit=(id,owner,lib,q,ew={})=>({id,owner_id:owner,q,r:10,public_state:{libraryId:lib},ewAllocation:{defensive:0,offensive:{},...ew}});
for(const id of scoutIds)test('registered Centauri scout uses offensive, defensive and disruption ELINT: '+id,()=>{
 assert.equal(profile(id).elint,true);
 const a=unit('ally','p1',vor,5,{offensive:{enemy:2}}),b=unit('enemy','p2',vor,8),s=unit('scout','p1',id,6,{offensive:{ally:1,enemy:4}});
 const units=[a,b,s],effect=(shooter,target,extra={})=>elintAttackEffects({shooter,target,units,baseDefence:12,...extra});
 assert.equal(effect(a,b).offensive,2);a.ewAllocation.offensive.enemy=1;assert.equal(effect(a,b).offensive,0);
 a.ewAllocation.offensive.enemy=2;
 const initial=ewPositionSnapshot(units);s.q=60;assert.equal(effect(a,b,{initial}).offensive,0);s.q=6;
 s.ewAllocation={offensive:{},defensive:0,elint:validateElint({ship:s,units,offensive:{},elint:{defensive:{ally:2},disruption:{enemy:3}}})};
 assert.equal(effect(b,a).defensive,1);
 b.ewAllocation.offensive.ally=2;const queue=disruptionQueue(units,()=>1).queue;assert.equal(queue.length,1);
 assert.equal(queue[0].capacity,1);const removed=selectDisruption(queue[0],{ally:1});
 assert.equal(effect(b,a,{disruptions:[{...queue[0],removed}]}).ownOffensive,1);
});
test('Centauri command ships have physically separate C&C systems; one destroyed does not disable the backup',()=>{
 for(const id of ['centauri-emperors-transport-v2-2e-sf','centauri-primus-maximus-v2-2e-v4']){
  const h=profile(id),commands=commandSystems(h),t=trial(id);assert.equal(commands.length,2);
  t.condition.damage.tracks[commands[0].id].marked=commands[0].boxes;assert.equal(effectiveCondition(t,1).commandDisabled,false);
  t.condition.damage.tracks[commands[1].id].marked=commands[1].boxes;assert.equal(effectiveCondition(t,1).commandDisabled,true);
 }
});
test('Centauri special-mechanics inventory: registered traits, special equipment and scenario limitations',()=>{
 const hulls=HULL_PROFILES.filter(h=>h.faction==='Centauri Republic');
 const inventory=hulls.filter(h=>h.agile||h.atmosphericCapable||h.elint||h.traits?.length||h.fleetInitiativeBonus||h.limitedDeploymentPercent||h.sourceMechanics?.length||h.yachtComplement||h.hangar?.bays||h.scs.systems.some(s=>s.kind==='cargo')).map(h=>({id:h.id,agile:!!h.agile,atmospheric:!!h.atmosphericCapable,elint:!!h.elint,traits:h.traits??[],fleetCommand:h.fleetInitiativeBonus??0,limitedDeployment:h.limitedDeploymentPercent??null,mechanics:(h.sourceMechanics??[]).map(m=>m.id),specialNotes:h.specialNotes??[]}));
 console.log('CENTAURI SPECIAL MECHANICS INVENTORY '+JSON.stringify(inventory));
 const sat=profile('centauri-phalanx-v2-2e-sf');
 assert.ok(sat.specialNotes.some(n=>n.includes('Scenario-programmed autonomous fire and cargo deployment are not enabled')));
});
