import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {setClientBattleHulls,hullProfile} from '../shared/hull-registry.mjs';
import {VORCHAN_LIBRARY_RECORD as LIB} from '../shared/vorchan-trial-library.mjs';
import {shipWeapon,weaponRecord} from '../shared/weapon-catalog.mjs';
import {newCondition,projectTrial} from '../shared/ship-condition.mjs';
import {initialWeaponHistory,resolveVorchanShipFire,attackId} from '../shared/weapon-resolution.mjs';
import {weaponReadiness} from '../shared/weapon-readiness.mjs';
import {validateFireDeclaration,validateDefensiveAssignment} from '../shared/fire-orders.mjs';
import {interceptModifiers} from '../shared/weapon-interception.mjs';
import {initialiseAdvancedState} from '../shared/advanced-ship-state.mjs';
import {createVorlonPower} from '../shared/vorlon-power.mjs';
import {outpostScenarioId} from '../shared/shadow-outpost.mjs';
import {reviewedPlanetKillerProfile} from '../shared/planet-killer-source-layout.mjs';
import {reviewedShadowOutpostProfile} from '../shared/shadow-outpost-source.mjs';
import {reconcileSpecialistDamage} from '../shared/specialist-combat-state.mjs';
import {hasFirstOneCapability} from '../shared/first-one-technology.mjs';
import {allocateAdaptiveArmour,recordAdaptiveExposure,adaptiveOptions} from '../shared/adaptive-armour.mjs';
import {shieldDecisions,validateShieldDecisions} from '../shared/shield-decisions.mjs';
import {beginGuidedCombat,advanceGuidedCombat,guidedCombatView} from '../shared/guided-combat.mjs';
import {resolveMassDriverHit,massDriverFireAdmission} from '../shared/mass-driver-combat.mjs';
import {resolveShipTier} from '../shared/battle-combat-phase.mjs';
import {adjudicateVorchanShipTier} from '../shared/vorchan-tier-adjudicator.mjs';
import {systemDamageCapacity} from '../shared/starbase-rules.mjs';
import {rollVorchanDamage} from '../shared/vorchan-damage.mjs';
import {massDriverResearchMount,massDriverResearchTarget,massDriverTotalDerelict} from '../shared/specialist-warfare.mjs';
import {facingDirections,baseCalledShotOptions} from '../shared/weapon-targeting.mjs';
import {newSentriFlight} from '../shared/centauri-combat-data.mjs';
import {fighterDefensiveReserve,resolveFighterDefensiveFire} from '../shared/fighter-defensive-fire.mjs';
import {terrainBlockingHexes} from '../shared/terrain-physical.mjs';
import {independentGunCount} from '../shared/independent-guns.mjs';
// Only a synthetic research mount: deliberately not the Tavor geometry.
const orig=hullProfile(LIB.id),research={...orig,id:'custom-test:mass-driver-launcher',weapons:[shipWeapon('mass-driver',1),...orig.weapons.filter(w=>w.id!=='plasma-accelerator')],weaponMounts:orig.weaponMounts.map(m=>m.id==='plasma_forward'?{...m,weaponId:'mass-driver',arc:{...m.arc,source:'Synthetic research fixture, not Tavor arc'}}:m)};
const raw=JSON.parse(readFileSync('ship-imports-pending/narn-jadul-v2-2e-sf/ship.json','utf8')),base={...raw,id:'custom-test:mass-driver-base',weapons:raw.weapons.map(w=>shipWeapon(w.id,w.mounts))};
const enormous={...orig,id:'custom-test:mass-driver-enormous',class:'enormous'};
// Synthetic conventional enormous target: two overlapping powered EM shields and
// reviewed adaptive armour schema; no claim about any historical ship SCS.
const shielded={...enormous,id:'custom-test:mass-driver-shielded',adaptiveArmour:{pool:3,maximumPerWeaponType:2,preAvailable:2},scs:{...enormous.scs,systems:[...enormous.scs.systems,...[3,2].map((shieldFactor,i)=>({id:'test_shield_'+(i+1),kind:'shield',section:'forward',boxes:4,armour:2,verified:true,shieldFactor,arc:{verified:true,coverageDegrees:360,source:'Synthetic full coverage'}}))]}};
const advanced={...enormous,id:'custom-test:mass-driver-advanced-armour',specialRules:{...enormous.specialRules,advancedArmour:true}};
const hardened={...enormous,id:'custom-test:mass-driver-hardened-armour',hardenedAdvancedArmour:true};
setClientBattleHulls([research,base,enormous,shielded,advanced,hardened]);
const turn=4;
function unit(h,id,owner_id,q,r,facing){
 const history=initialWeaponHistory(1,h.id),trial=projectTrial({id,ownerId:owner_id,libraryId:h.id,condition:newCondition(h.id),weaponReadiness:history,powerAllocation:{turn,deactivated:[],reactorShutdown:false},ewAllocation:{turn,offensive:{},defensive:0,available:h.sensorStrength??8},movement:{turn,state:{rolled:false}}},turn);
 return {id,owner_id,label:id,q,r,facing,speed:0,public_state:{libraryId:h.id},private_state:{trial},...(h===base?{baseRotation:'fixed',stable:true}:{})};
}
const make=()=>[unit(research,'a','p1',5,5,4),unit(base,'b','p2',2,5,1)];
const shot={shipId:'a',mountId:'plasma_forward',gun:1,role:'offensive',mode:'Standard',order:1,targetId:'b'};
const validate=(ships,order=shot)=>validateFireDeclaration({playerId:'p1',ships,turn,fire:{shots:[order]}});
const incoming=(ships)=>{const a=facingDirections(ships[0],ships[1]);return a.requiresChoice?{'a:b':a.choices[0]}:{};};
const scenario={terrainType:'clear-space',terrainHazards:[]};
test('Mass Driver card retains printed source and stays outside public registration',()=>{
 const w=weaponRecord('mass-driver');assert.equal(w.powerRequired,9);assert.deepEqual(w.fireControl,[2,null,null]);assert.deepEqual(w.firingOptions,[{turns:4,shots:1,damageDice:{count:8,sides:10,bonus:60,perHex:0}}]);assert.equal(w.rangeHexesPerStep,6);assert.equal(w.rangePenaltyPerHex,-1);assert.equal(w.intercept,null);assert.equal(w.verification.registeredForShipFire,false);assert.equal(w.verification.readyForCombat,false);assert.equal(massDriverResearchMount(research,research.weaponMounts[0]),true);assert.equal(massDriverResearchMount({...research,id:'centauri-tavor-v3-2e-wcr'},research.weaponMounts[0]),false);
 assert.equal(massDriverResearchMount(research,{...research.weaponMounts[0],arc:{verified:false}}),false);
 assert.equal(hullProfile('centauri-tavor-v3-2e-wcr'),null);
});
test('actual fire declaration rejects motion, ordinary stationary targets and called shots; respects printed four-turn arming',()=>{
 const ships=make();assert.equal(validate(ships).shots.length,1);
 assert.throws(()=>validate([{...ships[0],speed:1},ships[1]]),/speed zero/);
 assert.throws(()=>validate([ships[0],{...ships[1],speed:1}]),/immobile/);
 assert.throws(()=>validate([ships[0],unit(orig,'b','p2',2,5,1)]),/may still evade/);
 assert.throws(()=>validate(ships,{...shot,calledShot:{section:'forward',systemId:'forward_structure'}}),/direct Standard/);
 assert.throws(()=>validate(ships,{shipId:'a',mountId:'plasma_forward',gun:1,role:'defensive',mode:'Standard'}),/cannot intercept/);
 assert.deepEqual(baseCalledShotOptions({shooter:ships[0],target:ships[1],weapon:weaponRecord('mass-driver'),mode:'Standard'}),[]);
 const t=ships[0].private_state.trial;assert.equal(weaponReadiness({trial:t,mountId:shot.mountId,turn,mode:'Standard'}).ready,true);
 t.weaponReadiness[shot.mountId][1].lastFiredTurn=4;
 assert.equal(weaponReadiness({trial:t,mountId:shot.mountId,turn:7,mode:'Standard'}).ready,false);
 assert.equal(weaponReadiness({trial:t,mountId:shot.mountId,turn:8,mode:'Standard'}).ready,true);
});
test('real reserved-gun allocator and interception reducer preserve full Mass Driver interception ratings',()=>{
 const ships=make(),id=attackId(shot),directions=incoming(ships);
 const reserves=base.weaponMounts.flatMap(m=>{const w=base.weapons.find(w=>w.id===m.weaponId);return w?.intercept<0?Array.from({length:independentGunCount(w)},(_,i)=>({shipId:'b',mountId:m.id,gun:i+1,role:'defensive',mode:'Standard'})):[];});
 const declarations=[{playerId:'p1',fire:validate(ships)},{playerId:'p2',fire:{shots:reserves}}];
 const allowed=reserves.flatMap(r=>{const a={shipId:r.shipId,mountId:r.mountId,gun:r.gun,attackId:id};try{return validateDefensiveAssignment({playerId:'p2',ships,declarations,assignments:[a],directions}).assignments;}catch{return [];}});
 assert.ok(allowed.length>=2,'base has two bearing defensive guns');
 const assignments=allowed.slice(0,2),defences=[{playerId:'p2',defence:{assignments},directions}];
 const result=interceptModifiers({declarations,defences,ships,scenario})[id];assert.equal(result.contributions.length,2);assert.ok(result.contributions.every(c=>c.stackingPenalty===0));assert.equal(result.total,result.contributions.reduce((n,c)=>n+c.base,0));
 const nebula=interceptModifiers({declarations,defences,ships,scenario:{...scenario,terrainType:'nebula'}})[id];assert.ok(nebula.contributions.every(c=>c.stackingPenalty===0));assert.deepEqual(nebula.contributions.map(c=>c.base),result.contributions.map(c=>Math.min(0,c.base+1)));assert.equal(nebula.total,nebula.contributions.reduce((n,c)=>n+c.base,0));
});
test('guided Mass Driver hit skips location dice, marks facing weighted structure and agrees with immutable damage replay',()=>{
 const ships=make(),state=ships[1].private_state.trial.condition.damage,cap=systemDamageCapacity(base,base.scs.systems.find(s=>s.id==='forward_structure'));state.tracks.forward_structure.marked=cap-4;
 const declarations=[{playerId:'p1',fire:validate(ships)},{playerId:'p2',fire:{shots:[]}}],directions=incoming(ships);
 const s={turn,phase:'fire_resolution',ships,declarations,defences:[{playerId:'p1',defence:{assignments:[]},directions:{}},{playerId:'p2',defence:{assignments:[]},directions}],ewSnapshot:structuredClone(ships),scenario,journal:[],approaches:{},baseSectionChoices:{}};
 assert.equal(beginGuidedCombat(s,ships),true);
 const step=(type,value,die=()=>{throw Error('Unexpected roll')})=>advanceGuidedCombat(s,s.resolution.actorId,{type,stage:s.resolution.stage,attackId:s.resolution.attack.id,...(value!==undefined?{value}:{})},die);
 step('combat-roll',undefined,n=>{assert.equal(n,20);return 1;});assert.equal(s.resolution.attack.hit,true);step('combat-ok');assert.equal(s.resolution.stage,'damage_roll');
 let rolls=0;step('combat-roll',undefined,n=>{assert.equal(n,10);rolls++;return 10;});assert.equal(rolls,8);
 if(s.resolution.stage==='hull_choice')step('combat-choice',s.resolution.candidates[0]);
 assert.equal(s.resolution.stage,'damage_result');assert.equal(s.resolution.damage.damage,140);assert.equal(s.resolution.damage.applied,4);assert.equal(s.resolution.damage.discarded,136);assert.equal(s.dice[0].locationRoll,undefined);assert.equal(s.dice[0].primaryRoll,undefined);assert.deepEqual(s.resolution.states.b.tracks.primary_structure,state.tracks.primary_structure);assert.equal(s.resolution.states.b.tracks.forward_structure.marked,cap);assert.equal(s.resolution.trace.length,1);
 const frozen=structuredClone(s.resolution.states.b);assert.equal(step('combat-ok'),true);
 const replay=adjudicateVorchanShipTier({ships:s.fireSnapshot,attacks:s.attacks,rollJournal:JSON.parse(JSON.stringify(s.dice)),defenderChoices:s.choices,turn,scenario,baseSectionLedger:s.baseSectionInitial});assert.equal(replay.complete,true);assert.deepEqual(replay.states.b,frozen);assert.equal(replay.outcomes[0].discarded,136);
});

test('research target gate rejects ordinary stationary ships, mobile bases and unreviewed specialist defences',()=>{
 const [a,b]=make();
 assert.equal(massDriverResearchTarget(a,b,base,true).allowed,true);
 assert.equal(massDriverResearchTarget(a,{...b,speed:1},base,true).allowed,false);
 assert.equal(massDriverResearchTarget(a,{...b,kind:'fighter-flight'},base,true).allowed,false);
 assert.equal(massDriverResearchTarget(a,b,{...base,powerModel:'capacitor'},true).allowed,false);
 assert.equal(massDriverResearchTarget(a,b,{...base,shadowEquipment:{}},true).allowed,false);
 assert.equal(massDriverResearchTarget(a,{...b,private_state:{trial:{advancedSystems:{adaptiveArmour:{}}}}},base,true).allowed,false);
 assert.equal(massDriverResearchTarget(a,{...b,totalDerelict:false},orig,false).allowed,false);
});

test('automatic ship-tier coordinator fires at a stationary enormous fixture without location dice and commits readiness',()=>{
 const [a]=make(),b=unit(enormous,'b','p2',2,5,1),ships=[a,b];
 const directions=incoming(ships),state=b.private_state.trial.condition.damage;
 const system=enormous.scs.systems.find(s=>s.id==='forward_structure'),cap=systemDamageCapacity(enormous,system);state.tracks[system.id].marked=cap-4;
 const declarations=[{playerId:'p1',fire:validate(ships)},{playerId:'p2',fire:{shots:[]}}];
 const s={turn,phase:'fire_resolution',combatFlow:'automatic',ships,declarations,defences:[{playerId:'p1',defence:{assignments:[]},directions:{}},{playerId:'p2',defence:{assignments:[]},directions}],ewSnapshot:structuredClone(ships),scenario,journal:[],approaches:{},baseSectionChoices:{},choices:{},locks:{p1:true,p2:true}};
 let ended=0;const rolls=[];
 resolveShipTier(s,n=>{rolls.push(n);return n===20?1:10;},{attackShips:x=>x.ships,members:()=>['p1','p2'],endTurn:()=>{ended++;}});
 assert.equal(ended,1);assert.equal(s.pending.length,0);assert.deepEqual(rolls,[20,...Array(8).fill(10)]);
 assert.equal(s.dice[0].locationRoll,undefined);assert.equal(s.dice[0].primaryRoll,undefined);
 assert.equal(b.private_state.trial.condition.damage.tracks[system.id].marked,cap);
 assert.equal(a.private_state.trial.weaponReadiness[shot.mountId][1].lastFiredTurn,turn);
 assert.equal(s.journal.find(e=>e.type==='damage_resolved').outcomes[0].discarded,136);
});

test('HCV derelict research fixture takes quarter fire on the correct structural half; exact beam permits choice',()=>{
 const b=unit(research,'b','p2',2,5,1),state=b.private_state.trial.condition.damage;
 for(const s of research.scs.systems.filter(s=>['engine','thruster'].includes(s.kind)))state.tracks[s.id].marked=s.boxes;
 assert.equal(massDriverTotalDerelict(b,research),true);
 const hit=(q,r,sectionChoice)=>resolveMassDriverHit({shooter:{id:'a',q,r,facing:0,speed:0},target:b,state,dice:Array(8).fill(1),turn,sectionChoice});
 assert.equal(hit(2,8).section,'forward');assert.equal(hit(-1,8).section,'aft');
 assert.throws(()=>hit(2,8,'aft'),/Invalid structure section/);
 assert.equal(hit(1,7).requiresChoice,true);assert.deepEqual(hit(1,7).choices,['forward','aft']);
 assert.equal(hit(1,7,'aft').section,'aft');
});
test('standalone admission shares research mount, target and terrain gates',()=>{
 const [a,b]=make(),mount=research.weaponMounts.find(m=>m.id===shot.mountId);
 const admission=(target,verifiedTerrain)=>massDriverFireAdmission({shooter:a,target,mount,verifiedTerrain});
 assert.equal(admission(b,true).allowed,true);assert.equal(admission(b,false).allowed,false);
 assert.equal(admission({...b,private_state:{...b.private_state,trial:{...b.private_state.trial,advancedSystems:{adaptiveArmour:{}}}}},true).allowed,false);
});

test('total derelict admission requires permanent physical propulsion destruction, not speed or an asserted flag',()=>{
 const [a]=make(),b=unit(research,'b','p2',2,5,1),t=b.private_state.trial;
 assert.equal(massDriverTotalDerelict(b,research),false);
 assert.equal(massDriverResearchTarget(a,{...b,totalDerelict:true},research,false).allowed,false);
 t.powerAllocation.reactorShutdown=true;t.condition.effects.engineLoss=999;
 assert.equal(massDriverTotalDerelict(b,research),false);
 const drives=research.scs.systems.filter(s=>['engine','thruster'].includes(s.kind));
 assert.ok(drives.some(s=>s.kind==='engine')&&drives.some(s=>s.kind==='thruster'));
 for(const s of drives)t.condition.damage.tracks[s.id].marked=s.boxes;
 assert.equal(massDriverTotalDerelict(b,research),true);
 assert.equal(massDriverResearchTarget(a,b,research,false).allowed,true);
 assert.equal(validate([a,b]).shots.length,1);
 assert.equal(massDriverResearchTarget(a,{...b,speed:1},research,false).allowed,false);
 const view={...b,private_state:undefined,public_state:{...b.public_state,damage:structuredClone(t.condition.damage)}};
 assert.equal(massDriverTotalDerelict(view,research),true);
 assert.equal(massDriverTotalDerelict({...b,withdrawn:true},research),false);
 assert.equal(massDriverTotalDerelict(b,{...research,graviticDrive:true}),false);
 t.condition.damage.tracks[drives[0].id].marked--;
 assert.equal(massDriverTotalDerelict(b,research),false);
});
test('Mass Driver physical line of sight rejects intervening solid terrain and permits an unobstructed path',()=>{
 const [a,b]=make(),mount=research.weaponMounts.find(m=>m.id===shot.mountId);
 const blocked=terrainBlockingHexes({terrainType:'clear-space',terrainHazards:[{type:'asteroid',hexes:[{q:4,r:5}]}]});
 assert.deepEqual(blocked,[{q:4,r:5}]);
 assert.equal(massDriverFireAdmission({shooter:a,target:b,mount,verifiedTerrain:true,blockingHexes:blocked}).allowed,false);
 assert.throws(()=>validateFireDeclaration({playerId:'p1',ships:[a,b],turn,fire:{shots:[shot]},blockingHexes:blocked}),/Line of sight blocked/);
 assert.equal(massDriverFireAdmission({shooter:a,target:b,mount,verifiedTerrain:true,blockingHexes:[{q:4,r:6}]}).allowed,true);
 assert.equal(validate([a,b]).shots.length,1);
});

test('fighter defensive reserves cannot escort a ship against non-ballistic Mass Driver fire',()=>{
 const [a,b]=make(),flight={...newSentriFlight(),id:'escort',owner_id:'p2',kind:'fighter-flight',status:'deployed',q:b.q,r:b.r,facing:1};
 const reserve=fighterDefensiveReserve(flight,turn);
 const attacks=[{id:attackId(shot),source:a,target:b,targets:[b],interceptable:true,ballistic:false,weaponCategory:'matter'}];
 const assignments=[{flightId:flight.id,groupId:reserve.groups[0].id,attackId:attacks[0].id}];
 assert.throws(()=>resolveFighterDefensiveFire({flight,turn,assignments,attacks}),/cannot protect this target/);
 assert.throws(()=>resolveFighterDefensiveFire({flight,turn,assignments,attacks,defensiveInterceptMission:true}),/only engages ballistic/);
 assert.equal(validate([a,b]).shots.length,1);
});

test('nebula declaration and admission agree; unsupported terrain stays gated',()=>{
 const [a,b]=make(),mount=research.weaponMounts.find(m=>m.id===shot.mountId);
 const admission=terrain=>massDriverFireAdmission({shooter:a,target:b,mount,verifiedTerrain:true,terrain});
 for(const terrain of ['clear-space','nebula','hyperspace']){
  assert.equal(admission(terrain).allowed,true);
  assert.equal(validateFireDeclaration({playerId:'p1',ships:[a,b],turn,fire:{shots:[shot]},terrain}).shots.length,1);
 }
 for(const terrain of ['dark-matter','electromagnetic-storm']){
  assert.equal(admission(terrain).allowed,false);
  assert.throws(()=>validateFireDeclaration({playerId:'p1',ships:[a,b],turn,fire:{shots:[shot]},terrain}),/requires a reviewed single-map environment/);
 }
});
test('guided nebula fire applies shield choice, adaptive armour, and one damage penalty per die; replay agrees',()=>{
 const [a]=make(),b=unit(shielded,'b','p2',2,5,1),ships=[a,b],t=b.private_state.trial;
 t.advancedSystems=initialiseAdvancedState(shielded);
 t.advancedSystems.adaptiveArmour=allocateAdaptiveArmour(t.advancedSystems.adaptiveArmour,{turn,phase:'ew',additions:{matter:2}});
 // Stale/nonzero EW cannot affect a nebula shot.
 a.private_state.trial.ewAllocation.offensive.b=3;t.ewAllocation.defensive=2;
 const cap=systemDamageCapacity(shielded,shielded.scs.systems.find(s=>s.id==='forward_structure'));t.condition.damage.tracks.forward_structure.marked=cap-4;
 assert.equal(massDriverResearchTarget(a,b,shielded,false).allowed,true);
 assert.equal(massDriverResearchTarget(a,b,{...shielded,firstOneTechnology:true},false).allowed,false);
 assert.equal(massDriverResearchTarget(a,b,{...shielded,hardenedAdvancedArmour:true},false).allowed,true);
 const nebula={...scenario,terrainType:'nebula'},id=attackId(shot),directions=incoming(ships);
 const declarations=[{playerId:'p1',fire:validateFireDeclaration({playerId:'p1',ships,turn,fire:{shots:[shot]},terrain:'nebula'})},{playerId:'p2',fire:{shots:[]}}];
 const options=shieldDecisions({attacks:[{id,source:a,target:b,weapon:weaponRecord('mass-driver')}],playerId:'p2',turn});
 assert.equal(options.length,1);assert.deepEqual(options[0].choices.map(x=>x.id).sort(),['test_shield_1','test_shield_2']);
 assert.throws(()=>validateShieldDecisions(options,{}),/Select each/);
 const shieldChoices=validateShieldDecisions(options,{[id]:'test_shield_1'});
 const s={turn,phase:'fire_resolution',ships,declarations,defences:[{playerId:'p1',defence:{assignments:[]},directions:{}},{playerId:'p2',defence:{assignments:[]},directions,shieldChoices}],ewSnapshot:structuredClone(ships),scenario:nebula,journal:[],approaches:{},baseSectionChoices:{}};
 assert.equal(beginGuidedCombat(s,ships),true);
 const step=(type,value,die=()=>{throw Error('Unexpected roll')})=>advanceGuidedCombat(s,s.resolution.actorId,{type,stage:s.resolution.stage,attackId:s.resolution.attack.id,...(value!==undefined?{value}:{})},die);
 step('combat-roll',undefined,n=>{assert.equal(n,20);return 1;});assert.equal(s.resolution.attack.hit,true);
 const breakdown=s.resolution.attack.breakdown;
 assert.equal(breakdown.fireControl,1);assert.equal(breakdown.offensiveEW,0);assert.equal(breakdown.defensiveEW,0);assert.equal(breakdown.elintOffensive,0);assert.equal(breakdown.elintDefensive,0);assert.equal(breakdown.lockedOn,false);assert.equal(breakdown.rangePenalty,-2);assert.equal(breakdown.shield.id,'test_shield_1');assert.equal(breakdown.shieldModifier,-3);
 step('combat-ok');assert.equal(s.resolution.stage,'damage_roll');assert.equal(guidedCombatView(s).damagePreview.formula.damageLoss,1);
 let rolls=0;step('combat-roll',undefined,n=>{assert.equal(n,10);rolls++;return 10;});assert.equal(rolls,8);
 assert.equal(s.resolution.stage,'damage_result');assert.equal(s.resolution.damage.raw,132);assert.equal(s.resolution.damage.shieldAbsorbed,3);assert.equal(s.resolution.damage.damage,129);assert.equal(s.resolution.damage.adaptiveAbsorbed,2);assert.equal(s.resolution.damage.applied,4);assert.equal(s.resolution.damage.discarded,123);
 assert.equal(s.resolution.trace[0].armour,0);assert.equal(s.resolution.trace[0].adaptiveArmour,2);assert.deepEqual(s.resolution.states.b.tracks.primary_structure,t.condition.damage.tracks.primary_structure);assert.equal(s.dice[0].locationRoll,undefined);
 const frozen=structuredClone(s.resolution.states.b);assert.equal(step('combat-ok'),true);
 const replay=adjudicateVorchanShipTier({ships:s.fireSnapshot,attacks:s.attacks,rollJournal:JSON.parse(JSON.stringify(s.dice)),defenderChoices:s.choices,turn,scenario:nebula,baseSectionLedger:s.baseSectionInitial});
 assert.equal(replay.complete,true);assert.deepEqual(replay.states.b,frozen);assert.equal(replay.outcomes[0].shieldAbsorbed,3);assert.equal(replay.outcomes[0].adaptiveAbsorbed,2);assert.equal(replay.outcomes[0].discarded,123);
 assert.equal(replay.exposures.length,1);assert.equal(replay.exposures[0].weaponCategory,'matter');assert.equal(replay.exposures[0].damageBeforeArmour,129);
});
test('automatic nebula fire rolls eight D10 and records the same damage as immutable replay',()=>{
 const [a]=make(),b=unit(enormous,'b','p2',2,5,1),ships=[a,b],state=b.private_state.trial.condition.damage;
 const system=enormous.scs.systems.find(s=>s.id==='forward_structure'),cap=systemDamageCapacity(enormous,system);state.tracks[system.id].marked=cap-4;
 const nebula={...scenario,terrainType:'nebula'},declarations=[{playerId:'p1',fire:validateFireDeclaration({playerId:'p1',ships,turn,fire:{shots:[shot]},terrain:'nebula'})},{playerId:'p2',fire:{shots:[]}}];
 const s={turn,phase:'fire_resolution',combatFlow:'automatic',ships,declarations,defences:[{playerId:'p1',defence:{assignments:[]},directions:{}},{playerId:'p2',defence:{assignments:[]},directions:incoming(ships)}],ewSnapshot:structuredClone(ships),scenario:nebula,journal:[],approaches:{},baseSectionChoices:{},choices:{},locks:{p1:true,p2:true}};
 let ended=0;const rolls=[];
 resolveShipTier(s,n=>{rolls.push(n);return n===20?1:10;},{attackShips:x=>x.ships,members:()=>['p1','p2'],endTurn:()=>{ended++;}});
 assert.equal(ended,1);assert.equal(s.pending.length,0);assert.deepEqual(rolls,[20,...Array(8).fill(10)]);
 assert.equal(s.dice[0].locationRoll,undefined);assert.equal(s.dice[0].primaryRoll,undefined);
 assert.equal(s.journal.find(e=>e.type==='weapons_fired').attacks[0].damage,132);
 const result=s.journal.find(e=>e.type==='damage_resolved').outcomes[0];assert.equal(result.damage,132);assert.equal(result.applied,4);assert.equal(result.discarded,128);
});
test('ordinary adaptive matter protection never diverts overkill to primary structure',()=>{
 const [a]=make(),b=unit(shielded,'b','p2',2,5,1),t=b.private_state.trial;
 t.advancedSystems=initialiseAdvancedState(shielded);
 const prior=recordAdaptiveExposure(t.advancedSystems.adaptiveArmour,{attackId:'prior',weaponCategory:'matter',hit:true,damageBeforeArmour:140,turn:turn-1});
 assert.ok(adaptiveOptions(prior,turn).available.matter>=1);
 t.advancedSystems.adaptiveArmour=allocateAdaptiveArmour(prior,{turn,phase:'ew',additions:{matter:2}});
 const hit=resolveMassDriverHit({shooter:a,target:b,state:t.condition.damage,dice:Array(8).fill(1),resolvedDamage:1,turn});
 assert.equal(hit.damage,1);assert.equal(hit.adaptiveAbsorbed,1);assert.equal(hit.applied,0);assert.equal(hit.discarded,0);assert.deepEqual(hit.state.tracks,t.condition.damage.tracks);
});

test('advanced and hardened permanent armour applies to younger-race matter before overflow is discarded',()=>{
 const [a]=make();
 for(const h of [advanced,hardened]){
  const b=unit(h,'b','p2',2,5,1),state=b.private_state.trial.condition.damage,system=h.scs.systems.find(s=>s.id==='forward_structure'),cap=systemDamageCapacity(h,system);
  state.tracks[system.id].marked=cap-4;
  const hit=resolveMassDriverHit({shooter:a,target:b,state,dice:Array(8).fill(10),turn});
  assert.equal(hit.damage,140);assert.equal(hit.permanentAbsorbed,Math.max(0,system.armour-2));assert.equal(hit.adaptiveAbsorbed,0);assert.equal(hit.applied,4);assert.equal(hit.discarded,140-hit.permanentAbsorbed-4);
  assert.deepEqual(hit.state.tracks.primary_structure,state.tracks.primary_structure);
  assert.equal(hit.trace[0].armour,Math.max(0,system.armour-2));
 }
});

test('same-hex Mass Driver research shot requires the recorded last-entry bearing and replays the same facing structure',()=>{
 const [a,b]=make(),m=research.weaponMounts.find(m=>m.id===shot.mountId),state=b.private_state.trial.condition.damage;
 const separated=resolveMassDriverHit({shooter:a,target:b,state,dice:Array(8).fill(1),turn});
 assert.equal(separated.requiresChoice,false);
 const joined={...a,q:b.q,r:b.r};
 assert.equal(massDriverFireAdmission({shooter:joined,target:b,mount:m,verifiedTerrain:true}).allowed,false);
 assert.equal(resolveMassDriverHit({shooter:joined,target:b,state,dice:Array(8).fill(1),turn}).choiceType,'sameHexBearing');
 joined.sameHexPrevious={[b.id]:{shooter:{q:a.q,r:a.r},target:{q:b.q,r:b.r}}};
 const restored=JSON.parse(JSON.stringify(joined));
 assert.equal(massDriverFireAdmission({shooter:restored,target:b,mount:m,verifiedTerrain:true}).allowed,true);
 const result=resolveMassDriverHit({shooter:restored,target:b,state,dice:Array(8).fill(1),turn});
 assert.equal(result.requiresChoice,false);assert.equal(result.section,separated.section);
 assert.deepEqual(result.state,separated.state);assert.equal(result.applied,separated.applied);
});

test('nebula damage floor allows zero on a die but never reduces the fixed Mass Driver bonus',()=>{
 const result=rollVorchanDamage({libraryId:research.id,mountId:shot.mountId,chargeTurns:4,range:3,mode:'Standard',terrain:'nebula',dice:Array(8).fill(1)});
 assert.equal(result.damage,60);assert.deepEqual(result.effectiveDice,Array(8).fill(0));assert.equal(result.formula.terrainDieLoss,1);
});
test('dark matter zones fail closed even in nominal clear space; unrelated CSS battle path is gated',()=>{
 const [a,b]=make(),mount=research.weaponMounts.find(m=>m.id===shot.mountId),terrainHazards=[{type:'dark-matter-cloud',hexes:[{q:2,r:5}]}];
 assert.equal(massDriverFireAdmission({shooter:a,target:b,mount,verifiedTerrain:true,terrain:'clear-space',terrainHazards}).allowed,false);
 assert.throws(()=>validateFireDeclaration({playerId:'p1',ships:[a,b],turn,fire:{shots:[shot]},terrainHazards}),/without dark matter/);
 const c=unit(orig,'css','p2',8,8,1);c.private_state.trial.chameleon={};
 assert.throws(()=>validate([a,b,c]),/without CSS/);
});

const outpostId=outpostScenarioId(5000),planetKillerId='vorlon-planet-killer-v2-2e-sf';
function specialistUnit(h){
 const b=unit(h,'b','p2',2,5,1),t=b.private_state.trial;
 t.advancedSystems=initialiseAdvancedState(h);
 if(h.powerModel==='capacitor')t.vorlonPower=createVorlonPower(h,Object.fromEntries(h.scs.systems.filter(s=>s.kind==='capacitor').map(s=>[s.id,s.boxes])));
 b.private_state.trial=projectTrial(t,turn);
 return b;
}
function specialistGuided(ships,shieldChoices={}){
 const declarations=[{playerId:'p1',fire:validate(ships)},{playerId:'p2',fire:{shots:[]}}];
 const s={turn,phase:'fire_resolution',ships,declarations,defences:[{playerId:'p1',defence:{assignments:[]},directions:{}},{playerId:'p2',defence:{assignments:[]},directions:incoming(ships),shieldChoices}],ewSnapshot:structuredClone(ships),scenario,journal:[],approaches:{},baseSectionChoices:{}};
 assert.equal(beginGuidedCombat(s,ships),true);
 const step=(type,value,die=()=>{throw Error('Unexpected roll')})=>advanceGuidedCombat(s,s.resolution.actorId,{type,stage:s.resolution.stage,attackId:s.resolution.attack.id,...(value!==undefined?{value}:{})},die);
 step('combat-roll',undefined,n=>{assert.equal(n,20);return 1;});assert.equal(s.resolution.attack.hit,true);
 step('combat-ok');assert.equal(s.resolution.stage,'damage_roll');
 let rolls=0;step('combat-roll',undefined,n=>{assert.equal(n,10);rolls++;return 10;});assert.equal(rolls,8);
 return {s,step};
}
function verifySpecialistReplay(s,step){
 assert.equal(s.resolution.stage,'damage_result');
 const frozen=structuredClone(s.resolution.states.b);
 assert.equal(s.dice[0].locationRoll,undefined);assert.equal(s.dice[0].primaryRoll,undefined);
 assert.equal(step('combat-ok'),true);
 const replay=adjudicateVorchanShipTier({ships:s.fireSnapshot,attacks:s.attacks,rollJournal:JSON.parse(JSON.stringify(s.dice)),defenderChoices:s.choices,turn,scenario,baseSectionLedger:s.baseSectionInitial});
 assert.equal(replay.complete,true);assert.deepEqual(replay.states.b,frozen);
 return replay;
}
test('source-reviewed Shadow Regeneration Outpost: direct primary hit allows one tendril and no redirected structural overflow',()=>{
 const h=hullProfile(outpostId);assert.ok(reviewedShadowOutpostProfile(h));assert.ok(hasFirstOneCapability(h,'advancedArmour'));
 const [a]=make(),b=specialistUnit(h),t=b.private_state.trial,state=t.condition.damage;
 const system=h.scs.systems.find(s=>s.id==='primary_structure'),cap=systemDamageCapacity(h,system);
 assert.equal(cap,140);state.tracks.primary_structure.marked=cap-4;
 // The pre-existing damage was suffered last turn, not by the current shot.
 reconcileSpecialistDamage(h,state,turn-1);
 assert.equal(massDriverResearchTarget(a,b,h).allowed,true);
 assert.equal(massDriverResearchTarget(a,{...b,speed:1},h).allowed,false);
 const publicView={...b,private_state:undefined,public_state:{...b.public_state,damage:structuredClone(state)}};
 assert.equal(massDriverResearchTarget(a,publicView,h).allowed,true);
 const direct=resolveMassDriverHit({shooter:a,target:b,state,dice:Array(8).fill(10),turn});
 assert.equal(direct.choiceType,'diffuser');assert.equal(direct.kind,'aspect');assert.deepEqual(direct.choices,['side:port','side:starboard']);
 assert.equal(state.tracks.primary_structure.marked,cap-4);
 const {s,step}=specialistGuided([a,b]);assert.equal(s.resolution.stage,'diffuser_choice');assert.equal(s.resolution.actorId,'p2');
 assert.throws(()=>advanceGuidedCombat(s,'p1',{type:'combat-choice',stage:'diffuser_choice',attackId:s.resolution.attack.id,value:'side:port'},()=>{throw Error('Unexpected roll')}),/combat prompt has changed/i);
 step('combat-choice','side:port');assert.equal(s.resolution.stage,'diffuser_choice');
 const segment=s.resolution.diffuserPending.segments.find(o=>o.available===40);
 assert.ok(segment);assert.equal(s.resolution.diffuserPending.netDamage,136);
 step('combat-choice','segment:'+segment.id);
 assert.equal(s.resolution.stage,'damage_result');assert.equal(s.resolution.damage.damage,140);assert.equal(s.resolution.damage.permanentAbsorbed,4);assert.equal(s.resolution.damage.diffuserAbsorbed,40);assert.equal(s.resolution.damage.applied,4);assert.equal(s.resolution.damage.discarded,92);
 assert.equal(s.resolution.states.b.specialist.diffusers.segments.find(x=>x.id===segment.id).stored,40);
 assert.deepEqual(s.resolution.states.b.tracks.pilot,state.tracks.pilot);
 assert.equal(s.resolution.states.b.specialist.pilot.damageByTurn[turn],4);
 const replay=verifySpecialistReplay(s,step);
 assert.equal(replay.outcomes[0].diffuserAbsorbed,40);assert.equal(replay.outcomes[0].discarded,92);
 assert.deepEqual(s.dice[0].diffuserJournal,['side:port','segment:'+segment.id]);
});
test('source-reviewed stationary Vorlon Planet-Killer: shields and adaptive matter armour protect weighted facing structure',()=>{
 const h=hullProfile(planetKillerId);assert.ok(reviewedPlanetKillerProfile(h));const [a]=make(),b=specialistUnit(h),t=b.private_state.trial;
 t.advancedSystems.adaptiveArmour=allocateAdaptiveArmour(t.advancedSystems.adaptiveArmour,{turn,phase:'ew',additions:{matter:3}});
 const cap=systemDamageCapacity(h,h.scs.systems.find(s=>s.id==='forward_structure'));
 assert.equal(cap,216);t.condition.damage.tracks.forward_structure.marked=cap-4;
 assert.equal(massDriverResearchTarget(a,b,h).allowed,true);
 assert.equal(massDriverResearchTarget(a,{...b,speed:1},h).allowed,false);
 assert.equal(massDriverResearchTarget(a,{...b,private_state:{trial:{...t,vorlonPower:null}}},h).allowed,false);
 const id=attackId(shot),options=shieldDecisions({attacks:[{id,source:a,target:b,weapon:weaponRecord('mass-driver')}],playerId:'p2',turn});
 const shieldChoices=validateShieldDecisions(options,Object.fromEntries(options.map(o=>[o.attackId,o.choices[0].id])));
 const {s,step}=specialistGuided([a,b],shieldChoices);
 assert.equal(s.resolution.stage,'damage_result');assert.equal(s.resolution.attack.breakdown.shield.strength,6);assert.equal(s.resolution.damage.raw,140);
 assert.equal(s.resolution.damage.shieldAbsorbed,6);assert.equal(s.resolution.damage.damage,134);assert.equal(s.resolution.damage.permanentAbsorbed,5);assert.equal(s.resolution.damage.adaptiveAbsorbed,3);assert.equal(s.resolution.damage.applied,4);assert.equal(s.resolution.damage.discarded,122);
 const replay=verifySpecialistReplay(s,step);
 assert.equal(replay.outcomes[0].shieldAbsorbed,6);assert.equal(replay.outcomes[0].permanentAbsorbed,5);assert.equal(replay.outcomes[0].adaptiveAbsorbed,3);
 assert.deepEqual(replay.states.b.tracks.power_capacitor,t.condition.damage.tracks.power_capacitor);
 assert.deepEqual(projectTrial({...t,condition:{...t.condition,damage:replay.states.b}},turn).vorlonPower,t.vorlonPower);
});

test('remote dark matter does not disable public Mass Driver combat, but hidden endpoints and intervening cloud cells remain gated',()=>{
 const [a,b]=make(),mount=research.weaponMounts.find(m=>m.id===shot.mountId);
 const check=hexes=>{const terrainHazards=[{type:'dark-matter-cloud',hexes}];return {admission:massDriverFireAdmission({shooter:a,target:b,mount,verifiedTerrain:true,terrain:'clear-space',terrainHazards}),declare:()=>validateFireDeclaration({playerId:'p1',ships:[a,b],turn,fire:{shots:[shot]},terrainHazards})};};
 const remote=check([{q:12,r:12}]);assert.equal(remote.admission.allowed,true);assert.equal(remote.declare().shots.length,1);
 for(const hexes of [[{q:a.q,r:a.r}],[{q:b.q,r:b.r}],[{q:4,r:5}]]){const blocked=check(hexes);assert.equal(blocked.admission.allowed,false);assert.throws(blocked.declare,/dark matter|Line of sight blocked/);}
 const hidden={...b,contactOnly:true,private_state:undefined,public_state:{contactOnly:true,unitClass:'enormous'}};
 assert.equal(massDriverFireAdmission({shooter:a,target:hidden,mount,verifiedTerrain:true,terrainHazards:[{type:'dark-matter-cloud',hexes:[{q:12,r:12}]}]}).allowed,false);
});

test('single-map hyperspace preserves stationary fire, dice and structural overkill',()=>{
 const [a]=make(),b=unit(enormous,'b','p2',2,5,1),ships=[a,b],state=b.private_state.trial.condition.damage;
 const system=enormous.scs.systems.find(s=>s.id==='forward_structure'),cap=systemDamageCapacity(enormous,system);state.tracks[system.id].marked=cap-4;
 const hyperspace={...scenario,terrainType:'hyperspace'},declarations=[{playerId:'p1',fire:validateFireDeclaration({playerId:'p1',ships,turn,fire:{shots:[shot]},terrain:'hyperspace'})},{playerId:'p2',fire:{shots:[]}}];
 const s={turn,phase:'fire_resolution',combatFlow:'automatic',ships,declarations,defences:[{playerId:'p1',defence:{assignments:[]},directions:{}},{playerId:'p2',defence:{assignments:[]},directions:incoming(ships)}],ewSnapshot:structuredClone(ships),scenario:hyperspace,journal:[],approaches:{},baseSectionChoices:{},choices:{},locks:{p1:true,p2:true}};
 let ended=0;const rolls=[];resolveShipTier(s,n=>{rolls.push(n);return n===20?1:10;},{attackShips:x=>x.ships,members:()=>['p1','p2'],endTurn:()=>{ended++;}});
 assert.equal(ended,1);assert.equal(s.pending.length,0);assert.deepEqual(rolls,[20,...Array(8).fill(10)]);
 const hit=s.journal.find(e=>e.type==='damage_resolved').outcomes[0];assert.equal(hit.damage,140);assert.equal(hit.applied,4);assert.equal(hit.discarded,136);
});
