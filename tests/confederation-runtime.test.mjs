import test from 'node:test';
import assert from 'node:assert/strict';
import {setHullScopeResolver,hullProfile} from '../shared/hull-registry.mjs';
import {VORCHAN_LIBRARY_RECORD as base} from '../shared/vorchan-trial-library.mjs';
import {newCondition,projectTrial,effectiveCondition,criticalChecksForShip,resolveShipCritical,finishCriticalUpkeep} from '../shared/ship-condition.mjs';
import {initialWeaponHistory} from '../shared/weapon-resolution.mjs';
import {initialiseAdvancedState} from '../shared/advanced-ship-state.mjs';
import {handlePower} from '../shared/battle-command-power.mjs';
import {adjudicateVorchanShipTier} from '../shared/vorchan-tier-adjudicator.mjs';

test('battle power, fire replay, criticals and upkeep share the regenerative checkpoint',()=>{
 const id='custom-test:confederation-runtime';
 // Synthetic test equipment only. No catalogue or playable hull is modified.
 const hull=structuredClone(hullProfile(base.id));
 hull.id=id;hull.extraPower=100;
 hull.scs.systems.push(
  {id:'regen_gen',kind:'regenerative-generator',section:'primary',verified:true,boxes:10,armour:0,powerRequired:2,capacity:1},
  {id:'regen_fwd',kind:'regenerative-projector',section:'forward',verified:true,boxes:7,armour:0,powerRequired:2}
 );
 hull.regenerativeShields={verified:true,generatorId:'regen_gen',absorption:3,maxStrength:{forward:12,port:0,aft:0,starboard:0},projectors:[{id:'regen_fwd',regeneration:2,powerRequired:2,coverage:['forward']}]};
 setHullScopeResolver(()=>new Map([[id,hull]]));
 try{
  const make=(shipId,owner,libraryId,q,facing)=>{
   const h=libraryId===id?hull:hullProfile(libraryId);
   const trial={libraryId,condition:newCondition(libraryId),advancedSystems:initialiseAdvancedState(h),weaponReadiness:initialWeaponHistory(1,libraryId)};
   return {id:shipId,owner_id:owner,q,r:0,facing,speed:0,public_state:{libraryId},private_state:{trial:projectTrial(trial,1)}};
  };
  const target=make('target','p1',id,2,4),source=make('source','p2',base.id,0,1);
  const t=target.private_state.trial;
  const battle={turn:1,phase:'power',ships:[target,source],journal:[],locks:{},operations:false};
  handlePower(battle,'p1',{type:'power',regenerativeOrders:{}},()=>1,{ship:target,t,e:effectiveCondition(t,1),lock:()=>{}},{checkVictory:()=>true,next:()=>{}});
  assert.equal(target.private_state.trial.condition.damage.regenerativeShields.turn,1);
  const attacks=[1,2,3].map(n=>({id:'shot'+n,shipId:'source',targetId:'target',mountId:'twin_nose_port',order:n,hit:true,blockers:[]}));
  const rolls=attacks.map(a=>({attackId:a.id,roll:1,locationRoll:4,primaryRoll:1,damageDice:[9]}));
  const result=adjudicateVorchanShipTier({ships:[source,target],attacks,rollJournal:rolls,turn:1});
  assert.equal(result.complete,true,JSON.stringify(result.pending));
  assert.equal(result.states.target.regenerativeShields.strength.forward,0);
  assert.equal(result.states.target.tracks.plasma_forward.marked,10);
  assert.equal(target.private_state.trial.condition.damage.regenerativeShields.strength.forward,12);
  const damaged=structuredClone(target.private_state.trial);
  damaged.condition.damage=result.states.target;
  damaged.condition.damage.criticalCandidates=['regen_fwd'];
  const check=criticalChecksForShip(damaged,1).find(x=>x.systemId==='regen_fwd');
  const crit=resolveShipCritical(damaged,1,check,16);
  assert.equal(crit.trial.condition.damage.regenerativeShields.losses.regen_fwd,1);
  crit.trial.condition.damage.tracks.regen_gen.marked=10;
  const next=finishCriticalUpkeep(crit.trial,1);
  assert.equal(next.condition.damage.regenerativeShields.covered.forward,false);
  assert.equal(next.condition.damage.regenerativeShields.strength.forward,0);
 }finally{setHullScopeResolver(()=>null);}
});

test('power orders block firing and departure resolves against current nacelle damage',async()=>{
 const {finishBattleWarp}=await import('../shared/battle-warp.mjs');
 const {resolveVorchanShipFire}=await import('../shared/weapon-resolution.mjs');
 const id='custom-test:confederation-warp',hull=structuredClone(hullProfile(base.id));
 hull.id=id;hull.extraPower=100;
 hull.scs.systems.push(...['warp_a','warp_b','warp_c'].map(id=>({id,kind:'warp-engine',section:'aft',verified:true,boxes:10,armour:0,powerRequired:0})));
 hull.warpDrive={verified:true,delay:3,engineIds:['warp_a','warp_b','warp_c']};
 setHullScopeResolver(()=>new Map([[id,hull]]));
 try{
  const t=projectTrial({libraryId:id,condition:newCondition(id),advancedSystems:initialiseAdvancedState(hull),weaponReadiness:initialWeaponHistory(1,id)},1);
  const ship={id:'warp',owner_id:'p1',q:0,r:0,facing:1,speed:0,public_state:{libraryId:id},private_state:{trial:t}};
  const other={id:'other',owner_id:'p2',q:2,r:0,facing:4,public_state:{libraryId:base.id}};
  const battle={turn:1,phase:'power',ships:[ship,other],journal:[],locks:{},operations:false};
  handlePower(battle,'p1',{type:'power',warpDeparture:true},()=>1,{ship,t,e:effectiveCondition(t,1),lock:()=>{}},{checkVictory:()=>true,next:()=>{}});
  const fire=resolveVorchanShipFire({turn:1,ships:[ship,other],declarations:[{playerId:'p1',fire:{shots:[{shipId:'warp',mountId:'twin_nose_port',gun:1,role:'offensive',targetId:'other',mode:'Standard',order:1}]}}],defences:[],rolls:[],terrainVerified:true});
  assert.ok(fire.results.some(r=>r.blockers.includes('Warp departure prevents firing')));
  ship.private_state.trial.condition.damage.tracks.warp_a.marked=10;
  const events=[];finishBattleWarp(ship,1,()=>100,(type)=>events.push(type));
  assert.equal(ship.withdrawn,undefined);
  assert.equal(ship.private_state.trial.condition.damage.warpDrive.breached,true);
  assert.equal(ship.private_state.trial.condition.effects.reactorLoss,10);
  assert.equal(ship.private_state.trial.condition.effects.containmentBreach,true);
  assert.ok(events.includes('warp_containment_breach'));
  assert.equal(criticalChecksForShip(ship.private_state.trial,1).some(x=>x.systemId==='warp_a'),false);
 }finally{setHullScopeResolver(()=>null);}
});

test('impulse manoeuvres use any installed thruster and retain emergency penalties',async()=>{
 const {applyVorchanStage}=await import('../shared/vorchan-stage-server.mjs');
 const {ordinaryCalledSystemEligible}=await import('../shared/starbase-rules.mjs');
 const id='custom-test:confederation-impulse',hull=structuredClone(hullProfile(base.id));
 hull.id=id;hull.graviticDrive=true;hull.extraPower=100;
 const thrusters=hull.scs.systems.filter(s=>s.kind==='thruster');
 hull.impulseDrive={verified:true,thrusterIds:thrusters.map(s=>s.id)};
 setHullScopeResolver(()=>new Map([[id,hull]]));
 try{
  let t=projectTrial({libraryId:id,condition:newCondition(id),advancedSystems:initialiseAdvancedState(hull),weaponReadiness:initialWeaponHistory(1,id),powerAllocation:{turn:1,purchasedThrust:0,deactivated:[],reactorShutdown:false,ewPower:0}},1);
  const ship={id:'impulse',owner_id:'p1',q:0,r:0,facing:1,speed:0};
  assert.equal(ordinaryCalledSystemEligible(hull,thrusters[0]),false);
  const normal=applyVorchanStage({ship,privateState:{trial:t},turn:1,action:{type:'speed',change:1,purchasedThrust:0,thrusters:{port_thrust:2}}});
  assert.equal(normal.engineThrustSpent,2);
  t=normal.nextPrivateState.trial;
  for(const s of thrusters)t.condition.damage.tracks[s.id].marked=s.boxes;
  t=projectTrial(t,1);
  assert.equal(t.condition.effects.impulseEmergency,true);
  assert.equal(effectiveCondition(t,1).initiativeModifier,-10);
  t.powerAllocation.turn=2;
  const emergency=applyVorchanStage({ship:{...ship,...normal.nextShip},privateState:{trial:t},turn:2,action:{type:'speed',change:1,purchasedThrust:0,thrusters:{}}});
  assert.equal(emergency.engineThrustSpent,4);
  const repaired=emergency.nextPrivateState.trial;
  for(const s of thrusters)repaired.condition.damage.tracks[s.id].marked=0;
  assert.equal(effectiveCondition(repaired,3).initiativeModifier,-10);
 }finally{setHullScopeResolver(()=>null);}
});

test('automatic battle turn resolves a declared warp through the command dispatcher',async()=>{
 const {createBattle,executeBattle}=await import('../shared/automated-battle.mjs');
 const {newVorchanTrialState}=await import('../shared/vorchan-trial-library.mjs');
 const id='custom-test:confederation-warp-turn',hull=structuredClone(hullProfile(base.id));
 hull.id=id;hull.extraPower=100;
 hull.scs.systems.push({id:'warp_a',kind:'warp-engine',section:'aft',verified:true,boxes:10,armour:0,powerRequired:0});
 hull.warpDrive={verified:true,delay:3,engineIds:['warp_a']};
 setHullScopeResolver(()=>new Map([[id,hull]]));
 try{
  const make=(shipId,owner,libraryId,q,facing)=>{
   const h=hullProfile(libraryId);
   return {id:shipId,owner_id:owner,q,r:10,facing,private_state:{trial:projectTrial({libraryId,condition:newCondition(libraryId),advancedSystems:initialiseAdvancedState(h),weaponReadiness:initialWeaponHistory(1,libraryId)},1)}};
  };
  let s=createBattle([{id:'a',owner_id:'p1',q:3,r:10,facing:0,private_state:{trial:newVorchanTrialState('a','p1',3,10,0)}},{id:'b',owner_id:'p2',q:6,r:10,facing:3,private_state:{trial:newVorchanTrialState('b','p2',6,10,3)}}],[{user_id:'p1'},{user_id:'p2'}],'standard',{combatFlow:'automatic'});
  // Install test-only equipment after ordinary scenario creation. Production
  // catalogue validation and ship availability remain unchanged.
  s.ships.find(x=>x.id==='a').private_state=make('a','p1',id,3,0).private_state;
  s.ships.find(x=>x.id==='a').public_state.libraryId=id;
  let rolls=[3,7];
  const send=(p,c)=>{s=executeBattle(s,p,c,()=>rolls.shift()??5);};
  send('p1',{type:'power',warpDeparture:true});send('p2',{type:'power'});
  send('p1',{type:'initiative'});send('p2',{type:'initiative'});
  send('p1',{type:'ew'});send('p2',{type:'ew'});
  for(const p of s.moveOrder)send(p,{type:'movement-done'});
  send('p1',{type:'fire',fire:{shots:[]}});send('p2',{type:'fire',fire:{shots:[]}});
  assert.equal(s.ships.find(x=>x.id==='a').withdrawn,true);
  assert.ok(s.journal.some(x=>x.type==='ship_warp_departed'));
 }finally{setHullScopeResolver(()=>null);}
});

test('automatic battle resolves linked tri-phasic pulse damage from installed test equipment',async()=>{
 const {createBattle,executeBattle}=await import('../shared/automated-battle.mjs');
 const {newVorchanTrialState}=await import('../shared/vorchan-trial-library.mjs');
 const {confederationTriPhasicCard}=await import('../shared/confederation-weapon-profiles.mjs');
 const id='custom-test:confederation-pulse',hull=structuredClone(hullProfile(base.id));
 hull.id=id;hull.extraPower=100;
 const card=confederationTriPhasicCard('XV');
 hull.weapons.push(card);
 hull.weaponMounts.find(m=>m.id==='plasma_forward').weaponId=card.id;
 setHullScopeResolver(()=>new Map([[id,hull]]));
 try{
  let s=createBattle([{id:'a',owner_id:'p1',q:3,r:10,facing:0},{id:'b',owner_id:'p2',q:6,r:7,facing:3}].map(x=>({...x,private_state:{trial:newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing)}})),[{user_id:'p1'},{user_id:'p2'}],'standard',{combatFlow:'automatic'});
  const a=s.ships.find(x=>x.id==='a');
  a.public_state.libraryId=id;
  a.private_state.trial=projectTrial({libraryId:id,condition:newCondition(id),advancedSystems:initialiseAdvancedState(hull),weaponReadiness:initialWeaponHistory(1,id)},1);
  const send=(p,c)=>{s=executeBattle(s,p,c,()=>c.type==='initiative'?(p==='p1'?2:7):1);};
  for(const p of ['p1','p2'])send(p,{type:'power'});
  for(const p of ['p1','p2'])send(p,{type:'initiative'});
  for(const p of ['p1','p2'])send(p,{type:'ew',offensive:{[p==='p1'?'b':'a']:8}});
  for(const p of s.moveOrder)send(p,{type:'movement-done'});
  send('p1',{type:'fire',fire:{shots:[{shipId:'a',targetId:'b',mountId:'plasma_forward',gun:1,role:'offensive',mode:'Pulse',rateOfFireTurns:1,order:1}]}});
  send('p2',{type:'fire',fire:{shots:[]}});
  for(let i=0;s.resolution&&i<80;i++){
   const r=s.resolution;
   const type=r.stage.endsWith('_roll')?'combat-roll':r.stage.endsWith('_result')?'combat-ok':'combat-choice';
   s=executeBattle(s,r.actorId,{type,stage:r.stage,attackId:r.attack.id,...(type==='combat-choice'?{value:r.candidates[0]}:{})},()=>1);
  }
  const outcome=s.journal.find(e=>e.type==='damage_resolved')?.outcomes[0];
  assert.ok(outcome,JSON.stringify({phase:s.phase,stage:s.resolution?.stage}));
  assert.equal(outcome.damage,30);
  assert.equal(outcome.trace.filter(t=>t.damageIn===15).length,2);
 }finally{setHullScopeResolver(()=>null);}
});

test('battle EW preserves ELINT pod provenance and loses capacity when the pod is destroyed',async()=>{
 const {createBattle,executeBattle}=await import('../shared/automated-battle.mjs');
 const {newVorchanTrialState}=await import('../shared/vorchan-trial-library.mjs');
 const id='custom-test:confederation-elint',hull=structuredClone(hullProfile(base.id));
 hull.id=id;hull.extraPower=100;hull.elint=true;
 hull.scs.systems.push({id:'elint_pod',kind:'elint-sensor-pod',section:'primary',verified:true,boxes:5,armour:2,powerRequired:2,iconValue:7});
 hull.confederationSensors={verified:true,advancedSensors:true,advancedElint:true,sensorIds:['sensors'],elintPodId:'elint_pod'};
 setHullScopeResolver(()=>new Map([[id,hull]]));
 try{
  let s=createBattle([{id:'a',owner_id:'p1',q:3,r:10,facing:0},{id:'b',owner_id:'p2',q:6,r:7,facing:3}].map(x=>({...x,private_state:{trial:newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing)}})),[{user_id:'p1'},{user_id:'p2'}],'standard');
  const a=s.ships[0];a.public_state.libraryId=id;
  a.private_state.trial=projectTrial({libraryId:id,condition:newCondition(id),advancedSystems:initialiseAdvancedState(hull),weaponReadiness:initialWeaponHistory(1,id)},1);
  const b=s.ships[1];b.public_state.libraryId=id;
  b.private_state.trial=projectTrial({libraryId:id,condition:newCondition(id),advancedSystems:initialiseAdvancedState(hull),weaponReadiness:initialWeaponHistory(1,id)},1);
  for(const p of ['p1','p2'])s=executeBattle(s,p,{type:'power'});
  s=executeBattle(s,'p1',{type:'initiative'},()=>2);s=executeBattle(s,'p2',{type:'initiative'},()=>7);
  const t=s.ships[0].private_state.trial,e=effectiveCondition(t,1);
  assert.equal(e.elintSensorStrength,7);
  assert.throws(()=>executeBattle(s,'p1',{type:'ew',defensive:e.sensorStrength+1}),/restricted to scout support/);
  s=executeBattle(s,'p1',{type:'ew',defensive:e.sensorStrength,elint:{disruption:{b:3}}});
  s=executeBattle(s,'p2',{type:'ew'});
  assert.equal(s.ships[0].private_state.trial.ewAllocation.elint.disruption.b,3);
  const damaged=s.ships[0].private_state.trial;damaged.condition.damage.tracks.elint_pod.marked=5;
  assert.equal(effectiveCondition(damaged,1).elintSensorStrength,0);
  const {validateElint}=await import('../shared/elint.mjs');
  assert.throws(()=>validateElint({ship:s.ships[0],units:s.ships,offensive:{},elint:{disruption:{b:3}}}),/Disruption needs/);
 }finally{setHullScopeResolver(()=>null);}
});

test('verified AEGIS armour does not change independent pod allocation',async()=>{
 const {aegisPodOptions,allocateAegisPods,aegisCalledShotBonus}=await import('../shared/aegis-sensor-pods.mjs');
 const pod={id:'pod',kind:'aegis-sensor-pod',verified:true,armour:4,boxes:5,iconValue:6,powerRequired:2};
 const hull={scs:{systems:[pod,{...pod,id:'unverified',verified:false}]}};
 const pods=aegisPodOptions(hull,{powerAllocation:{turn:1,deactivated:[]},condition:{effects:{}}},{destroyedSystems:[]},1);
 assert.deepEqual(pods,[{systemId:'pod',rating:6,power:2}]);
 assert.equal(aegisCalledShotBonus(pod),2);
 const ship={owner_id:'p1',q:0,r:0},flight={id:'flight',kind:'fighter-flight',status:'deployed',owner_id:'p2',q:1,r:0};
 assert.equal(allocateAegisPods({ship,flights:[flight],pods,assignments:{pod:'flight'}}).targets.flight,6);
 assert.throws(()=>allocateAegisPods({ship,flights:[flight],pods,assignments:{pod:'flight'},offensive:{flight:1}}),/cannot combine/);
});

test('Constellation candidate weapon profiles preserve source dice and operating values',async()=>{
 const {confederationConstellationCards}=await import('../shared/confederation-weapon-profiles.mjs');
 const {prepareAdvancedWeapon}=await import('../shared/advanced-weapon-profiles.mjs');
 const {shipDamageDice}=await import('../shared/ship-damage-dice.mjs');
 const {phaser,interceptor,heavyInterceptor}=confederationConstellationCards();
 const sustain=prepareAdvancedWeapon(phaser);assert.equal(sustain.sustained.maxTurns,3);assert.equal(sustain.sustained.power,9);
 assert.deepEqual(shipDamageDice(phaser,{mode:'Piercing'},()=>10).damageDice,[10,10,10]);
 for(const [card,count,bonus,maximum,grouping] of [[interceptor,3,2,4,3],[heavyInterceptor,4,4,6,4]]){
  const pulse=prepareAdvancedWeapon(card).pulse;
  assert.equal(pulse.maximum,maximum);assert.equal(pulse.grouping,grouping);
  const dice=shipDamageDice(card,{mode:'Pulse',targetNumber:1,roll:1},sides=>sides===count?count:10);
  assert.equal(dice.volleyRoll,count);assert.ok(dice.pulseDamageDice.length>0);
  assert.equal(card.firingOptions[0].pulse.damageDice.bonus,bonus);
 }
});

test('Constellation interceptor modes and passive web remain independent',async()=>{
 const {confederationConstellationCards}=await import('../shared/confederation-weapon-profiles.mjs');
 const {guardianPowerMode,modeSwitchingMounts}=await import('../shared/guardian-array.mjs');
 const {interceptorWebForAttack}=await import('../shared/advanced-defences.mjs');
 const id='custom-test:constellation-interceptors',h=structuredClone(hullProfile(base.id));h.id=id;
 h.confederationRules={verified:true,interceptorWebRating:4};
 const {interceptor,heavyInterceptor}=confederationConstellationCards();h.weapons.push(interceptor,heavyInterceptor);
 h.weaponMounts.find(m=>m.id==='twin_nose_port').weaponId=interceptor.id;
 h.weaponMounts.find(m=>m.id==='twin_nose_starboard').weaponId=heavyInterceptor.id;
 setHullScopeResolver(()=>new Map([[id,h]]));
 try{
  const trial=projectTrial({libraryId:id,condition:newCondition(id),weaponReadiness:initialWeaponHistory(1,id),guardianModes:{twin_nose_port:{mode:'offensive'},twin_nose_starboard:{mode:'defensive'}}},1);
  const target={id:'t',owner_id:'p1',q:2,r:0,facing:4,public_state:{libraryId:id},private_state:{trial}};
  const attacker={id:'a',owner_id:'p2',q:0,r:0,facing:1,public_state:{libraryId:base.id}};
  assert.equal(modeSwitchingMounts(h).length,2);
  assert.equal(guardianPowerMode(trial,2,'defensive','twin_nose_port',interceptor).mode,'switching');
  assert.equal(guardianPowerMode(trial,2,'offensive','twin_nose_starboard',heavyInterceptor).mode,'offensive');
  assert.equal(interceptorWebForAttack({attacker,target,turn:1}),-4);
  trial.powerAllocation={turn:1,deactivated:['twin_nose_port']};
  assert.equal(interceptorWebForAttack({attacker,target,turn:1}),-4);
  trial.powerAllocation.deactivated.push('twin_nose_starboard');
  assert.equal(interceptorWebForAttack({attacker,target,turn:1}),0);
 }finally{setHullScopeResolver(()=>null);}
});
