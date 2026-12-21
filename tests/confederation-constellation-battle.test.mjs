import test from 'node:test';
import assert from 'node:assert/strict';
import {constellationTestHull} from '../shared/confederation-constellation-test.mjs';
import {setHullScopeResolver} from '../shared/hull-registry.mjs';
import {newCondition,projectTrial} from '../shared/ship-condition.mjs';
import {initialiseAdvancedState} from '../shared/advanced-ship-state.mjs';
import {initialWeaponHistory} from '../shared/weapon-resolution.mjs';
import {initialiseBallisticLaunchers} from '../shared/ballistic-battle.mjs';
import {createBattle,executeBattle,battleView} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';

test('Constellation regenerative shield stops an EM missile before hit location',async()=>{
 const {advanceBallisticShipAttack}=await import('../shared/ballistic-ship-impact.mjs');
 const h=constellationTestHull();setHullScopeResolver(()=>new Map([[h.id,h]]));
 try{
  const state=newCondition(h.id).damage;
  const attack={salvo:{id:'em',sourceId:'source',targetId:'target',ownerId:'p1',weaponId:'confederation-em-missile',count:1},preview:{origin:{id:'source',q:0,r:1},targetGeometry:{id:'target',q:0,r:0,facing:1},direction:'forward',incoming:{relative:0},defenderId:'p2'},result:{hits:1},volleys:[]};
  const result=advanceBallisticShipAttack(attack,state,{turn:1,die:()=>{throw Error('No hit location should be rolled');}});
  assert.equal(result.complete,true);assert.equal(result.trace[0].kind,'shielded');
  assert.deepEqual(result.state,state);
 }finally{setHullScopeResolver(()=>null);}
});

test('provisional Constellation launches an independent photon hit through a battle turn',()=>{
 const h=constellationTestHull();setHullScopeResolver(()=>new Map([[h.id,h]]));
 try{
  const rows=[{id:'a',owner_id:'p1',q:3,r:10,facing:0},{id:'b',owner_id:'p2',q:6,r:7,facing:3}].map(x=>({...x,private_state:{trial:newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing)}}));
  let s=createBattle(rows,[{user_id:'p1'},{user_id:'p2'}],'standard',{combatFlow:'automatic'});
  const ship=s.ships.find(x=>x.id==='a');ship.public_state.libraryId=h.id;
  ship.private_state.trial=projectTrial({libraryId:h.id,condition:newCondition(h.id),advancedSystems:initialiseAdvancedState(h),weaponReadiness:initialWeaponHistory(1,h.id),ballisticLaunchers:initialiseBallisticLaunchers(h),jump:{readyTurn:1,powered:true}},1);
  ship.private_state.trial.weaponReadiness.phaser_0[1]={lastFiredTurn:-2,lastActivatedTurn:-1};
  const send=(p,c)=>{s=executeBattle(s,p,c,()=>1);};
  send('p1',{type:'power'});send('p2',{type:'power'});
  send('p1',{type:'initiative'});send('p2',{type:'initiative'});
  assert.equal(s.phase,'ballistic_launch');
  const opts=battleView(s,'p1').ballisticOptions;
  const tube=opts.find(x=>x.mountId==='photon_forward');
  assert.deepEqual([tube.stored,tube.independent,tube.reloadPerTurn],[4,true,2]);
  const spread=executeBattle(structuredClone(s),'p1',{type:'ballistic-launch',shipId:'a',orders:[{mountId:tube.mountId,salvos:[{targetId:'b',count:4,mode:tube.independent?'normal':'saturation'}]}]},()=>1);
  const fired=spread.ships.find(x=>x.id==='a').private_state.trial.ballisticLaunchers;
  assert.deepEqual([fired.photon_forward.stored,fired.photon_aft.stored],[0,4]);
  const photons=spread.ballisticSalvos.filter(x=>x.mountId===tube.mountId);
  assert.equal(new Set(photons.map(x=>x.id)).size,4);
  assert.ok(photons.every(x=>x.count===1&&x.mode==='normal'));
  send('p1',{type:'ballistic-launch',shipId:'a',orders:[{mountId:'photon_forward',salvos:[{targetId:'b',count:1,mode:'normal'}]}]});
  assert.equal(s.ships.find(x=>x.id==='a').private_state.trial.ballisticLaunchers.photon_forward.stored,3);
  for(const p of ['p1','p2'])send(p,{type:'ew',offensive:{[p==='p1'?'b':'a']:6}});
  for(const p of s.moveOrder)send(p,{type:'movement-done'});
  send('p1',{type:'fire',fire:{shots:[{shipId:'a',targetId:'b',mountId:'phaser_0',gun:1,role:'offensive',mode:'Piercing',order:1}]}});
  send('p2',{type:'fire',fire:{shots:[]}});
  if(s.phase==='fire_resolution'&&!s.journal.some(x=>x.type==='ballistic_attacks_rolled'))send('p2',{type:'defence',ballisticAssignments:[]});
  for(let i=0;i<50&&s.ballisticPending;i++){
   const p=s.ballisticPending;send(p.actorId,{type:'ballistic-choice',attackId:p.attackId,hitIndex:p.hitIndex,value:p.choices[0]});
  }
  const event=s.journal.find(x=>x.type==='ballistic_damage_resolved');
  for(let i=0;s.resolution&&i<100;i++){
   const r=s.resolution,type=r.stage.endsWith('_roll')?'combat-roll':r.stage.endsWith('_result')?'combat-ok':'combat-choice';
   send(r.actorId,{type,stage:r.stage,attackId:r.attack.id,...(type==='combat-choice'?{value:r.candidates[0]}:{})});
  }
  assert.ok(event,JSON.stringify({phase:s.phase,pending:s.ballisticPending,types:s.journal.map(x=>x.type)}));
  assert.equal(event.outcomes[0].trace[0].damageIn,30);
  assert.equal(event.outcomes[0].flashDamage.x,10);
  assert.equal(event.outcomes[0].volleys[0].damage,30);
  assert.equal(s.ships.find(x=>x.id==='b').private_state.trial.condition.damage.tracks.forward_port_thrust.marked,10);
  assert.ok(s.journal.some(x=>x.type==='weapons_fired'&&x.attacks?.some(a=>a.mountId==='phaser_0')),JSON.stringify({phase:s.phase,resolution:s.resolution?.stage,events:s.journal.slice(-6)}));
 }finally{setHullScopeResolver(()=>null);}
});

test('section charts expose each installed system and cover every roll',async()=>{
 const {damageSystemCandidates}=await import('../shared/vorchan-damage.mjs');
 const h=constellationTestHull();setHullScopeResolver(()=>new Map([[h.id,h]]));
 try{
  const reached=new Set();
  for(const [section,chart] of Object.entries(h.hitCharts)){
   let next=1;
   for(const [lo,hi,token] of chart){assert.equal(lo,next);next=hi+1;if(token!=='primary')for(const id of damageSystemCandidates(token,section,h.id))reached.add(id);}
   assert.equal(next,21);
  }
  assert.deepEqual(h.scs.systems.filter(s=>!reached.has(s.id)).map(s=>s.id),[]);
 }finally{setHullScopeResolver(()=>null);}
});

test('sustained phaser retains the piercing targeting requirement and modifier',async()=>{
 const {vorchanTargetingPreview}=await import('../shared/weapon-targeting.mjs');
 const {VORCHAN_LIBRARY_RECORD}=await import('../shared/vorchan-trial-library.mjs');
 const h=constellationTestHull();setHullScopeResolver(()=>new Map([[h.id,h]]));
 try{
  const shooter={id:'a',q:0,r:0,facing:1,libraryId:h.id,hullClass:'heavy_combat'};
  const target={id:'b',q:3,r:0,facing:4,libraryId:VORCHAN_LIBRARY_RECORD.id,hullClass:'heavy_combat'};
  const args={shooter,target,mountId:'phaser_0',attackerOffensiveEW:6};
  const piercing=vorchanTargetingPreview({...args,mode:'Piercing'}),sustained=vorchanTargetingPreview({...args,mode:'Sustained'});
  assert.equal(sustained.breakdown.modeModifier,-4);assert.equal(sustained.breakdown.total,piercing.breakdown.total);
  const noEW=vorchanTargetingPreview({...args,attackerOffensiveEW:0,mode:'Sustained'});
  assert.ok(noEW.blockers.some(x=>x.includes('Piercing requires')));
 }finally{setHullScopeResolver(()=>null);}
});

test('interceptors apply their printed fire control to target classes',async()=>{
 const {guardianAllowsRole}=await import('../shared/guardian-array.mjs');
 const {confederationConstellationCards}=await import('../shared/confederation-weapon-profiles.mjs');
 const {hullProfile}=await import('../shared/hull-registry.mjs');
 const {VORCHAN_LIBRARY_RECORD}=await import('../shared/vorchan-trial-library.mjs');
 const h=constellationTestHull(),medium={...hullProfile(VORCHAN_LIBRARY_RECORD.id),id:'custom-test:medium-target',class:'medium'};
 setHullScopeResolver(()=>new Map([[h.id,h],[medium.id,medium]]));
 try{
  const {interceptor,heavyInterceptor}=confederationConstellationCards();
  const trial={guardianModes:{m:{mode:'offensive'}}},target={kind:'ship',public_state:{libraryId:medium.id}};
  const args={trial,mountId:'m',role:'offensive',target};
  assert.equal(guardianAllowsRole({...args,weapon:interceptor}),false);
  assert.equal(guardianAllowsRole({...args,weapon:heavyInterceptor}),true);
  assert.equal(guardianAllowsRole({...args,weapon:heavyInterceptor,target:{kind:'ship',public_state:{libraryId:VORCHAN_LIBRARY_RECORD.id}}}),false);
 }finally{setHullScopeResolver(()=>null);}
});

test('Constellation spends projection strength before hybrid damage protection',async()=>{
 const {hullProfile}=await import('../shared/hull-registry.mjs');
 const {VORCHAN_LIBRARY_RECORD}=await import('../shared/vorchan-trial-library.mjs');
 const {adjudicateVorchanShipTier}=await import('../shared/vorchan-tier-adjudicator.mjs');
 const h=constellationTestHull();setHullScopeResolver(()=>new Map([[h.id,h]]));
 try{
  const make=(id,lib,q,facing)=>{const hull=hullProfile(lib),trial=projectTrial({libraryId:lib,condition:newCondition(lib),advancedSystems:initialiseAdvancedState(hull),weaponReadiness:initialWeaponHistory(1,lib)},1);return {id,owner_id:id,q,r:0,facing,public_state:{libraryId:lib},private_state:{trial}};};
  const source=make('source',VORCHAN_LIBRARY_RECORD.id,0,1),target=make('target',h.id,3,4);
  const attack={id:'shield-shot',shipId:'source',targetId:'target',mountId:'twin_nose_port',mode:'Standard',order:1,hit:true,blockers:[],breakdown:{shield:{id:'hybrid_0',strength:4}}};
  const result=adjudicateVorchanShipTier({ships:[source,target],attacks:[attack],rollJournal:[{attackId:attack.id,roll:1,locationRoll:10,damageDice:[10]}],turn:1});
  assert.equal(result.complete,true,JSON.stringify(result.pending));
  const state=result.states.target;
  assert.equal(state.regenerativeShields.strength.forward,26);
  // Twin Array rolls 1+4. EM-first would incorrectly charge the projection only 1.
  const small=adjudicateVorchanShipTier({ships:[source,target],attacks:[attack],rollJournal:[{attackId:attack.id,roll:1,locationRoll:10,damageDice:[1]}],turn:1});
  assert.equal(small.complete,true);
  assert.equal(small.states.target.regenerativeShields.strength.forward,31);
  assert.equal(state.tracks.forward_structure.marked,0);
 }finally{setHullScopeResolver(()=>null);}
});

test('Constellation conventional shields apply coverage, criticals and same-hex fighter protection',async()=>{
 const {shieldSelectionForAttack,applyDefensiveCritical}=await import('../shared/advanced-defences.mjs');
 const {absorbShieldVolleys,shieldHitModifier}=await import('../shared/shields.mjs');
 const h=constellationTestHull();setHullScopeResolver(()=>new Map([[h.id,h]]));
 try{
  const t=projectTrial({libraryId:h.id,condition:newCondition(h.id),advancedSystems:initialiseAdvancedState(h)},1);
  const target={id:'target',kind:'ship',q:0,r:0,facing:0,public_state:{libraryId:h.id},private_state:{trial:t}};
  const attacker={id:'attacker',kind:'ship',q:0,r:-3,facing:3};
  const selection=shieldSelectionForAttack({attacker,target,turn:1,hull:h});
  assert.ok(selection.choices.length>0);
  const chosen=shieldSelectionForAttack({attacker,target,turn:1,hull:h,selectedId:selection.choices[0].id});
  assert.equal(shieldHitModifier(chosen),-4);
  assert.deepEqual(absorbShieldVolleys(chosen,[10,8],{mode:'pulse'}).damage,[6,4]);
  assert.deepEqual(absorbShieldVolleys(chosen,[30],{mode:'raking'}).damage,[26]);
  applyDefensiveCritical(t.advancedSystems,chosen.shield.id,'shield',20);
  const damaged=shieldSelectionForAttack({attacker,target,turn:1,hull:h,selectedId:chosen.shield.id});
  assert.equal(shieldHitModifier(damaged),-4);
  assert.deepEqual(absorbShieldVolleys(damaged,[10]).damage,[10]);
  applyDefensiveCritical(t.advancedSystems,chosen.shield.id,'shield',16);
  assert.equal(shieldSelectionForAttack({attacker,target,turn:1,hull:h,selectedId:chosen.shield.id}).shield.strength,3);
  const fighter={...attacker,kind:'fighter-flight',q:0,r:0};
  const fighterSelection=shieldSelectionForAttack({attacker:fighter,target,turn:1,hull:h,range:0});
  assert.equal(fighterSelection.bypassed,false);
  assert.equal(shieldSelectionForAttack({attacker:{...fighter,kind:'shuttle'},target,turn:1,hull:h,range:0}).bypassed,true);
 }finally{setHullScopeResolver(()=>null);}
});

test('Constellation hybrid shield avoids automatic Burst Beam targeting and may absorb a storm strike',async()=>{
 const {replayBurstBeamHit}=await import('../shared/burst-beam-resolution.mjs');
 const {resolveElectromagneticStorms}=await import('../shared/terrain-hazard-events.mjs');
 const {VORCHAN_LIBRARY_RECORD}=await import('../shared/vorchan-trial-library.mjs');
 const h=constellationTestHull();setHullScopeResolver(()=>new Map([[h.id,h]]));
 try{
  const t=projectTrial({libraryId:h.id,condition:newCondition(h.id),advancedSystems:initialiseAdvancedState(h)},1);
  t.powerAllocation={turn:1,deactivated:[],reactorShutdown:false};
  const target={id:'target',owner_id:'p2',kind:'ship',q:5,r:5,facing:0,public_state:{libraryId:h.id},private_state:{trial:t}};
  const source={id:'source',owner_id:'p1',kind:'ship',q:5,r:4,facing:3,public_state:{libraryId:VORCHAN_LIBRARY_RECORD.id}};
  const attack={id:'burst',breakdown:{shield:{id:'hybrid_0',strength:4}}};
  const direct=replayBurstBeamHit({source,target,state:t.condition.damage,attack,turn:1});
  assert.equal(direct.complete,false);assert.equal(direct.pending.kind,'location');
  const chart=direct.pending.chart,structure=h.hitCharts[chart].find(row=>row[2]===chart+'_structure');
  assert.ok(structure);
  const resolved=replayBurstBeamHit({source,target,state:t.condition.damage,attack,turn:1,journal:[{kind:'location',value:structure[0]}]});
  assert.equal(resolved.complete,true);assert.equal(resolved.result.kind,'permanent-power-loss');
  assert.equal(resolved.result.systemId,chart+'_structure');
  const s={turn:1,phase:'power',ships:[target],fighterFlights:[],shuttles:[],journal:[],mapPreset:'standard',scenario:{terrainHazards:[{id:'storm',type:'electromagnetic-storm',hexes:[{q:5,r:5}]}]}};
  resolveElectromagneticStorms(s,()=>1);
  assert.ok(s.journal.some(e=>e.type==='terrain_storm_system_attack'&&e.kind==='storm-shield-absorbed'),JSON.stringify(s.journal));
 }finally{setHullScopeResolver(()=>null);}
});

test('ordinary EM shields retain Burst Beam automatic targeting',async()=>{
 const {replayBurstBeamHit}=await import('../shared/burst-beam-resolution.mjs');
 const {VORCHAN_LIBRARY_RECORD}=await import('../shared/vorchan-trial-library.mjs');
 const h=constellationTestHull();h.scs.systems.find(s=>s.id==='hybrid_0').shieldType='electromagnetic';
 setHullScopeResolver(()=>new Map([[h.id,h]]));
 try{
  const trial=projectTrial({libraryId:h.id,condition:newCondition(h.id),advancedSystems:initialiseAdvancedState(h)},1);
  trial.powerAllocation={turn:1,deactivated:[],reactorShutdown:false};
  const target={id:'t',owner_id:'p2',kind:'ship',q:5,r:5,facing:0,public_state:{libraryId:h.id},private_state:{trial}};
  const source={id:'s',owner_id:'p1',kind:'ship',q:5,r:4,facing:3,public_state:{libraryId:VORCHAN_LIBRARY_RECORD.id}};
  const result=replayBurstBeamHit({source,target,state:trial.condition.damage,attack:{id:'burst',breakdown:{shield:{id:'hybrid_0',strength:4}}},turn:1});
  assert.equal(result.complete,true);assert.equal(result.result.systemId,'hybrid_0');
 }finally{setHullScopeResolver(()=>null);}
});

test('Constellation phaser arms sustained fire with piercing damage',async()=>{
 const {sustainedConfig,initialSustainedState,beginSustainedTurn,endSustainedWithoutShot}=await import('../shared/sustained-fire.mjs');
 const {advancedFireReadiness}=await import('../shared/advanced-fire-resolution.mjs');
 const {rollVorchanDamage}=await import('../shared/vorchan-damage.mjs');
 const h=constellationTestHull();setHullScopeResolver(()=>new Map([[h.id,h]]));
 try{
  const weapon=h.weapons.find(w=>w.id==='confederation-mk-xviii-phaser'),cfg=sustainedConfig({power:9,armingTurns:3,maxTurns:3,damageMode:'standard'});
  let state=initialSustainedState();
  for(let turn=1;turn<=3;turn++){state=beginSustainedTurn(cfg,state,{turn,power:18});if(turn<3)state=endSustainedWithoutShot(state);}
  const trial={advancedSystems:{sustained:{phaser_0:state}}};
  const ready=advancedFireReadiness({weapon,trial,mountId:'phaser_0',turn:3,order:{mode:'Sustained'},conditions:{targetId:'b',inArc:true,lineOfSight:true,movementQualified:true}});
  assert.equal(ready.ready,true);
  const damage=rollVorchanDamage({libraryId:h.id,mountId:'phaser_0',mode:'Sustained',range:1,targetClass:'heavy_combat',dice:[10,10,10]});
  assert.equal(damage.piercing,true);assert.equal(damage.damage,45);
 }finally{setHullScopeResolver(()=>null);}
});

test('sustained piercing continuation retains paid armour by system',async()=>{
 const {applyBeamPart}=await import('../shared/beam-damage.mjs');
 const {initialVorchanDamage}=await import('../shared/vorchan-damage.mjs');
 const {VORCHAN_LIBRARY_RECORD}=await import('../shared/vorchan-trial-library.mjs');
 const state=initialVorchanDamage(VORCHAN_LIBRARY_RECORD.id),base={damage:10,piercing:true,mode:'Sustained',weaponCategory:'molecular',previousArmourPaid:[]};
 const args={state,damage:base,part:{chart:'forward',damage:10},location:{locationRoll:10},incoming:'forward',turn:1,armourPaid:[]};
 const first=applyBeamPart(args);assert.equal(first.trace[0].armour,5);
 const next=applyBeamPart({...args,damage:{...base,previousArmourPaid:['forward_structure']}});
 assert.equal(next.trace[0].armour,0);assert.equal(next.trace[0].marked,10);
});

test('Constellation power funds regeneration and overcharge criticals before generator collapse',async()=>{
 const {prepareShipPower}=await import('../shared/advanced-ship-state.mjs');
 const {criticalChecksForShip,resolveShipCritical,finishCriticalUpkeep}=await import('../shared/ship-condition.mjs');
 const hull=constellationTestHull();
 setHullScopeResolver(()=>new Map([[hull.id,hull]]));
 try{
  const trial=projectTrial({libraryId:hull.id,condition:newCondition(hull.id),advancedSystems:initialiseAdvancedState(hull),weaponReadiness:initialWeaponHistory(1,hull.id)},1);
  trial.condition.damage.regenerativeShields.strength.forward=10;
  const regenerativeOrders={extraRegeneration:{regen_0:9},allocations:{regen_0:{forward:13}}};
  assert.throws(()=>prepareShipPower({hull,trial,turn:1,regenerativeOrders}),/Insufficient reactor power/);
  const plan=prepareShipPower({hull,trial,turn:1,deactivated:['phaser_0'],regenerativeOrders});
  assert.equal(plan.budget.shieldPower,9);
  assert.equal(plan.regenerativeShields.strength.forward,23);
  trial.powerAllocation=plan.allocation;
  trial.advancedSystems=plan.advancedSystems;
  trial.condition.damage.regenerativeShields=plan.regenerativeShields;
  const check=criticalChecksForShip(trial,1).find(c=>c.kind==='regenerative-overcharge');
  assert.equal(check.systemId,'regen_0');
  const damaged=resolveShipCritical(trial,1,check,15).trial;
  assert.equal(damaged.condition.damage.regenerativeShields.losses.regen_0,1);
  damaged.condition.damage.tracks.regen_generator.marked=24;
  const next=finishCriticalUpkeep(damaged,1);
  assert.deepEqual(Object.values(next.condition.damage.regenerativeShields.strength),[0,0,0,0]);
 }finally{setHullScopeResolver(()=>null);}
});

test('Constellation powers and resolves three successive sustained piercing volleys then cools down',async()=>{
 const {prepareShipPower,finishAdvancedPowerTurn}=await import('../shared/advanced-ship-state.mjs');
 const {advancedFireReadiness,commitAdvancedFire,sustainedDamage}=await import('../shared/advanced-fire-resolution.mjs');
 const {rollVorchanDamage}=await import('../shared/vorchan-damage.mjs');
 const hull=constellationTestHull(),weapon=hull.weapons.find(w=>w.sustainedPiercing),mountId='phaser_0';
 setHullScopeResolver(()=>new Map([[hull.id,hull]]));
 try{
  let trial={libraryId:hull.id,condition:newCondition(hull.id),advancedSystems:initialiseAdvancedState(hull),weaponReadiness:initialWeaponHistory(1,hull.id)};
  const conditions={targetId:'b',inArc:true,lineOfSight:true,movementQualified:true};
  for(let turn=1;turn<=6;turn++){
   const plan=prepareShipPower({hull,trial,turn,deactivated:turn===6?[]:['phaser_1'],doubleArm:turn<=3?[mountId]:[]});
   trial.advancedSystems=plan.advancedSystems;trial.powerAllocation=plan.allocation;
   trial.condition.damage.regenerativeShields=plan.regenerativeShields;
   if(turn===6){
    assert.ok(plan.allocation.deactivated.includes(mountId));
    assert.equal(trial.advancedSystems.sustained[mountId].active,null);
    break;
   }
   assert.equal(plan.budget.sustainedPower,9);
   if(turn>=3){
    const args={weapon,trial,mountId,turn,order:{mode:'Sustained'},conditions};
    const ready=advancedFireReadiness(args);
    assert.equal(ready.ready,true);assert.equal(ready.automaticHit,turn>3);
    const raw=rollVorchanDamage({libraryId:hull.id,mountId,mode:'Sustained',range:1,targetClass:'heavy_combat',dice:[5,5,5]});
    const damage=sustainedDamage({weapon,trial,mountId,targetId:'b',damage:raw,shield:{id:'shield',strength:4}});
    assert.equal(damage.piercing,true);
    assert.equal(damage.damage,turn===3?26:30);
    assert.deepEqual(damage.previousArmourPaid,turn===3?[]:['engine']);
    commitAdvancedFire(trial,{weapon,mountId,mode:'Sustained',targetId:'b',conditions,hit:true,damage,trace:[{systemId:'engine',armour:2}]});
   }
   trial=structuredClone(finishAdvancedPowerTurn(trial,turn));
  }
 }finally{setHullScopeResolver(()=>null);}
});

test('both Constellation interceptors roll separate damage dice per pulse and respect mode changes',async()=>{
 const {shipDamageDice}=await import('../shared/ship-damage-dice.mjs');
 const {buildPulseDamage}=await import('../shared/advanced-fire-resolution.mjs');
 const {guardianAllowsRole,guardianPowerMode}=await import('../shared/guardian-array.mjs');
 const h=constellationTestHull();
 for(const weapon of h.weapons.filter(w=>w.confederationInterceptor)){
  const mountId=h.weaponMounts.find(m=>m.weaponId===weapon.id).id;
  const trial={guardianModes:{[mountId]:guardianPowerMode({},1,'offensive',mountId,weapon)}};
  const args={trial,weapon,mountId,target:{kind:'fighter-flight'}};
  assert.ok(guardianAllowsRole({...args,role:'offensive'}));
  assert.equal(guardianAllowsRole({...args,role:'defensive'}),false);
  const attack={mode:'Pulse',targetNumber:20,roll:1};
  const journal=shipDamageDice(weapon,attack,n=>n);
  const damage=buildPulseDamage({weapon,targetNumber:20,attackRoll:1,...journal,shield:{strength:4,id:'s'}});
  assert.deepEqual(damage.pulseVolleys,Array(weapon.heavyInterceptor?6:4).fill(weapon.heavyInterceptor?20:18));
  trial.guardianModes[mountId]=guardianPowerMode(trial,2,'defensive',mountId,weapon);
  assert.equal(guardianAllowsRole({...args,role:'defensive'}),weapon.heavyInterceptor);
  trial.guardianModes[mountId]=guardianPowerMode(trial,3,'defensive',mountId,weapon);
  assert.ok(guardianAllowsRole({...args,role:'defensive'}));
 }
});

test('Constellation SCS markers follow damage and a lost bow transfers to primary',async()=>{
 const {applyVorchanStandardVolley}=await import('../shared/vorchan-damage.mjs');
 const {scsDamageMarkers}=await import('../shared/scs-markers.mjs');
 const h=constellationTestHull();setHullScopeResolver(()=>new Map([[h.id,h]]));
 try{
  const state=newCondition(h.id).damage;
  const volley={state,damage:5,incoming:'forward',locationRoll:19,primaryRoll:9,turn:1};
  const hit=applyVorchanStandardVolley(volley);
  assert.equal(hit.state.tracks.tractor.marked,2);
  assert.deepEqual(scsDamageMarkers(hit.state,h.id).map(b=>b.id),['tractor:1','tractor:2']);
  const jump=applyVorchanStandardVolley({...volley,damage:6,primaryRoll:14});
  assert.equal(jump.state.tracks.jump_aft_centre.marked,1);
  state.tracks.forward_structure.marked=60;
  state.sectionsLost=['forward'];
  const transferred=applyVorchanStandardVolley({...volley,locationRoll:6,primaryRoll:1});
  assert.equal(transferred.state.tracks.primary_structure.marked,2);
 }finally{setHullScopeResolver(()=>null);}
});
