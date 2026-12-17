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
