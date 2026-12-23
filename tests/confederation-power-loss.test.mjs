import test from 'node:test';
import assert from 'node:assert/strict';
import {applyPermanentPowerLoss} from '../shared/permanent-power-loss.mjs';
import {newCondition,effectiveCondition} from '../shared/ship-condition.mjs';
import {shockReactorCapacityForHull} from '../shared/advanced-ship-state.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {VORCHAN_LIBRARY_RECORD as base} from '../shared/vorchan-trial-library.mjs';
test('permanent loss persists across turns and drains the shared power pool',()=>{
 const hull=hullProfile(base.id),capacity=shockReactorCapacityForHull(hull);
 const initial={libraryId:base.id,condition:newCondition(base.id)};
 const first=applyPermanentPowerLoss(initial,{amount:2,capacity});
 assert.equal(effectiveCondition(first,1).reactorLoss,2);
 assert.equal(effectiveCondition(first,2).reactorLoss,2);
 assert.equal(effectiveCondition(initial,1).reactorLoss,0);
 const drained=applyPermanentPowerLoss(first,{amount:capacity+1,capacity});
 assert.equal(drained.condition.damage.permanentPowerLoss,capacity);
 assert.equal(effectiveCondition(drained,2).powerOff,true);
 assert.throws(()=>applyPermanentPowerLoss(first,{amount:-1,capacity}),RangeError);
});

test('ionic damage follows actual penetrated tracks and leaves nacelles disabled',async()=>{
 const {setHullScopeResolver}=await import('../shared/hull-registry.mjs');
 const {applyVorchanStandardVolley}=await import('../shared/vorchan-damage.mjs');
 const id='custom-test:ionic-power-routing',h=structuredClone(hullProfile(base.id));
 h.id=id;
 h.scs.systems.push({id:'warp_a',kind:'warp-engine',section:'forward',verified:true,boxes:8,armour:0,powerRequired:0});
 h.warpDrive={verified:true,delay:3,engineIds:['warp_a']};
 setHullScopeResolver(()=>new Map([[id,h]]));
 try{
  const initial=newCondition(id).damage;
  const engine=applyVorchanStandardVolley({state:initial,damage:3,incoming:'forward',locationRoll:1,turn:1,ionicProfile:'capital-ionic-lascannon',linkedLocation:{section:'forward',token:'warp_a',systemId:'warp_a'}});
  assert.equal(engine.state.tracks.warp_a.marked,3);
  assert.equal(engine.state.warpDrive.engines.warp_a.disabled,true);
  assert.equal(initial.warpDrive.engines.warp_a.disabled,false);
  const structure=h.scs.systems.find(s=>s.kind==='structure'&&s.section==='forward');
  const hit=applyVorchanStandardVolley({state:engine.state,damage:structure.armour+6,incoming:'forward',locationRoll:1,turn:1,ionicProfile:'capital-ionic-lascannon',linkedLocation:{section:'forward',token:'forward_structure',systemId:structure.id}});
  assert.equal(hit.state.permanentPowerLoss,2);
  const trial={libraryId:id,condition:{...newCondition(id),damage:hit.state}};
  assert.equal(effectiveCondition(trial,2).reactorLoss,2);
  const noPenetration=applyVorchanStandardVolley({state:hit.state,damage:0,incoming:'forward',locationRoll:1,turn:2,ionicProfile:'capital-ionic-lascannon',linkedLocation:{section:'forward',token:'forward_structure',systemId:structure.id}});
  assert.equal(noPenetration.state.permanentPowerLoss,2);
 }finally{setHullScopeResolver(()=>null);}
});

test('ionic variants use their own divisors and reject unreviewed profiles',async()=>{
 const {applyIonicPowerAndNacelleHit}=await import('../shared/permanent-power-loss.mjs');
 const state={tracks:{structure:{marked:12}}},systems=[{id:'structure',kind:'structure'}],trace=[{systemId:'structure',marked:12}];
 for(const [profile,expected] of [['fighter-ionic-lascannon',2],['ionic-interceptor',2],['capital-ionic-lascannon',4]]){
  const next=applyIonicPowerAndNacelleHit(state,{profile,trace,systems,capacity:30,turn:1});
  assert.equal(next.permanentPowerLoss,expected);
 }
 assert.throws(()=>applyIonicPowerAndNacelleHit(state,{profile:'generic-ion',trace,systems,capacity:30,turn:1}),/Unreviewed/);
});

test('ship-fire replay carries the weapon profile into actual structure damage',async()=>{
 const {setHullScopeResolver}=await import('../shared/hull-registry.mjs');
 const {projectTrial}=await import('../shared/ship-condition.mjs');
 const {initialiseAdvancedState}=await import('../shared/advanced-ship-state.mjs');
 const {initialWeaponHistory}=await import('../shared/weapon-resolution.mjs');
 const {adjudicateVorchanShipTier}=await import('../shared/vorchan-tier-adjudicator.mjs');
 const id='custom-test:ionic-attacker',h=structuredClone(hullProfile(base.id));h.id=id;
 const mount=h.weaponMounts.find(m=>m.id==='twin_nose_port');
 h.weapons.find(w=>w.id===mount.weaponId).confederationIonicProfile='capital-ionic-lascannon';
 setHullScopeResolver(()=>new Map([[id,h]]));
 try{
  const make=(shipId,libraryId,q,facing)=>{
   const hull=hullProfile(libraryId),trial={libraryId,condition:newCondition(libraryId),advancedSystems:initialiseAdvancedState(hull),weaponReadiness:initialWeaponHistory(1,libraryId)};
   return {id:shipId,owner_id:shipId,q,r:0,facing,public_state:{libraryId},private_state:{trial:projectTrial(trial,1)}};
  };
  const source=make('source',id,0,1),target=make('target',base.id,2,4);
  const attack={id:'test-shot',shipId:'source',targetId:'target',mountId:'twin_nose_port',mode:'Standard',order:1,hit:true,blockers:[]};
  const r=adjudicateVorchanShipTier({ships:[source,target],attacks:[attack],rollJournal:[{attackId:attack.id,roll:1,locationRoll:10,damageDice:[9]}],turn:1});
  assert.equal(r.complete,true,JSON.stringify(r.pending));
  const actual=r.outcomes[0].trace.find(t=>t.systemId==='forward_structure').marked;
  assert.ok(actual>0);
  assert.equal(r.states.target.permanentPowerLoss,Math.max(1,Math.floor(actual/3)));
 }finally{setHullScopeResolver(()=>null);}
});

test('ionic system shutdown reaches power projection and survives into later turns',async()=>{
 const {applyVorchanStandardVolley}=await import('../shared/vorchan-damage.mjs');
 const {projectTrial}=await import('../shared/ship-condition.mjs');
 const {initialWeaponHistory}=await import('../shared/weapon-resolution.mjs');
 const hull=hullProfile(base.id),initial={libraryId:base.id,condition:newCondition(base.id),weaponReadiness:initialWeaponHistory(1,base.id)};
 const system=hull.scs.systems.find(s=>s.id==='twin_nose_port');
 const hit=applyVorchanStandardVolley({state:initial.condition.damage,damage:system.armour+1,incoming:'forward',locationRoll:4,turn:1,ionicProfile:'capital-ionic-lascannon',linkedLocation:{section:'forward',token:'twin_array',systemId:system.id}});
 initial.condition.damage=hit.state;
 const trial=projectTrial(initial,1),condition=effectiveCondition(trial,2);
 assert.ok(condition.burstPower.forced.includes(system.id));
 assert.equal(condition.burstPower.brownout,hull.weapons.find(w=>w.id===hull.weaponMounts.find(m=>m.id===system.id).weaponId).powerRequired);
 assert.equal(trial.weaponReadiness[system.id][1].lastActivatedTurn,2);
 assert.equal(trial.weaponReadiness[system.id][1].lastFiredTurn,1);
 assert.equal(effectiveCondition(trial,3).burstPower.forced.includes(system.id),true);
 const delayed=projectTrial(initial,3);
 assert.equal(delayed.weaponReadiness[system.id][1].lastFiredTurn,1);
 assert.equal(delayed.ionicChargeReset[system.id],1);
 const repaired=structuredClone(trial);repaired.condition.damage.tracks[system.id].marked=0;
 const restored=projectTrial(repaired,3);
 assert.equal(restored.condition.damage.ionicShutdown[system.id],undefined);
 assert.equal(effectiveCondition(restored,3).burstPower?.forced.includes(system.id)??false,false);
});

test('ionic critical bonuses stack only on non-powered systems during the hit turn',async()=>{
 const {applyIonicPowerAndNacelleHit}=await import('../shared/permanent-power-loss.mjs');
 const {ionicCriticalModifier}=await import('../shared/burst-beam-rules.mjs');
 const state={tracks:{command:{marked:1}},criticalCandidates:['command']},systems=[{id:'command',kind:'command'}],trace=[{systemId:'command',marked:1}];
 const a=applyIonicPowerAndNacelleHit(state,{profile:'capital-ionic-lascannon',trace,systems,capacity:30,turn:1});
 const b=applyIonicPowerAndNacelleHit(a,{profile:'fighter-ionic-lascannon',trace,systems,capacity:30,turn:1});
 const trial={condition:{damage:b}};
 assert.equal(ionicCriticalModifier(trial,1,'command'),11);
 assert.equal(ionicCriticalModifier(trial,2,'command'),0);
});

test('ionic rockets remove power once for each damaging structure volley',async()=>{
 const {applyIonicPowerAndNacelleHit}=await import('../shared/permanent-power-loss.mjs');
 const state={tracks:{f:{marked:1},p:{marked:1},w:{marked:1}}},systems=[{id:'f',kind:'structure',section:'forward'},{id:'p',kind:'structure',section:'primary'},{id:'w',kind:'weapon'}];
 const hit=trace=>applyIonicPowerAndNacelleHit(state,{profile:'ionic-rocket-pod',trace,systems,systemPower:{w:5},capacity:20,turn:1});
 assert.equal(hit([{systemId:'f',marked:1}]).permanentPowerLoss,2);
 assert.equal(hit([{systemId:'p',marked:1}]).permanentPowerLoss,3);
 assert.equal(hit([{systemId:'f',marked:1},{systemId:'p',marked:1}]).permanentPowerLoss,3);
 const weapon=hit([{systemId:'w',marked:1}]);assert.equal(weapon.permanentPowerLoss,0);assert.equal(weapon.ionicShutdown,undefined);
});

test('ionic rocket critical uses 2D10+2 without ordinary damage modifiers',async()=>{
 const {resolveShipCritical}=await import('../shared/ship-condition.mjs');
 const trial={libraryId:base.id,condition:newCondition(base.id)};
 trial.condition.damage.tracks.twin_nose_port.marked=5;
 const noEffect=resolveShipCritical(trial,1,{systemId:'twin_nose_port',kind:'ionic-rocket'},10);
 assert.equal(noEffect.result.total,12);
 assert.equal(noEffect.result.modifierBreakdown.ionicRocket,2);
 assert.equal(noEffect.trial.condition.effects.weapons.twin_nose_port.rangeLoss,0);
 const range=resolveShipCritical(trial,1,{systemId:'twin_nose_port',kind:'ionic-rocket'},12);
 assert.equal(range.result.total,14);
 assert.equal(range.trial.condition.effects.weapons.twin_nose_port.rangeLoss,1);
 trial.condition.damage.ionicCriticals={turn:1,systems:{twin_nose_port:6}};
 assert.equal(resolveShipCritical(trial,1,{systemId:'twin_nose_port',kind:'ionic-rocket'},10).result.total,18);
 assert.throws(()=>resolveShipCritical(trial,1,{systemId:'twin_nose_port',kind:'ionic-rocket'},1),/Invalid critical die/);
});

test('ionic rocket ballistic impact routes the reviewed structure effect once',async()=>{
 const {advanceBallisticShipAttack}=await import('../shared/ballistic-ship-impact.mjs');
 const state=newCondition(base.id).damage;
 const attack={salvo:{id:'rocket',sourceId:'source',targetId:'target',ownerId:'p1',weaponId:'confederation-ionic-rocket-pod'},preview:{origin:{id:'source',q:0,r:1},targetGeometry:{id:'target',q:0,r:0,facing:1},direction:'forward',incoming:{relative:0},defenderId:'p2'},result:{hits:1},volleys:[{damage:15,locationRoll:10,primaryRoll:null}]};
 const result=advanceBallisticShipAttack(attack,state,{turn:1,standardDamageOrigin:'ordinary'});
 assert.equal(result.complete,true);
 assert.ok(result.trace.some(t=>t.systemId==='forward_structure'&&t.marked>0));
 assert.equal(result.state.permanentPowerLoss,2);
 assert.equal(state.permanentPowerLoss,undefined);
});

test('ionic rocket ballistic replay immediately applies its separate recorded critical',async()=>{
 const {advanceBallisticShipAttack}=await import('../shared/ballistic-ship-impact.mjs');
 const trial={libraryId:base.id,condition:newCondition(base.id)},state=trial.condition.damage;
 const attack={salvo:{id:'rocket-critical',sourceId:'source',targetId:'target',ownerId:'p1',weaponId:'confederation-ionic-rocket-pod',count:1},preview:{origin:{id:'source',q:0,r:1},targetGeometry:{id:'target',q:0,r:0,facing:1},direction:'forward',incoming:{relative:0},defenderId:'p2'},result:{hits:1},volleys:[{damage:4,locationRoll:6,primaryRoll:null,rocketCriticalDice:[6,6]}]};
 const noDice=()=>{throw Error('Recorded critical dice must be reused');};
 const pending=advanceBallisticShipAttack(attack,state,{turn:1,die:noDice,targetTrial:trial});
 assert.equal(pending.pending.choiceType,'system');
 const hit=advanceBallisticShipAttack(pending.attack,state,{turn:1,die:noDice,targetTrial:trial,choices:{0:{systemChoice:'twin_nose_port'}}});
 assert.equal(hit.complete,true);assert.equal(hit.state.tracks.twin_nose_port.marked,1);
 const critical=hit.trace.find(x=>x.kind==='ionic-rocket-critical');
 assert.equal(critical.total,14);assert.deepEqual(critical.dice,[6,6]);
 assert.equal(hit.targetTrial.condition.effects.weapons.twin_nose_port.rangeLoss,1);
 assert.equal(trial.condition.effects.weapons.twin_nose_port,undefined);
});

test('ionic rocket critical survives authoritative ballistic tier replay',async()=>{
 const {initialiseBattle}=await import('../shared/battle-initialisation.mjs');
 const {newVorchanTrialState}=await import('../shared/vorchan-trial-library.mjs');
 const {resolveBallisticShipTier,chooseBallisticDamage}=await import('../shared/ballistic-ship-tier.mjs');
 const row=(id,owner,q,r,facing)=>({id,owner_id:owner,q,r,facing,speed:0,private_state:{trial:newVorchanTrialState(id,owner,q,r,facing)}});
 const s=initialiseBattle([row('source','p1',0,1,0),row('target','p2',0,0,1)],[{user_id:'p1'},{user_id:'p2'}],'standard');
 const source=s.ships.find(x=>x.id==='source'),target=s.ships.find(x=>x.id==='target'),trial=target.private_state.trial;
 const salvo={id:'rocket-tier',sourceId:'source',targetId:'target',ownerId:'p1',weaponId:'confederation-ionic-rocket-pod',count:1,turn:1};
 const attack={salvo,preview:{origin:{id:'source',q:0,r:1},targetGeometry:{id:'target',q:0,r:0,facing:1},direction:'forward',incoming:{relative:0},defenderId:'p2'},result:{hits:1},volleys:[{damage:4,locationRoll:6,primaryRoll:null,rocketCriticalDice:[6,6]}]};
 s.ballisticSalvos=[salvo];s.defences=[];s.declarations=[];
 s.ballisticTier={attacks:[attack],choices:{},baseSectionInitial:{},initial:Object.fromEntries(s.ships.map(x=>[x.id,structuredClone(x.private_state.trial.condition.damage)])),initialTrials:Object.fromEntries(s.ships.map(x=>[x.id,structuredClone(x.private_state.trial)])),targets:{}};
 const noDice=()=>{throw Error('Recorded dice must be reused');};
 assert.equal(resolveBallisticShipTier(s,[source,target],noDice),false);
 const p=s.ballisticPending;assert.equal(p.choiceType,'system');
 chooseBallisticDamage(s,'p2',{attackId:p.attackId,hitIndex:p.hitIndex,value:'twin_nose_port'});
 assert.equal(resolveBallisticShipTier(s,[source,target],noDice),true);
 assert.equal(target.private_state.trial.condition.effects.weapons.twin_nose_port.rangeLoss,1);
 assert.equal(target.private_state.trial.condition.damage.tracks.twin_nose_port.marked,1);
 assert.ok(s.journal.some(e=>e.type==='ballistic_damage_resolved'&&e.outcomes.some(o=>o.trace.some(x=>x.kind==='ionic-rocket-critical'&&x.total===14))));
});

test('ionic rocket pods retain finite ammunition and launch once per turn',async()=>{
 const {ballisticProfile}=await import('../shared/weapons/confederation-ionic-rocket-pod.mjs');
 const {newBallisticLauncher,updateBallisticPower,commitBallisticLaunch}=await import('../shared/ballistic-weapons.mjs');
 const source={id:'s',owner_id:'p1',q:0,r:0},target={id:'t',owner_id:'p2',q:1,r:0};
 const initial=newBallisticLauncher({profile:ballisticProfile});
 const args={profile:ballisticProfile,turn:1,source,mountId:'pod',targets:[target],geometry:()=>({arcAllowed:true,losClear:true,jammed:false})};
 const result=commitBallisticLaunch({...args,state:initial,orders:[{targetId:'t',count:1,mode:'normal'}]});
 assert.equal(result.state.stored,3);
 const offline=updateBallisticPower(result.state,{turn:2,powered:false,profile:ballisticProfile});
 assert.equal(offline.stored,3);
 assert.equal(updateBallisticPower(offline,{turn:3,powered:true,profile:ballisticProfile}).stored,3);
 assert.throws(()=>commitBallisticLaunch({...args,state:initial,orders:[{targetId:'t',count:2,mode:'saturation'}]}),/rate of fire/);
});

test('EM missile structure loss uses a checked d10 and causes no physical damage',async()=>{
 const {applyEmMissileStructureLoss}=await import('../shared/permanent-power-loss.mjs');
 const hull=hullProfile(base.id),capacity=shockReactorCapacityForHull(hull),trial={libraryId:base.id,condition:newCondition(base.id)};
 const next=applyEmMissileStructureLoss(trial,{systemId:'forward_structure',hull,roll:7,capacity});
 assert.equal(next.condition.damage.permanentPowerLoss,7);
 assert.equal(next.condition.damage.tracks.forward_structure.marked,0);
 assert.equal(trial.condition.damage.permanentPowerLoss,undefined);
 for(const roll of [0,11])assert.throws(()=>applyEmMissileStructureLoss(trial,{systemId:'forward_structure',hull,roll,capacity}),RangeError);
 assert.throws(()=>applyEmMissileStructureLoss(trial,{systemId:'reactor',hull,roll:1,capacity}),RangeError);
});

test('EM missile shutdown persists for battle without physical damage or ionic repair recovery',async()=>{
 const {applyEmMissileSystemHit}=await import('../shared/permanent-power-loss.mjs');
 const {fixedSystemPower}=await import('../shared/advanced-ship-state.mjs');
 const {projectTrial}=await import('../shared/ship-condition.mjs');
 const {initialWeaponHistory}=await import('../shared/weapon-resolution.mjs');
 const hull=hullProfile(base.id),power=fixedSystemPower(hull),id='twin_nose_port';
 const trial={libraryId:base.id,condition:newCondition(base.id),weaponReadiness:initialWeaponHistory(1,base.id)};
 const hit=applyEmMissileSystemHit(trial,{systemId:id,hull,turn:2,systemPower:power});
 assert.equal(hit.condition.damage.tracks[id].marked,0);
 const projected=projectTrial(hit,2);
 assert.equal(projected.weaponReadiness[id][1].lastFiredTurn,2);
 assert.ok(effectiveCondition(projected,2).burstPower.forced.includes(id));
 assert.ok(effectiveCondition(projectTrial(projected,6),6).burstPower.forced.includes(id));
 assert.equal(projected.condition.damage.emMissileShutdown[id].power,power[id]);
 assert.equal(trial.condition.damage.emMissileShutdown,undefined);
 const reactor=hull.scs.systems.find(s=>s.kind==='reactor');
 const disabled=applyEmMissileSystemHit(trial,{systemId:reactor.id,hull,turn:2,systemPower:power});
 assert.equal(effectiveCondition(disabled,2).powerOff,true);
 assert.equal(effectiveCondition(disabled,5).shipDestroyed,false);
 assert.throws(()=>applyEmMissileSystemHit(trial,{systemId:'forward_structure',hull,turn:2,systemPower:power}),/Invalid/);
});

test('EM missile disables a verified warp nacelle for the battle without physical damage',async()=>{
 const {setHullScopeResolver}=await import('../shared/hull-registry.mjs');
 const {applyEmMissileSystemHit}=await import('../shared/permanent-power-loss.mjs');
 const {projectTrial}=await import('../shared/ship-condition.mjs');
 const id='custom-test:em-warp',h=structuredClone(hullProfile(base.id));h.id=id;
 h.scs.systems.push({id:'warp_a',kind:'warp-engine',section:'aft',verified:true,boxes:8,armour:0,powerRequired:0});
 h.warpDrive={verified:true,delay:3,engineIds:['warp_a']};
 setHullScopeResolver(()=>new Map([[id,h]]));
 try{
  const trial={libraryId:id,condition:newCondition(id)};
  const hit=applyEmMissileSystemHit(trial,{hull:h,systemId:'warp_a',turn:1,systemPower:{warp_a:0}});
  assert.equal(hit.condition.damage.tracks.warp_a.marked,0);
  assert.equal(projectTrial(hit,4).condition.damage.warpDrive.engines.warp_a.disabled,true);
 }finally{setHullScopeResolver(()=>null);}
});

test('EM shutdown of one command system leaves an available backup',async()=>{
 const {availableCommandSystems}=await import('../shared/command-systems.mjs');
 const hull=structuredClone(hullProfile(base.id)),command=hull.scs.systems.find(s=>s.kind==='command');
 hull.scs.systems.push({...command,id:'backup_command'});
 const trial={condition:newCondition(base.id)};
 trial.condition.damage.tracks.backup_command={marked:0};
 trial.condition.damage.emMissileShutdown={[command.id]:{turn:1,power:0}};
 assert.deepEqual(availableCommandSystems(hull,trial).map(s=>s.id),['backup_command']);
});

test('EM missile is stopped by active shields or applies the chosen unshielded hit',async()=>{
 const {resolveEmMissileImpact}=await import('../shared/permanent-power-loss.mjs');
 const {fixedSystemPower}=await import('../shared/advanced-ship-state.mjs');
 const hull=hullProfile(base.id),trial={libraryId:base.id,condition:newCondition(base.id)},systemPower=fixedSystemPower(hull),capacity=shockReactorCapacityForHull(hull);
 for(const shieldType of ['em','gravitic','confederation-em-gravitic']){
  const result=resolveEmMissileImpact(trial,{hull,turn:1,shield:{id:'shield',shieldType,strength:3}});
  assert.equal(result.effect.kind,'shielded');
  assert.deepEqual(result.trial,trial);
 }
 const regen=structuredClone(trial);regen.condition.damage.regenerativeShields={covered:{forward:true},strength:{forward:4}};
 assert.equal(resolveEmMissileImpact(regen,{hull,turn:1,regenerativeFacing:'forward'}).effect.kind,'shielded');
 assert.throws(()=>resolveEmMissileImpact(regen,{hull,turn:1}),/facing/);
 regen.condition.damage.regenerativeShields.strength.forward=0;
 const loss=resolveEmMissileImpact(regen,{hull,turn:1,regenerativeFacing:'forward',systemId:'forward_structure',structureRoll:7,capacity});
 assert.equal(loss.trial.condition.damage.permanentPowerLoss,7);
 assert.equal(loss.trial.condition.damage.tracks.forward_structure.marked,0);
 const hit=resolveEmMissileImpact(trial,{hull,turn:1,shield:{strength:3,absorptionDisabled:true},systemId:'twin_nose_port',systemPower});
 assert.equal(hit.effect.kind,'shutdown');
 assert.ok(effectiveCondition(hit.trial,4).burstPower.forced.includes('twin_nose_port'));
});

test('EM missile ballistic replay stops at shields and replays unshielded structure loss',async()=>{
 const {advanceBallisticShipAttack}=await import('../shared/ballistic-ship-impact.mjs');
 const {newBallisticLauncher}=await import('../shared/ballistic-weapons.mjs');
 const {ballisticProfile}=await import('../shared/weapons/confederation-em-missile.mjs');
 const state=newCondition(base.id).damage;
 const attack={salvo:{id:'em',sourceId:'source',targetId:'target',ownerId:'p1',weaponId:ballisticProfile.id,count:1},preview:{origin:{id:'source',q:0,r:1},targetGeometry:{id:'target',q:0,r:0,facing:1},direction:'forward',incoming:{relative:0},defenderId:'p2',shield:{id:'hybrid',shieldType:'confederation-em-gravitic',strength:3}},result:{hits:1},volleys:[]};
 const noDice=()=>{throw Error('Shielded missile must not roll a hit location');};
 const blocked=advanceBallisticShipAttack(attack,state,{turn:1,die:noDice});
 assert.equal(blocked.complete,true);assert.equal(blocked.trace[0].kind,'shielded');
 assert.deepEqual(blocked.state,state);
 attack.preview.shield=null;attack.volleys=[{damage:0,locationRoll:10,primaryRoll:null,structureRoll:7}];
 const hit=advanceBallisticShipAttack(attack,state,{turn:1,die:noDice});
 assert.equal(hit.complete,true);assert.equal(hit.state.permanentPowerLoss,7);
 assert.equal(hit.state.tracks.forward_structure.marked,0);
 assert.equal(advanceBallisticShipAttack(hit.attack,state,{turn:1,die:noDice}).state.permanentPowerLoss,7);
 attack.volleys=[{damage:0,locationRoll:6,primaryRoll:null}];
 const pending=advanceBallisticShipAttack(attack,state,{turn:1,die:noDice});
 assert.equal(pending.pending.choiceType,'system');
 const picked=advanceBallisticShipAttack(pending.attack,state,{turn:1,die:noDice,choices:{0:{systemChoice:'twin_nose_port'}}});
 assert.equal(picked.complete,true);assert.equal(picked.state.tracks.twin_nose_port.marked,0);
 assert.equal(picked.state.emMissileShutdown.twin_nose_port.turn,1);
 assert.throws(()=>newBallisticLauncher({profile:ballisticProfile}),/Projectile-only/);
});

test('EM missile launcher requires a reviewed mount-specific stock and rate',async()=>{
 const {ballisticMountProfile,initialiseBallisticLaunchers}=await import('../shared/ballistic-battle.mjs');
 const {newBallisticLauncher,updateBallisticPower,commitBallisticLaunch}=await import('../shared/ballistic-weapons.mjs');
 const mount={id:'em_mount',weaponId:'confederation-em-missile'};
 assert.throws(()=>newBallisticLauncher({profile:ballisticMountProfile(mount)}),/Projectile-only/);
 const profile=ballisticMountProfile({...mount,emMissileLauncher:{verified:true,capacity:3,maximumShotsPerTurn:1}});
 const hull=structuredClone(hullProfile(base.id));hull.weaponMounts.push({...mount,emMissileLauncher:{verified:true,capacity:3,maximumShotsPerTurn:1}});
 assert.equal(initialiseBallisticLaunchers(hull).em_mount.stored,3);
 const initial=newBallisticLauncher({profile});assert.equal(initial.stored,3);
 const source={id:'s',owner_id:'a',q:0,r:0},target={id:'t',owner_id:'b',q:1,r:0};
 const fired=commitBallisticLaunch({state:initial,profile,turn:1,source,mountId:mount.id,targets:[target],orders:[{targetId:'t',count:1,mode:'normal'}],geometry:()=>({arcAllowed:true,losClear:true,jammed:false})});
 assert.equal(fired.state.stored,2);assert.equal(fired.salvos[0].weaponId,'confederation-em-missile');
 const offline=updateBallisticPower(fired.state,{turn:2,powered:false,profile});
 assert.equal(updateBallisticPower(offline,{turn:3,powered:true,profile}).stored,2);
});

test('EM fighter impacts queue separate non-physical dropout checks and respect shields',async()=>{
 const {newSentriFlight}=await import('../shared/centauri-combat-data.mjs');
 const {advanceBallisticCraftAttack}=await import('../shared/ballistic-craft-impact.mjs');
 const {resolveEmMissileFighterDropouts}=await import('../shared/confederation-em-fighter.mjs');
 const flight={...newSentriFlight(1),id:'f',kind:'fighter-flight',owner_id:'p2',status:'deployed'};
 const attack={salvo:{id:'em',sourceId:'s',targetId:'f',ownerId:'p1',weaponId:'confederation-em-missile',count:1,mode:'normal',turn:1},preview:{direction:'forward',defenderId:'p2'},result:{hits:1},volleys:[]};
 const noDice=()=>{throw Error('Fighter impact must not roll physical damage');};
 const blocked=advanceBallisticCraftAttack({...attack,preview:{...attack.preview,shield:{strength:2}}},flight,flight,{die:noDice,turn:3});
 assert.equal(blocked.trace[0].kind,'shielded');assert.deepEqual(blocked.state,flight);
 const hit=advanceBallisticCraftAttack(attack,flight,flight,{die:noDice,turn:3});
 assert.equal(hit.state.fighters[0].damage,0);assert.equal(hit.state.fighters[0].emMissileChecks[0].turn,3);
 const resolved=resolveEmMissileFighterDropouts([hit.state],3,()=>6);
 assert.equal(resolved.events[0].modifier,5);assert.equal(resolved.events[0].droppedOut,true);
 assert.equal(resolved.flights[0].status,'dropped-out');
 assert.equal(resolveEmMissileFighterDropouts(resolved.flights,3,noDice).events.length,0);
});

test('ionic hits reset jump recharge once and make a shut-down jump engine unavailable',async()=>{
 const {applyVorchanStandardVolley}=await import('../shared/vorchan-damage.mjs');
 const {projectTrial}=await import('../shared/ship-condition.mjs');
 const {jumpAvailability}=await import('../shared/jump-operations.mjs');
 const {crewQuality,crewJumpDelay}=await import('../shared/crew-rules.mjs');
 const hull=hullProfile(base.id),engine=hull.scs.systems.find(s=>s.kind==='jump-engine');
 const trial={libraryId:base.id,condition:newCondition(base.id),jump:{readyTurn:1,extraRechargePoints:2,extraRechargeTurn:1}};
 const result=applyVorchanStandardVolley({state:trial.condition.damage,damage:engine.armour+1,incoming:'aft',locationRoll:1,turn:2,ionicProfile:'capital-ionic-lascannon',linkedLocation:{section:'aft',token:engine.id,systemId:engine.id}});
 trial.condition.damage=result.state;
 const projected=projectTrial(trial,2),expected=2+crewJumpDelay(hull.jumpDelay,crewQuality(hull));
 assert.equal(projected.jump.readyTurn,expected);
 assert.equal(projected.jump.extraRechargePoints,undefined);
 const availability=jumpAvailability({turn:expected,jumpPoints:[]},{id:'target',private_state:{trial:projected}});
 assert.ok(availability.reasons.includes('Jump Engine Unpowered'));
 const replay=projectTrial(projected,expected);
 assert.equal(replay.jump.readyTurn,expected);
 assert.equal(trial.jump.readyTurn,1);
 const longer=structuredClone(trial);longer.jump.readyTurn=expected+10;
 assert.equal(projectTrial(longer,2).jump.readyTurn,expected+10);
 const ordinary=applyVorchanStandardVolley({state:newCondition(base.id).damage,damage:engine.armour+1,incoming:'aft',locationRoll:1,turn:2,linkedLocation:{section:'aft',token:engine.id,systemId:engine.id}});
 assert.equal(ordinary.state.ionicJumpResetTurn,undefined);
});
