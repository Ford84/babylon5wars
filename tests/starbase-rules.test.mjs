import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isStarbase,baseSections,validateStarbaseLayout,systemDamageCapacity,weightedDamageMarkers,baseBearingSections,chooseBaseSection,basePiercingSections,baseCalledShot,baseReactorCritical,basePowerNetwork,destroyBaseSection,reconcileBaseReactorDestruction,validateBaseDeployment,rotateStarbase,stableStarbase,baseBallisticLaunchRange,baseSectionPowerDemand,baseSensorStrength} from '../shared/starbase-rules.mjs';
import {setClientBattleHulls,hullProfile} from '../shared/hull-registry.mjs';
import {shipWeapon} from '../shared/weapon-catalog.mjs';
import {generalSystemPower,prepareShipPower,passivePowerChoices} from '../shared/advanced-ship-state.mjs';
import {initialVorchanDamage,applyVorchanStandardVolley,applyFlashSystem,vorchanPostTurnStructureLoss} from '../shared/vorchan-damage.mjs';
import {newCondition,effectiveCondition,resolveShipCritical} from '../shared/ship-condition.mjs';
import {scsDamageMarkers} from '../shared/scs-markers.mjs';
import {beamPlan} from '../shared/beam-damage.mjs';
import {targetFireControlIndex} from '../shared/weapon-targeting.mjs';
const source=key=>JSON.parse(readFileSync('ship-imports-pending/narn-'+key+'-v2-2e-sf/ship.json','utf8'));
const makeHull=key=>{const h=source(key);return {...h,id:'custom-test:starbase-'+key,weapons:h.weapons.map(w=>shipWeapon(w.id,w.mounts))};};
const bases=[makeHull('jadul'),makeHull('jastat')];
setClientBattleHulls(bases);
const by=(h,id)=>h.scs.systems.find(s=>s.id===id);
for(const [h,physical,points,sides,reactors,mounts,primary] of [[bases[0],671,878,3,4,21,130],[bases[1],1160,1448,5,6,47,150]])test(h.name+': exact physical geometry and weighted capacities',()=>{
 assert.equal(validateStarbaseLayout(h),true);
 assert.equal(h.scs.systems.reduce((n,s)=>n+s.boxes,0),physical);
 assert.equal(h.scs.systems.reduce((n,s)=>n+systemDamageCapacity(h,s),0),points);
 assert.equal(baseSections(h).length,sides+1);assert.equal(h.scs.systems.filter(s=>s.kind==='reactor').length,reactors);assert.equal(h.weaponMounts.length,mounts);
 const st=by(h,'primary_structure');assert.equal(systemDamageCapacity(h,st),primary);
 for(let damage=0;damage<=primary;damage++){const marks=weightedDamageMarkers(h,st,damage);assert.equal(marks.reduce((n,b)=>n+b.markedDamagePoints,0),damage);assert.equal(new Set(marks.map(b=>b.id)).size,marks.length);assert.ok(marks.every(b=>st.damageBoxes.some(c=>c.id===b.id)&&b.markedDamagePoints<=b.damageCapacity));}
 const one={...st,boxes:1,damageBoxes:[st.damageBoxes.find(b=>weightedDamageMarkers(h,st,10)[0].id===b.id)]};
 const mini=structuredClone(h);mini.sourceMechanics.find(m=>m.id==='base-megabox-damage').printedData.megaboxIdsBySystem[st.id]=[one.damageBoxes[0].id];
 assert.deepEqual(weightedDamageMarkers(mini,one,9).map(b=>[b.markedDamagePoints,b.damageCapacity]),[[9,10]]);
 assert.equal(hullProfile(h.id).id,h.id);
 const raw=source(h===bases[0]?'jadul':'jastat'),registered=hullProfile(raw.id);
 if(activationManifest.enabled.includes(raw.id)){
  assert.ok(registered?.selectable&&registered?.automaticCombatReady,'Source-reviewed base must be available');
  assert.deepEqual(registered.scs,raw.scs);
  assert.deepEqual(registered.weaponMounts,raw.weaponMounts);
  assert.equal(registered.activationEvidence?.sourceSha256,raw.source.sha256);
 }else assert.equal(registered,null,'Unreviewed pending production hull cannot activate');
});
test('Three and five sided base choices, independent attackers and piercing',()=>{
 const [a,b]=bases;
 assert.deepEqual(baseBearingSections(a,0),['forward']);
 assert.deepEqual(baseBearingSections(a,60),['forward','starboard']);
 assert.deepEqual(baseBearingSections(b,0),['forward','forward_port','forward_starboard']);
 const input={hull:b,bearing:0,attackerId:'one',targetId:'base',turn:1};
 assert.equal(chooseBaseSection(input).requiresChoice,true);
 const first=chooseBaseSection({...input,selection:'forward_port'});
 assert.equal(chooseBaseSection({...input,ledger:first.ledger}).section,'forward_port');
 assert.throws(()=>chooseBaseSection({...input,ledger:first.ledger,selection:'forward'}),/same base section/);
 assert.equal(chooseBaseSection({...input,attackerId:'two',ledger:first.ledger,selection:'forward'}).section,'forward');
 assert.equal(chooseBaseSection({...input,turn:2,ledger:first.ledger,selection:'forward_starboard'}).section,'forward_starboard');
 assert.deepEqual(new Set(basePiercingSections(a,'forward').choices),new Set(['port','starboard']));
 assert.deepEqual(new Set(basePiercingSections(b,'forward').choices),new Set(['aft_port','aft_starboard']));
 assert.deepEqual(basePiercingSections(b,'forward','aft_port').sections,['forward','primary','aft_port']);
 assert.deepEqual(beamPlan({piercing:true,damage:11},b.id,'forward','forward',['forward','primary'],'aft_port'),[{chart:'forward',damage:4},{chart:'primary',damage:4},{chart:'aft_port',damage:3}]);
 assert.equal(baseCalledShot(b,0,'forward').hitModifier,-8);assert.equal(baseCalledShot(b,0,'forward','forward_reactor').hitModifier,-16);
 assert.throws(()=>baseCalledShot(b,0,'aft_port'),/does not face/);
 assert.throws(()=>baseCalledShot(b,0,'forward','aft_port_reactor'),/not in selected/);
});
test('Four sided layout selects the exact opposing section',()=>{
 const h={sourceMechanics:[{id:'base-section-arcs',printedData:{sections:{forward:{arcStart:315,arcEnd:45},right:{arcStart:45,arcEnd:135},aft:{arcStart:135,arcEnd:225},left:{arcStart:225,arcEnd:315},primary:{arcStart:0,arcEnd:360}}}}]};
 assert.deepEqual(basePiercingSections(h,'forward').sections,['forward','primary','aft']);
});
for(const h of bases)test(h.name+': standard and Flash damage use weighted primary and side capacities',()=>{
 const s=initialVorchanDamage(h.id),st=by(h,'forward_structure'),cap=systemDamageCapacity(h,st);
 const roll=h.hitCharts.forward.find(row=>row[2]==='section_structure')[0];
 const hit=applyVorchanStandardVolley({state:s,incoming:'forward',forcedChart:'forward',locationRoll:roll,damage:st.boxes+st.armour+1});
 assert.equal(hit.requiresChoice,false);assert.equal(hit.state.tracks[st.id].marked,st.boxes+1);assert.ok(!hit.state.destroyedSections.includes('forward'));assert.equal(effectiveCondition({libraryId:h.id,condition:{...newCondition(h.id),damage:hit.state}},1).destroyedSystems.includes(st.id),false);
 const markers=scsDamageMarkers(hit.state,h.id).filter(b=>b.systemId===st.id);assert.equal(markers.reduce((n,b)=>n+b.markedDamagePoints,0),st.boxes+1);
 const next=applyFlashSystem({state:hit.state,systemId:st.id,damage:cap-st.boxes-1+st.armour});
 assert.equal(next.state.tracks[st.id].marked,cap);assert.ok(next.state.destroyedSections.includes('forward'));assert.equal(next.state.shipDestroyed,false);
 const lost=vorchanPostTurnStructureLoss(next.state);assert.ok(h.scs.systems.filter(x=>x.section==='forward').every(x=>lost.tracks[x.id].marked===systemDamageCapacity(h,x)));
 const sideExplosion=destroyBaseSection(h,s,'forward');assert.equal(sideExplosion.shipDestroyed,false);assert.equal(sideExplosion.tracks.primary_structure.marked,0);
 const dead=structuredClone(s);dead.tracks.forward_reactor.marked=by(h,'forward_reactor').boxes;
 const local=reconcileBaseReactorDestruction(h,dead);assert.ok(local.destroyedSections.includes('forward'));assert.equal(local.shipDestroyed,false);assert.equal(local.tracks.reactor.marked,0);
 assert.equal(destroyBaseSection(h,s,'primary').shipDestroyed,true);
 const p=by(h,'primary_structure'),near=structuredClone(s);near.tracks.primary_structure.marked=systemDamageCapacity(h,p)-1;
 const finish=applyFlashSystem({state:near,systemId:p.id,damage:p.armour+1});assert.equal(finish.state.shipDestroyed,true);
});
for(const h of bases)test(h.name+': independent criticals, pooling and isolated section deficits',()=>{
 const t={libraryId:h.id,condition:newCondition(h.id)};
 t.condition.damage.tracks.forward_reactor.marked=9;
 const crit=baseReactorCritical({hull:h,systemId:'forward_reactor',roll:20,marked:9});
 assert.equal(crit.damageModifier,4);assert.equal(crit.total,24);assert.equal(crit.powerLoss,8);assert.ok(crit.isolated);
 const c=resolveShipCritical(t,1,{systemId:'forward_reactor',kind:'damage'},20);
 assert.equal(c.result.modifier,4);assert.equal(c.trial.condition.effects.baseReactors.forward_reactor.powerLoss,8);assert.equal(c.trial.condition.effects.reactorLoss,0);
 const systemPower=generalSystemPower(h),damage=initialVorchanDamage(h.id),mount=h.weaponMounts.find(m=>m.section==='forward'&&systemPower[m.id]>=2),other=h.weaponMounts.find(m=>m.section!=='forward'&&systemPower[m.id]>=2);
 assert.ok(mount&&other);assert.equal(basePowerNetwork({hull:h,systemPower,damage}).valid,true);
 const pooled=basePowerNetwork({hull:h,systemPower,damage,deactivated:[mount.id],extraDemand:{primary:2}});assert.equal(pooled.valid,true);
 const isolated=basePowerNetwork({hull:h,systemPower,damage,reactors:{forward_reactor:{isolated:true}},deactivated:[mount.id],extraDemand:{primary:2}});assert.equal(isolated.valid,false);assert.equal(isolated.shortage,2);
 const damaged=basePowerNetwork({hull:h,systemPower,damage,reactors:{forward_reactor:{powerLoss:2}},deactivated:[other.id]});assert.equal(damaged.shortage,2);
 const local=basePowerNetwork({hull:h,systemPower,damage,reactors:{forward_reactor:{powerLoss:2}},deactivated:[mount.id]});assert.equal(local.valid,true);
});
test('Stable bases differ from orbital satellites and enormous mobile units',()=>{
 const h=bases[0];assert.equal(isStarbase({class:'enormous'}),false);assert.equal(isStarbase({class:'osat'}),false);
 assert.equal(stableStarbase(h,{}),true);assert.equal(stableStarbase(h,{stable:false}),false);
 assert.throws(()=>validateBaseDeployment(h,1,'fixed'),/speed zero/);
 const start={q:4,r:8,facing:5,speed:0,baseRotation:'clockwise'},one=rotateStarbase(h,start,1);
 assert.equal(one.facing,0);assert.equal(one.q,start.q);assert.equal(one.r,start.r);assert.deepEqual(rotateStarbase(h,one,1),one);assert.equal(rotateStarbase(h,one,2).facing,1);
 assert.equal(rotateStarbase(h,{...start,baseRotation:'anticlockwise'},1).facing,4);
 assert.equal(rotateStarbase(h,{...start,baseRotation:'fixed'},1).facing,5);
 const missile={maximumLaunchRange:20,maximumTravelRange:60};assert.equal(baseBallisticLaunchRange(h,{},missile),60);assert.equal(baseBallisticLaunchRange(h,{stable:false},missile),20);
 assert.equal(targetFireControlIndex('enormous'),targetFireControlIndex('capital'));
});

test('Server power budget rejects cross-section borrowing from a damaged local reactor',()=>{
 const h=bases[1],t={libraryId:h.id,condition:newCondition(h.id)};t.condition.effects.baseReactors={forward_reactor:{powerLoss:2,isolated:true}};
 const power=generalSystemPower(h),local=h.weaponMounts.find(m=>m.section==='forward'&&power[m.id]>=2),other=h.weaponMounts.find(m=>m.section!=='forward'&&power[m.id]>=2);
 const preparedArgs={hull:h,trial:t,turn:1};
 assert.throws(()=>prepareShipPower({...preparedArgs,deactivated:[other.id]}),/section reactor power/);
 const plan=passivePowerChoices(h,t,1);assert.equal(plan.shutdown,false);assert.ok(plan.deactivated.some(id=>by(h,id).section==='forward'));
 assert.equal(prepareShipPower({...preparedArgs,deactivated:[local.id]}).allocation.baseNetwork.valid,true);
 assert.deepEqual(baseSectionPowerDemand(h,{ewPower:3,doubleMountPower:{[local.id]:power[local.id]}}),{primary:3,forward:power[local.id]});
 assert.equal(baseSensorStrength(h,t),16);t.condition.effects.baseSensorLoss={sensors:2};assert.equal(baseSensorStrength(h,t),14);assert.equal(baseSensorStrength(h,t,['sensors']),8);assert.equal(baseSensorStrength(h,t,[],['sensors_2']),6);
});

import {VORCHAN_LIBRARY_RECORD as LIB} from '../shared/vorchan-trial-library.mjs';
import {initialWeaponHistory,resolveVorchanShipFire,attackId} from '../shared/weapon-resolution.mjs';
import {validateFireDeclaration} from '../shared/fire-orders.mjs';
import {baseCalledShotOptions,verifyBaseCalledShot,vorchanTargetingPreview,facingDirections} from '../shared/weapon-targeting.mjs';
import {baseCalledSystemLocation} from '../shared/starbase-rules.mjs';
import {beginGuidedCombat,advanceGuidedCombat} from '../shared/guided-combat.mjs';
import {adjudicateVorchanShipTier} from '../shared/vorchan-tier-adjudicator.mjs';
import {replayFlashAttack} from '../shared/flash-damage.mjs';
import {advanceBallisticShipAttack} from '../shared/ballistic-ship-impact.mjs';
import {advanceFighterShipTier} from '../shared/fighter-ship-tier.mjs';
import {energyMineDamagePlan} from '../shared/narn-mine-rules.mjs';
import ENERGY_MINE from '../shared/weapons/energy-mine.mjs';
function combatFixture(){
 const h=bases[1],turn=3;
 const unit=(id,hull,q,r,facing,owner)=>({id,label:id,owner_id:owner,q,r,facing,speed:0,public_state:{libraryId:hull.id},private_state:{trial:{libraryId:hull.id,condition:newCondition(hull.id),weaponReadiness:initialWeaponHistory(1,hull.id),powerAllocation:{turn,deactivated:[],reactorShutdown:false},ewAllocation:{turn,defensive:0,offensive:id==='a'?{b:8}:{}}}}});
 const source=unit('a',hullProfile(LIB.id),6,4,3,'p1'),target=unit('b',h,5,5,0,'p2');
 const mountId='twin_nose_port',weapon=hullProfile(LIB.id).weapons.find(w=>w.id===hullProfile(LIB.id).weaponMounts.find(m=>m.id===mountId).weaponId);
 const system=h.scs.systems.find(s=>s.kind==='weapon'&&s.section==='forward');
 const shot={shipId:source.id,targetId:target.id,mountId,gun:1,role:'offensive',mode:'Standard',order:1};
 return {h,turn,source,target,mountId,weapon,system,shot};
}
test('Base called shots: verified declaration and exact to-hit penalty, not arbitrary client geometry',()=>{
 const {h,turn,source,target,mountId,weapon,system,shot}=combatFixture();
 const opts=baseCalledShotOptions({shooter:source,target,weapon,mode:'Standard'});
 assert.ok(opts.some(o=>o.section==='forward'&&o.systemId===null&&o.hitModifier===-8));
 assert.ok(opts.some(o=>o.section==='forward'&&o.systemId===system.id&&o.hitModifier===-16));
 assert.ok(!opts.some(o=>o.section==='aft_port'||o.systemId==='forward_structure'));
 const valid=calledShot=>validateFireDeclaration({playerId:'p1',ships:[source,target],turn,fire:{shots:[{...shot,calledShot}]}});
 for(const calledShot of [{section:'aft_port'},{section:'forward',systemId:'aft_port_reactor'},{section:'forward',systemId:'forward_structure'},{section:'forward',hitModifier:0}])assert.throws(()=>valid(calledShot),/Called shot|Invalid base called shot/);
 assert.throws(()=>verifyBaseCalledShot({shooter:source,target,weapon,mode:'Piercing',calledShot:{section:'forward'}}),/standard damage/);
 const args={shooter:{...source,libraryId:LIB.id,hullClass:hullProfile(LIB.id).class},target:{...target,libraryId:h.id,hullClass:h.class},mountId,mode:'Standard',attackerOffensiveEW:8,turn};
 const normal=vorchanTargetingPreview(args),section=vorchanTargetingPreview({...args,calledShot:{section:'forward'}}),specific=vorchanTargetingPreview({...args,calledShot:{section:'forward',systemId:system.id}});
 assert.equal(normal.hitOnD20AtOrBelow-section.hitOnD20AtOrBelow,8);
 assert.equal(normal.hitOnD20AtOrBelow-specific.hitOnD20AtOrBelow,16);
 assert.equal(specific.breakdown.calledShot,-16);
 const declaration=valid({section:'forward',systemId:system.id});
 const attack=resolveVorchanShipFire({turn,ships:[source,target],declarations:[{playerId:'p1',fire:declaration}],defences:[],rolls:[{attackId:attackId(shot),roll:1}],terrainVerified:true}).results[0];
 assert.deepEqual(attack.calledShot,{section:'forward',systemId:system.id});assert.equal(attack.breakdown.calledShot,-16);
});
test('Guided called system damage skips location roll and deterministic replay matches',()=>{
 const {h,turn,source,target,system,shot}=combatFixture();
 const order={...shot,calledShot:{section:'forward',systemId:system.id}};
 const s={turn,phase:'fire_resolution',declarations:[{playerId:'p1',fire:{shots:[order]}}],defences:[],journal:[]};
 assert.equal(beginGuidedCombat(s,[source,target]),true);
 const step=(type,die)=>advanceGuidedCombat(s,s.resolution.actorId,{type,stage:s.resolution.stage,attackId:s.resolution.attack.id},die);
 step('combat-roll',()=>1);assert.equal(s.resolution.attack.hit,true);
 step('combat-ok',()=>{throw Error('No location roll for called system');});
 assert.equal(s.resolution.stage,'damage_roll');assert.equal(s.resolution.selected,system.id);
 step('combat-roll',()=>10);assert.equal(s.resolution.stage,'damage_result');assert.ok(s.resolution.states.b.tracks[system.id].marked>0);
 assert.equal(s.dice[0].locationRoll,undefined);const damage=s.resolution.states.b;
 const replay=adjudicateVorchanShipTier({turn,ships:[source,target],attacks:s.attacks,rollJournal:s.dice,defenderChoices:s.choices});
 assert.equal(replay.complete,true);assert.deepEqual(replay.states.b,damage);
 const dead=initialVorchanDamage(h.id);dead.tracks[system.id].marked=systemDamageCapacity(h,system);
 assert.equal(baseCalledSystemLocation(h,dead,order.calledShot),null);
 assert.ok(baseCalledSystemLocation(h,initialVorchanDamage(h.id),order.calledShot));
 const roll=h.hitCharts.forward.find(x=>x[2]==='section_structure')[0];
 const result=applyVorchanStandardVolley({state:dead,attacker:source,target,incoming:'forward',locationRoll:roll,sideChoice:order.calledShot.section,damage:10});
 assert.equal(result.requiresChoice,false);assert.ok(result.state.tracks.forward_structure.marked>0);
});
test('Flash replay asks defender for physical JaStat side, marks weighted capacity and never invents a chart',()=>{
 const {h,turn,source,target,mountId}=combatFixture();
 const st=by(h,'forward_port_structure'),roll=h.hitCharts.forward_port.find(x=>x[2]==='section_structure')[0];
 const state=initialVorchanDamage(h.id);state.tracks[st.id].marked=st.boxes;
 const states={a:initialVorchanDamage(LIB.id),b:state},attack={id:'area',shipId:'a',targetId:'b',mountId};
 const args={units:[source,target],states,attack,weapon:ENERGY_MINE,turn,areaPlan:[{targetId:'b',damage:20,directionFrom:{q:source.q,r:source.r}}]};
 const pending=replayFlashAttack(args);assert.equal(pending.pending.type,'section');assert.deepEqual(pending.pending.choices,['forward','forward_port','forward_starboard']);
 const journal=[{type:'section',targetId:'b',value:'forward_port'}];
 const next=replayFlashAttack({...args,journal});assert.equal(next.pending.type,'location');assert.equal(next.pending.chart,'forward_port');
 const end=replayFlashAttack({...args,journal:[...journal,{type:'location',targetId:'b',value:roll}]});
 assert.equal(end.complete,true);assert.equal(end.states.b.tracks[st.id].marked,st.boxes+20-st.armour);assert.equal(end.states.b.shipDestroyed,false);
 const lost=structuredClone(state);lost.tracks[st.id].marked=systemDamageCapacity(h,st)-1;
 assert.ok(applyFlashSystem({state:lost,systemId:st.id,damage:st.armour+1}).state.destroyedSections.includes('forward_port'));
 const mine={stage:'complete',impact:{hex:{q:target.q,r:target.r}},origin:{q:source.q,r:source.r},damageLoss:1};
 const plan=energyMineDamagePlan(mine,[{...target,enormous:true}]);assert.ok(Number.isSafeInteger(plan[0].damage));
});
test('Ballistic repeated hits and fighter flight groups preserve one defender choice on the five-sided base',()=>{
 const {h,turn,source,target}=combatFixture(),incoming=facingDirections(source,target);
 const st=by(h,'forward_port_structure'),roll=h.hitCharts.forward_port.find(x=>x[2]==='section_structure')[0];
 const state=initialVorchanDamage(h.id),preview={origin:source,targetGeometry:target,incoming,direction:incoming.direction,defenderId:target.owner_id};
 const attack={salvo:{id:'salvo',ownerId:'p1',sourceId:'a',targetId:'b'},preview,result:{hits:2},volleys:[{damage:10,locationRoll:roll,primaryRoll:null},{damage:10,locationRoll:roll,primaryRoll:null}]};
 const pending=advanceBallisticShipAttack(attack,state);assert.equal(pending.pending.choiceType,'hitChart');assert.ok(pending.pending.choices.includes('forward_port'));
 const chosen=advanceBallisticShipAttack(pending.attack,state,{choices:{0:{sideChoice:'forward_port'}}});assert.equal(chosen.complete,true);assert.equal(chosen.attack.baseSection,'forward_port');assert.equal(chosen.state.tracks[st.id].marked,2*(10-st.armour));
 const fpreview={weapon:{guns:1},direction:incoming.direction,incoming,hitGeometry:{attacker:source,target}};
 const fAttack={attackerId:'flight',targetId:'b',defenderId:'p2',attackId:'fighter-attack',preview:fpreview,shots:[{volleys:[{locationRoll:roll,primaryRoll:null,damage:10}]},{volleys:[{locationRoll:roll,primaryRoll:null,damage:10}]}]};
 const tier={attacks:[fAttack],attackIndex:0,groupIndex:0};
 const first=advanceFighterShipTier(tier,{b:state});assert.ok(first.pending.choices.includes('forward_port'));
 const second=advanceFighterShipTier(first.tier,first.states,{sideChoice:'forward_port'});assert.equal(second.pending,null);assert.equal(second.states.b.tracks[st.id].marked,2*(10-st.armour));
});

import {enormousBlockingHexes,lineOfSight} from '../shared/weapon-targeting.mjs';
import {enormousEWOptions,commitEnormousEW} from '../shared/enormous-ew.mjs';
import {collisionAttemptModifier,collisionRammingFactor,collisionDamage,noteEnormousEntry,startEnormousCollisions,advanceEnormousCollision} from '../shared/enormous-collision.mjs';
test('Enormous unit blocks fire and permits only a legal preserved EW redirect',()=>{
 const {source,target,turn,shot}=combatFixture();
 const behind={...structuredClone(source),id:'behind',label:'Behind Base',owner_id:'p2',q:4,r:6};
 source.private_state.trial.ewAllocation.offensive={behind:6,b:2};
 const units=[source,target,behind],s={ships:units,turn,phase:'enormous_ew',locks:{},journal:[],elintDisruptions:[{targetId:'a',removed:{behind:2,b:1}}]};
 assert.deepEqual(enormousBlockingHexes(units).map(u=>u.unitId),['b']);
 assert.equal(lineOfSight({shooter:source,target:behind,units}).blockedBy.unitId,'b');
 assert.equal(lineOfSight({shooter:source,target,units}).clear,true);
 assert.throws(()=>validateFireDeclaration({playerId:'p1',ships:units,turn,fire:{shots:[{...shot,targetId:'behind'}]}}),/Line of sight/);
 const options=enormousEWOptions(s,'p1');assert.equal(options.length,1);assert.equal(options[0].points,6);assert.equal(options[0].to,'b');
 assert.throws(()=>commitEnormousEW(s,'p1',[{shipId:'a',from:'behind',to:'invented'}]),/intervening/);
 commitEnormousEW(s,'p1',[{shipId:'a',from:'behind',to:'b'}]);
 assert.deepEqual(source.private_state.trial.ewAllocation.offensive,{b:8});
 assert.deepEqual(s.elintDisruptions[0].removed,{b:3});assert.equal(s.locks.p1,true);
 target.private_state.trial.condition.damage.shipDestroyed=true;
 assert.equal(lineOfSight({shooter:source,target:behind,units}).clear,true);
});
function contactFixture(){
 const {source,target,turn}=combatFixture();
 source.speed=2;target.speed=0;
 const s={turn,phase:'movement',ships:[source,target],shuttles:[],fighterFlights:[],journal:[],unitMoveOrder:['a']};
 const before=structuredClone(source),after={...source,q:target.q,r:target.r};
 noteEnormousEntry(s,before,after);Object.assign(source,after);
 return {s,source,target,before};
}
test('Entering an enormous hex creates a compulsory check, even after continuing through it',()=>{
 const {s,source,target}=contactFixture();
 assert.equal(s.collisionEntries.length,1);assert.equal(s.collisionEntries[0].deferred,false);
 const before=structuredClone(source),after={...source,q:4,r:6};
 noteEnormousEntry(s,before,after);Object.assign(source,after);
 assert.equal(collisionAttemptModifier(source,target),11);
 assert.equal(startEnormousCollisions(s),true);assert.equal(s.collisionPending.stage,'attempt');
 const p=s.collisionPending,command={type:'collision-action',id:p.id,stage:p.stage};
 assert.throws(()=>advanceEnormousCollision(s,'p2',command,()=>1),/current compulsory collision/);
 assert.equal(advanceEnormousCollision(s,'p1',command,()=>1),true);
 assert.equal(s.collisionResolvedTurn,s.turn);
 assert.equal(s.journal.find(e=>e.type==='enormous_collision_resolved').trace[0].hit,false);
 assert.deepEqual(source.private_state.trial.condition.damage,initialVorchanDamage(LIB.id));
});
test('Compulsory successful ram uses source ramming factors, weighted raking damage and defender choices',()=>{
 const {s,source,target}=contactFixture();
 assert.equal(collisionRammingFactor(source),hullProfile(LIB.id).rammingFactor);
 assert.equal(collisionRammingFactor(target),bases[1].rammingFactor);
 assert.deepEqual(collisionDamage(1,0,20,40),{roll:1,modifier:0,total:1,fraction:.25,attackerDamage:10,targetDamage:5});
 assert.equal(collisionDamage(7,0,20,40).fraction,.5);assert.equal(collisionDamage(13,0,20,40).fraction,.75);assert.equal(collisionDamage(17,0,20,40).fraction,1);
 assert.equal(startEnormousCollisions(s),true);
 for(let i=0;s.collisionPending&&i<200;i++){
  const p=s.collisionPending,command={type:'collision-action',id:p.id,stage:p.stage,...(p.choices.length?{value:p.choices[0]}:{})};
  advanceEnormousCollision(s,p.actorId,command,()=>p.stage==='attempt'?20:1);
 }
 assert.equal(s.collisionPending,null);
 const result=s.journal.find(e=>e.type==='enormous_collision_resolved');assert.ok(result.trace.some(x=>x.hit&&x.attackerDamage>0&&x.targetDamage>0));
 assert.ok(result.trace.some(x=>x.targetId==='a'&&x.systemId));assert.ok(result.trace.some(x=>x.targetId==='b'&&x.systemId));
});
test('Enormous mover defers smaller-unit contact and cancels it if the smaller unit leaves',()=>{
 const {source,target,turn}=combatFixture(),s={turn,ships:[source,target],journal:[],unitMoveOrder:['b','a']};
 const old=structuredClone(target),moved={...target,q:source.q,r:source.r,speed:1};
 noteEnormousEntry(s,old,moved);Object.assign(target,moved);
 assert.equal(s.collisionEntries[0].deferred,true);
 const oldSmall=structuredClone(source),newSmall={...source,q:7,r:3};
 noteEnormousEntry(s,oldSmall,newSmall);Object.assign(source,newSmall);
 assert.equal(s.collisionEntries[0].cancelled,true);assert.equal(startEnormousCollisions(s),false);
});
test('Two enormous units automatically collide without an attempt roll',()=>{
 const {target,turn}=combatFixture(),other=structuredClone(target);other.id='other';other.owner_id='p1';other.q=6;other.r=4;other.speed=1;other.facing=3;
 const s={turn,ships:[other,target],journal:[],unitMoveOrder:['other']};
 const moved={...other,q:target.q,r:target.r};noteEnormousEntry(s,other,moved);Object.assign(other,moved);
 assert.equal(s.collisionEntries[0].automatic,true);
 assert.equal(startEnormousCollisions(s),true);assert.equal(s.collisionPending.stage,'severity');
});

test('Cross-tier section ledger retains eligible choices and only separates genuinely different bearings',()=>{
 const {h,turn,source,target,mountId}=combatFixture();
 const selected=chooseBaseSection({hull:h,bearing:0,attackerId:'a',targetId:'b',turn,selection:'forward_port'});
 const input={hull:h,bearing:0,attackerId:'a',targetId:'b',turn,ledger:selected.ledger,allowDifferentBearing:true};
 assert.equal(chooseBaseSection(input).section,'forward_port');
 assert.throws(()=>chooseBaseSection({...input,selection:'forward'}),/same base section/);
 const reverse=chooseBaseSection({...input,bearing:180});assert.ok(reverse.requiresChoice||reverse.section!=='forward_port');
 const args={units:[source,target],states:{a:initialVorchanDamage(LIB.id),b:initialVorchanDamage(h.id)},attack:{id:'mine',shipId:'a',targetId:'b',mountId},weapon:ENERGY_MINE,turn,areaPlan:[{targetId:'b',damage:20,directionFrom:{q:source.q,r:source.r}}],baseSectionLedger:selected.ledger};
 const pending=replayFlashAttack(args);assert.equal(pending.pending.type,'location');assert.equal(pending.pending.chart,'forward_port');
 const roll=h.hitCharts.forward_port.find(x=>x[2]==='section_structure')[0];
 const resolved=replayFlashAttack({...args,journal:[{type:'location',targetId:'b',value:roll}]});
 assert.equal(resolved.complete,true);assert.deepEqual(resolved.baseSectionLedger,selected.ledger);
 const incoming=facingDirections(source,target),attack={salvo:{id:'same',ownerId:'p1',sourceId:'a',targetId:'b',turn},preview:{origin:source,targetGeometry:target,incoming,direction:incoming.direction,defenderId:target.owner_id},result:{hits:1},volleys:[{damage:10,locationRoll:roll,primaryRoll:null}]};
 const r=advanceBallisticShipAttack(attack,resolved.states.b,{baseSectionLedger:resolved.baseSectionLedger,turn});assert.equal(r.complete,true);assert.equal(r.attack.baseSection,'forward_port');
 assert.deepEqual(r.baseSectionLedger,selected.ledger);
});

import {createBattle,executeBattle,requiredActors,battleView} from '../shared/automated-battle.mjs';
import {runPassiveActions} from '../shared/battle-passive.mjs';
import {activeSmallCraft} from '../shared/small-craft-state.mjs';
import {weaponReadiness} from '../shared/weapon-readiness.mjs';
import {ballisticProfile} from '../shared/ballistic-battle.mjs';
import {defensiveOnly} from '../shared/interception-policy.mjs';
function defaultBattleAction(s,actor){
 let command;
 const units=x=>[...x.ships,...activeSmallCraft(x)].map(u=>({...u,sameHexPrevious:x.approaches?.[u.id]??{}}));
 const view=battleView(s,actor);
 runPassiveActions({...s,passivePlayerId:actor},undefined,{requiredActors:x=>command?[]:requiredActors(x),attackShips:units,ccewEligible:x=>x.ships.filter(ship=>view.closeCombatOptions.some(o=>o.shipId===ship.id)),executeCommand:(x,who,action)=>{command=action;return {...x,journal:[]};}});
 assert.ok(command,'No default for '+s.phase);return command;
}
for(const h of bases)test(h.name+': actual guided stationary battle with pre-fire collision and compulsory rotation',()=>{
 const enemy=hullProfile(LIB.id),players=[{user_id:'p1'},{user_id:'p2'}],rows=[
 {id:'base',label:h.name,owner_id:'p1',q:14,r:13,facing:0,speed:0,private_state:{trial:{libraryId:h.id,shipDataRevision:h.dataRevision,fighterFlights:{},baseRotation:'clockwise'}}},
 {id:'enemy',label:'Vorchan',owner_id:'p2',q:15,r:12,facing:3,speed:2,private_state:{trial:{libraryId:enemy.id,shipDataRevision:enemy.dataRevision,fighterFlights:{}}}}
 ];
 let s=createBattle(rows,players,'standard',{operations:true,combatFlow:'guided',initialDie:()=>2});
 const events=[],phases=new Set();let shots=0,steps=0;
 const die=(n,ctx)=>n===20?1:Math.min(n,2);
 while(s.status==='active'&&s.turn<3&&steps++<800){
  const actor=requiredActors(s)[0];assert.ok(actor,'No actor in '+s.phase);
  phases.add(s.phase);let action=defaultBattleAction(s,actor);
  if(s.phase==='fire_commit'&&actor==='p1'&&s.turn===1){
   const ship=s.ships.find(u=>u.id==='base'),target=s.ships.find(u=>u.id==='enemy'),units=s.ships.map(u=>({...u,sameHexPrevious:s.approaches[u.id]??{}}));
   for(const m of h.weaponMounts){
    const w=h.weapons.find(w=>w.id===m.weaponId);
    if(!w||ballisticProfile(w.id)||defensiveOnly(w)||!w.modes.includes('Standard')||w.firingOptions.length!==1||!weaponReadiness({trial:ship.private_state.trial,mountId:m.id,gun:1,turn:s.turn,mode:'Standard'}).ready)continue;
    const shot={shipId:ship.id,targetId:target.id,mountId:m.id,gun:1,role:'offensive',mode:'Standard',order:1};
    try{validateFireDeclaration({playerId:actor,ships:units,turn:s.turn,fire:{shots:[shot]}});}catch(e){if(e instanceof RangeError)continue;throw e;}
    action={...action,fire:{shots:[shot]}};shots++;break;
   }
  }
  try{s=executeBattle(JSON.parse(JSON.stringify(s)),actor,action,die);}catch(e){throw Error(h.name+' '+s.phase+' '+JSON.stringify(action),{cause:e});}
  events.push(...s.journal);
 }
 assert.ok(s.turn>=2,'No complete turn '+JSON.stringify({phase:s.phase,steps,status:s.status,diceRequest:s.diceRequest,ballisticPending:s.ballisticPending,pending:s.pending,actors:requiredActors(s),lastEvents:events.slice(-8)}));assert.ok(phases.has('collision_resolution'),'Collision phase omitted');assert.ok(events.some(e=>e.type==='enormous_collision_resolved'));
 assert.ok(events.some(e=>e.type==='starbase_rotated'));assert.ok(!events.some(e=>e.type==='initiative_rolled'&&e.shipId==='base'));
 assert.ok(shots>0,'No legal starbase weapon tested');assert.ok(events.some(e=>e.type==='weapons_fired'));
 const base=s.ships.find(u=>u.id==='base');assert.equal(base.q,14);assert.equal(base.r,13);assert.equal(base.speed,0);assert.equal(base.facing,s.turn-1);
});

import {createGravityNetBattle} from '../shared/battle-gravity-net.mjs';
test('Enormous LOS applies to Gravity Net target selection before movement',()=>{
 const {source,target,turn}=combatFixture();
 source.hullClass='medium';target.hullClass='enormous';target.stable=true;
 const behind={...structuredClone(source),id:'behind',label:'Behind Base',owner_id:'p2',q:4,r:6};
 const s={ships:[source,target,behind],turn};
 const gravity=createGravityNetBattle({units:s=>s.ships,hull:u=>u.id==='a'?{weaponMounts:[{id:'gravity_net',weaponId:'gravity-net',mountNumber:1}]}:null,readiness:()=>({ready:true}),arc:()=>({allowed:true}),aspect:()=>({direction:'forward'})});
 assert.deepEqual(gravity.options(s,'p1'),[]);
 target.private_state.trial.condition.damage.shipDestroyed=true;
 assert.deepEqual(gravity.options(s,'p1')[0].targets.map(t=>t.id),['behind']);
});


test('Called pulse weapons resolve against the selected system until destroyed, then roll normal locations',()=>{
 const f=combatFixture(),h=bases[0],sh=bases[1],turn=f.turn;
 const source={...structuredClone(f.target),id:'a',owner_id:'p1',q:6,r:4,facing:3};
 source.private_state.trial.ewAllocation.offensive={b:12};
 const target={...structuredClone(f.target),public_state:{libraryId:h.id},private_state:{trial:{...structuredClone(f.target.private_state.trial),libraryId:h.id,condition:newCondition(h.id),weaponReadiness:initialWeaponHistory(1,h.id)}}};
 const mount=sh.weaponMounts.find(m=>m.weaponId==='heavy-pulse-cannon'&&m.section==='forward');
 const weapon=sh.weapons.find(w=>w.id===mount.weaponId),system=h.scs.systems.find(x=>x.kind==='weapon'&&x.section==='forward');
 const calledShot={section:'forward',systemId:system.id};
 const shot={shipId:'a',targetId:'b',mountId:mount.id,gun:1,role:'offensive',mode:'Pulse',order:1,calledShot};
 const options=baseCalledShotOptions({shooter:source,target,weapon,mode:'Pulse'});assert.ok(options.some(o=>o.systemId===system.id&&o.hitModifier===-16));
 const fire=validateFireDeclaration({playerId:'p1',ships:[source,target],turn,fire:{shots:[shot]}});
 assert.throws(()=>validateFireDeclaration({playerId:'p1',ships:[source,target],turn,fire:{shots:[{...shot,targetIds:['b']}]}}),/Called shots cannot select a target stack/);
 const s={turn,phase:'fire_resolution',declarations:[{playerId:'p1',fire}],defences:[],journal:[]};
 assert.equal(beginGuidedCombat(s,[source,target]),true);
 const step=(type,die,value)=>advanceGuidedCombat(s,s.resolution.actorId,{type,stage:s.resolution.stage,attackId:s.resolution.attack.id,...(value===undefined?{}:{value})},die);
 step('combat-roll',()=>1);assert.equal(s.resolution.attack.hit,true);assert.equal(s.resolution.attack.breakdown.calledShot,-16);
 step('combat-ok',()=>{throw Error('No location before pulse count');});assert.equal(s.resolution.stage,'damage_roll');
 step('combat-roll',()=>3);assert.ok(s.resolution.damage.pulseCount>=3);
 step('combat-ok',()=>{throw Error('No location roll for intact system');});assert.equal(s.resolution.stage,'rake_result');assert.equal(s.resolution.states.b.tracks[system.id].marked,systemDamageCapacity(h,system));
 assert.equal(s.dice[0].subVolleys[0].locationRoll,undefined);assert.equal(s.dice[0].subVolleys[0].systemChoice,system.id);
 step('combat-ok',()=>{throw Error('Only prompt for random location');});assert.equal(s.resolution.stage,'location_roll');
 const roll=h.hitCharts.forward.find(x=>x[2]==='section_structure')[0];
 let result;for(let i=0;s.resolution&&i<80;i++){
  const r=s.resolution;if(r.stage==='rake_result')result=structuredClone(r.states.b);
  step(r.stage.endsWith('_roll')?'combat-roll':r.stage.endsWith('_choice')?'combat-choice':'combat-ok',()=>roll,r.stage.endsWith('_choice')?r.candidates[0]:undefined);
 }
 assert.equal(s.resolution,null);assert.ok(result);assert.ok(s.dice[0].subVolleys.slice(1).every(v=>Number.isInteger(v.locationRoll)));
 const replay=adjudicateVorchanShipTier({turn,ships:[source,target],attacks:s.attacks,rollJournal:s.dice,defenderChoices:s.choices});assert.equal(replay.complete,true);assert.deepEqual(replay.states.b,result);
 const bad=structuredClone(s.dice);bad[0].subVolleys[0].locationRoll=1;
 assert.throws(()=>adjudicateVorchanShipTier({turn,ships:[source,target],attacks:s.attacks,rollJournal:bad,defenderChoices:s.choices}),/Invalid called pulse location journal/);
});


import {shipCapabilityReport} from '../scripts/ship-capability-report.mjs';
import {prepareShip} from '../scripts/import-ship.mjs';
import {developmentPlan} from '../scripts/ship-development.mjs';
test('Original starbase bundles pass the importer capability gate but still require actual source review',()=>{
 for(const key of ['jadul','jastat']){
  const h=source(key),report=shipCapabilityReport(h);
  assert.deepEqual(report.activation.blockers,[],h.id);
  assert.equal(developmentPlan(h).status,'ready-for-registration');
  const prepared=prepareShip(h,[]);assert.equal(prepared.automaticCombatReady,false);assert.equal(prepared.verification.sourceReviewed,false);
  const invalid=structuredClone(h);invalid.accelerationCost=1;assert.ok(shipCapabilityReport(invalid).activation.blockers.some(i=>i.path.includes('movement')||i.path==='accelerationCost'));
  const corrupt=structuredClone(h);corrupt.hitLocationOverrides.forward.reactor=['reactor'];assert.ok(shipCapabilityReport(corrupt).activation.blockers.some(i=>i.path==='baseLayout'));
  const unclassified=structuredClone(h);unclassified.sourceMechanics=unclassified.sourceMechanics.filter(m=>m.id!=='base-section-arcs');assert.ok(shipCapabilityReport(unclassified).activation.blockers.some(i=>i.path==='class'));
 }
});


import {baseCalledSection,basePrimaryWeaponInArc} from '../shared/starbase-rules.mjs';
test('Primary weapon exception permits in-arc external weapons but never primary internal systems',()=>{
 const {h,source,target,weapon}=combatFixture();
 const primary=h.scs.systems.find(s=>s.section==='primary'&&s.kind==='weapon');
 const options=baseCalledShotOptions({shooter:source,target,weapon,mode:'Standard'});
 assert.ok(options.some(o=>o.section==='primary'&&o.systemId===primary.id&&o.hitModifier===-16));
 assert.ok(!options.some(o=>o.section==='primary'&&o.systemId===null));
 assert.ok(!options.some(o=>['reactor','command','sensors'].includes(o.systemId)));
 const calledShot={section:'primary',systemId:primary.id};
 assert.equal(verifyBaseCalledShot({shooter:source,target,weapon,mode:'Standard',calledShot}).hitModifier,-16);
 const copy=structuredClone(h);copy.weaponMounts.find(m=>m.id===primary.id).arc={start:120,end:240,coverageDegrees:120,verified:true};
 assert.equal(basePrimaryWeaponInArc(copy,0,primary.id),false);
 assert.throws(()=>baseCalledShot(copy,0,'primary',primary.id),/must face/);
 const state=initialVorchanDamage(h.id);assert.equal(baseCalledSection(h,state,calledShot),'primary');state.tracks[primary.id].marked=systemDamageCapacity(h,primary);
 assert.equal(baseCalledSection(h,state,calledShot),null);
});

import {activationManifest} from '../shared/ship-activation-registry.mjs';
import {validateFleet} from '../shared/fleet-setup.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
test('Both source-reviewed bases register and validate deployment together, or remain pending together',()=>{
 const ids=['narn-jadul-v2-2e-sf','narn-jastat-v2-2e-sf'],active=ids.filter(id=>activationManifest.enabled.includes(id));
 assert.ok(active.length===0||active.length===2);
 if(!active.length){for(const id of ids)assert.equal(hullProfile(id),null);return;}
 const players=[{user_id:'p1'},{user_id:'p2'}];
 const fleet=ids.map((id,i)=>({ownerId:players[i].user_id,catalogId:id,q:10+i*5,r:10,facing:i?3:0,speed:0,fighterFlights:{},baseRotation:i?'anticlockwise':'clockwise'}));
 const entries=validateFleet(fleet,players,'standard','free');
 assert.equal(entries.length,2);
 for(const [i,id] of ids.entries()){
  const h=getBuiltinShip(id);assert.equal(h.combatPoints,i?5000:1500);assert.equal(h.selectable,true);assert.equal(h.automaticCombatReady,true);
  assert.equal(entries[i].baseRotation,fleet[i].baseRotation);
 }
 assert.throws(()=>validateFleet([{...fleet[0],speed:1},fleet[1]],players,'standard','free'),/speed zero/);
});

test('Registered 2258 Freedom Station completes automatic rotation in actual guided operations',()=>{
 const h=hullProfile('civilian-freedom-station-2258'),enemy=hullProfile(LIB.id),players=[{user_id:'p1'},{user_id:'p2'}];
 for(const direction of ['clockwise']){
  const rows=[
   {id:'base',label:h.name,owner_id:'p1',q:14,r:13,facing:0,speed:0,private_state:{trial:{libraryId:h.id,shipDataRevision:h.dataRevision,fighterFlights:{}}}},
   {id:'enemy',label:enemy.name,owner_id:'p2',q:4,r:4,facing:3,speed:0,private_state:{trial:{libraryId:enemy.id,shipDataRevision:enemy.dataRevision,fighterFlights:{}}}}
  ];
  let s=createBattle(rows,players,'standard',{operations:true,combatFlow:'guided',initialDie:()=>2});
  const events=[];let steps=0;
  while(s.status==='active'&&s.turn<3&&steps++<800){
   const actor=requiredActors(s)[0];assert.ok(actor,'No actor in '+s.phase);
   s=executeBattle(JSON.parse(JSON.stringify(s)),actor,defaultBattleAction(s,actor),n=>Math.min(n,2));
   events.push(...s.journal);
  }
  assert.equal(s.turn,3);
  const base=s.ships.find(u=>u.id==='base');
  assert.deepEqual([base.q,base.r,base.speed],[14,13,0]);
  assert.equal(base.facing,direction==='fixed'?0:direction==='clockwise'?2:4);
  assert.equal(base.baseRotation,direction);
  const rotations=events.filter(e=>e.type==='starbase_rotated'&&e.shipId==='base');
  assert.deepEqual(rotations.map(e=>e.turn),direction==='fixed'?[]:[1,2]);
  assert.ok(!events.some(e=>e.type==='initiative_rolled'&&e.shipId==='base'));
 }
});

import {applyHangar,hangarOptions} from '../shared/carrier-operations.mjs';
import {carrierBayOccupants} from '../shared/carrier-bay-operations.mjs';
import {blastAmmunitionMarkers} from '../shared/scs-markers.mjs';
test('Stage 9: activated Freedom Station fleet validation, live shuttle transfers and guided blast fire',()=>{
 const h=getBuiltinShip('civilian-freedom-station-2258'),enemy=hullProfile(LIB.id),players=[{user_id:'p1'},{user_id:'p2'}];
 assert.equal(h.selectable,true);
 const fighterFlights={'narn-gorith-v2-2e-sf':4,'raider-delta-v-v2-2e-rpp':4},blastLoadout={w_33:{penetrating:2},w_34:{cluster:2}};
 const fleet=[{ownerId:'p1',catalogId:h.id,q:14,r:13,facing:0,speed:0,fighterFlights,blastLoadout,baseRotation:'clockwise'},{ownerId:'p2',catalogId:enemy.id,q:14,r:10,facing:3,speed:0,fighterFlights:{}}];
 assert.equal(validateFleet(fleet,players,'standard','free').length,2);
 const rows=fleet.map((f,i)=>({id:i?'enemy':'base',label:i?enemy.name:h.name,owner_id:f.ownerId,q:f.q,r:f.r,facing:f.facing,speed:f.speed,private_state:{trial:{libraryId:f.catalogId,shipDataRevision:i?enemy.dataRevision:h.dataRevision,fighterFlights:f.fighterFlights,blastLoadout:f.blastLoadout,baseRotation:f.baseRotation}}}));
 let s=createBattle(rows,players,'standard',{operations:true,combatFlow:'guided',initialDie:()=>2});
 let base=s.ships.find(u=>u.id==='base');
 const occupants=carrierBayOccupants(s,base);
 assert.equal(occupants.length,56);
 assert.equal(occupants.filter(c=>c.kind==='fighter').length,48);
 assert.equal(occupants.filter(c=>c.kind==='shuttle').length,8);
 for(const b of h.hangar.bays)assert.equal(occupants.filter(c=>c.bayId===b.systemId).length,7);
 const shuttles=s.shuttles.filter(u=>u.carrierId==='base');
 assert.equal(shuttles.length,8);
 const shuttle=shuttles[0],bay=shuttle.hangarBayId;
 assert.ok(hangarOptions(s,base).aboard.includes(shuttle.id));
 applyHangar(s,base,{launch:[shuttle.id]});
 assert.equal(shuttle.status,'deployed');
 s=JSON.parse(JSON.stringify(s));base=s.ships.find(u=>u.id==='base');
 const craft=s.shuttles.find(u=>u.id===shuttle.id);
 assert.equal(craft.status,'deployed');
 assert.ok(hangarOptions(s,base).recover.includes(craft.id));
 applyHangar(s,base,{recover:[craft.id],recoveryBays:{[craft.id]:bay}});
 assert.equal(craft.status,'aboard');assert.equal(craft.hangarBayId,bay);
 let steps=0,shots=0;const events=[];
 while(s.status==='active'&&s.turn<2&&steps++<800){
  const actor=requiredActors(s)[0];assert.ok(actor,'No actor in '+s.phase);
  let action=defaultBattleAction(s,actor);
  if(s.phase==='fire_commit'&&actor==='p1'){
   const card=h.weapons.find(w=>w.id==='medium-blast-cannon');
   assert.deepEqual(card.modes,['Pulse']);
   const shot={shipId:'base',targetId:'enemy',mountId:'w_33',gun:1,role:'offensive',mode:card.modes[0],order:1,ammoType:'penetrating'};
   action={...action,fire:{shots:[shot]}};shots++;
  }
  s=executeBattle(JSON.parse(JSON.stringify(s)),actor,action,n=>n===20?1:Math.min(n,2));
  events.push(...s.journal);
 }
 assert.equal(s.turn,2);assert.equal(shots,1);
 base=s.ships.find(u=>u.id==='base');
 assert.equal(base.facing,1);assert.deepEqual([base.q,base.r,base.speed],[14,13,0]);
 const t=base.private_state.trial;
 assert.deepEqual(t.weaponReadiness.w_33[1].ammo,{basic:18,penetrating:1,cluster:0});
 assert.deepEqual(t.weaponReadiness.w_34[1].ammo,{basic:18,penetrating:0,cluster:2});
 assert.equal(blastAmmunitionMarkers(h,t).filter(b=>b.marked).length,1);
 assert.ok(events.some(e=>e.type==='weapons_fired'));
});

test('Stage 9: registered station fighter sortie and local reactor casualty settlement',()=>{
 const h=getBuiltinShip('civilian-freedom-station-2258'),enemy=hullProfile(LIB.id),players=[{user_id:'p1'},{user_id:'p2'}];
 const rows=[{id:'base',label:h.name,owner_id:'p1',q:14,r:13,facing:0,speed:0,private_state:{trial:{libraryId:h.id,shipDataRevision:h.dataRevision,fighterFlights:{'narn-gorith-v2-2e-sf':4,'raider-delta-v-v2-2e-rpp':4}}}},{id:'enemy',label:enemy.name,owner_id:'p2',q:14,r:10,facing:3,speed:0,private_state:{trial:{libraryId:enemy.id,shipDataRevision:enemy.dataRevision,fighterFlights:{}}}}];
 let s=createBattle(rows,players,'standard',{operations:true,combatFlow:'guided',initialDie:()=>2});
 let base=s.ships.find(u=>u.id==='base');
 const flight=s.fighterFlights.find(f=>f.carrierId===base.id),bay=flight.hangarBayId;
 applyHangar(s,base,{launchFighters:[flight.id]});
 const deployed=s.fighterFlights.find(f=>f.carrierId===base.id&&f.status==='deployed');
 assert.ok(deployed);
 assert.equal(carrierBayOccupants(s,base).length,50);
 s=JSON.parse(JSON.stringify(s));base=s.ships.find(u=>u.id==='base');
 const returning=s.fighterFlights.find(f=>f.id===deployed.id);
 // Sortie combat occurs on the turn following hangar launch.
 s.turn++;
 const opponent={...newRazikFlight(),id:'sortie-opponent',owner_id:'p2',kind:'fighter-flight',status:'deployed'};
 let exchange=prepareFighterExchange([returning,opponent],[{attackerId:returning.id,targetId:opponent.id}],()=>({allowed:true,range:0,direction:'forward'}),()=>1,s.turn);
 assert.ok(exchange.attacks[0].result.hits>0);
 while(fighterExchangePrompt(exchange)){const prompt=fighterExchangePrompt(exchange);exchange=advanceFighterExchange(exchange,prompt.actorId,prompt.slots[0]);}
 assert.ok(exchange.damageLog.length>0);
 Object.assign(returning,exchange.flights.find(f=>f.id===returning.id));
 const recover=hangarOptions(s,base).fighterSupport.recover.filter(f=>f.flightId===returning.id).map(f=>f.id);
 assert.equal(recover.length,6);
 applyHangar(s,base,{recoverFighters:recover,recoveryBays:Object.fromEntries(recover.map(id=>[id,bay]))});
 assert.equal(carrierBayOccupants(s,base).length,56);
 const t=base.private_state.trial,reactor=h.scs.systems.find(v=>v.id==='reactor_forward');
 t.condition.damage=applyFlashSystem({state:t.condition.damage,systemId:reactor.id,damage:reactor.boxes+reactor.armour}).state;
 assert.equal(t.condition.damage.tracks.forward_structure.marked,80);
 assert.equal(t.condition.damage.shipDestroyed,false);
 const options=hangarOptions(s,base);
 assert.equal(options.rate,36);
 assert.equal(options.lossRequired,14);
 const loss=options.bays.filter(b=>b.section==='forward').flatMap(b=>b.occupants.map(v=>v.id));
 assert.equal(loss.length,14);
 // An external rail casualty requires a battle die. A natural 1 grants no escapes.
 applyHangar(s,base,{loss},()=>1);
 assert.equal(carrierBayOccupants(s,base).length,42);
 s=JSON.parse(JSON.stringify(s));base=s.ships.find(u=>u.id==='base');
 assert.equal(hangarOptions(s,base).lossRequired,0);
 const primary=h.scs.systems.find(v=>v.id==='reactor_primary');
 base.private_state.trial.condition.damage=applyFlashSystem({state:base.private_state.trial.condition.damage,systemId:primary.id,damage:primary.boxes+primary.armour}).state;
 assert.equal(base.private_state.trial.condition.damage.shipDestroyed,true);
});

import {newRazikFlight} from '../shared/centauri-combat-data.mjs';
import {prepareFighterExchange,advanceFighterExchange,fighterExchangePrompt} from '../shared/fighter-combat.mjs';

test('SR1: Freedom 2258 all five reactor tracks route damage to the correct section',()=>{
 const h=getBuiltinShip('civilian-freedom-station-2258');
 const reactors=h.scs.systems.filter(s=>s.kind==='reactor');
 assert.equal(reactors.length,5);
 for(const reactor of reactors){
  assert.equal(reactor.armour,5);
  assert.equal(reactor.boxes,reactor.section==='primary'?10:14);
  const t={libraryId:h.id,condition:newCondition(h.id)};
  const near=applyFlashSystem({state:t.condition.damage,systemId:reactor.id,damage:reactor.armour+reactor.boxes-1}).state;
  assert.equal(near.tracks[reactor.id].marked,reactor.boxes-1);
  assert.equal(!!near.shipDestroyed,false);
  t.condition.damage=applyFlashSystem({state:near,systemId:reactor.id,damage:reactor.armour+1}).state;
  assert.equal(t.condition.damage.tracks[reactor.id].marked,reactor.boxes);
  assert.equal(!!t.condition.damage.shipDestroyed,reactor.section==='primary');
  assert.equal(!!effectiveCondition(t,1).shipDestroyed,reactor.section==='primary');
  for(const other of reactors.filter(s=>s.id!==reactor.id))assert.equal(t.condition.damage.tracks[other.id].marked,0,other.id);
  if(reactor.section!=='primary'){
   assert.ok(t.condition.damage.destroyedSections.includes(reactor.section));
   assert.equal(t.condition.damage.tracks.primary_structure.marked,0);
  }
 }
});

for(const section of ['forward','port','starboard','aft'])test('SR2: Freedom '+section+' reactor loss preserves other sections and settles local craft',()=>{
 const h=getBuiltinShip('civilian-freedom-station-2258'),enemy=hullProfile(LIB.id);
 const rows=[{id:'base',label:h.name,owner_id:'p1',q:14,r:13,facing:0,speed:0,private_state:{trial:{libraryId:h.id,shipDataRevision:h.dataRevision,fighterFlights:{'narn-gorith-v2-2e-sf':4,'raider-delta-v-v2-2e-rpp':4}}}},{id:'enemy',label:enemy.name,owner_id:'p2',q:14,r:10,facing:3,speed:0,private_state:{trial:{libraryId:enemy.id,shipDataRevision:enemy.dataRevision,fighterFlights:{}}}}];
 let s=createBattle(rows,[{user_id:'p1'},{user_id:'p2'}],'standard',{operations:true,combatFlow:'guided',initialDie:()=>2});
 let base=s.ships.find(u=>u.id==='base'),t=base.private_state.trial;
 const reactor=h.scs.systems.find(v=>v.kind==='reactor'&&v.section===section);
 t.condition.damage=applyFlashSystem({state:t.condition.damage,systemId:reactor.id,damage:reactor.boxes+reactor.armour}).state;
 const condition=effectiveCondition(t,s.turn);
 assert.equal(!!condition.shipDestroyed,false);
 assert.equal(!!condition.powerOff,false);
 for(const mount of h.weaponMounts)assert.equal(condition.destroyedSystems.includes(mount.id),mount.section===section,mount.id);
 for(const sys of h.scs.systems.filter(v=>v.kind==='hangar'))assert.equal(condition.destroyedSystems.includes(sys.id),sys.section===section,sys.id);
 const options=hangarOptions(s,base);
 assert.equal(options.rate,36);
 assert.equal(options.lossRequired,14);
 const loss=options.bays.filter(b=>b.section===section).flatMap(b=>b.occupants.map(v=>v.id));
 assert.equal(loss.length,14);
 applyHangar(s,base,{loss},()=>1);
 assert.equal(carrierBayOccupants(s,base).length,42);
 s=JSON.parse(JSON.stringify(s));base=s.ships.find(u=>u.id==='base');
 assert.equal(hangarOptions(s,base).lossRequired,0);
 assert.equal(hangarOptions(s,base).rate,36);
 assert.equal(!!effectiveCondition(base.private_state.trial,s.turn).shipDestroyed,false);
});

test('SR3: Freedom reactor critical thresholds, damage modifiers and independent cumulative losses',()=>{
 const h=getBuiltinShip('civilian-freedom-station-2258'),reactors=h.scs.systems.filter(s=>s.kind==='reactor');
 for(const reactor of reactors){
  for(const [roll,marked,loss] of [[10,1,0],[11,1,2],[14,1,2],[15,1,4],[18,1,4],[19,1,8],[20,1,8]]){
   const c=baseReactorCritical({hull:h,systemId:reactor.id,roll,marked});
   assert.equal(c.damageModifier,0);assert.equal(c.loss,loss);assert.equal(c.isolated,roll===20);
  }
  for(let marked=1;marked<reactor.boxes;marked++){
   const c=baseReactorCritical({hull:h,systemId:reactor.id,roll:20,marked});
   assert.equal(c.damageModifier,Math.floor(marked/2));
   assert.equal(c.containmentBreach,false);
  }
  const breach=baseReactorCritical({hull:h,systemId:reactor.id,roll:20,marked:reactor.boxes-1,modifier:7});
  assert.equal(breach.containmentBreach,true);assert.equal(breach.loss,10);
 }
 let t={libraryId:h.id,condition:newCondition(h.id)};
 for(const reactor of reactors){
  t.condition.damage.tracks[reactor.id].marked=3;
  const first=resolveShipCritical(t,1,{systemId:reactor.id,kind:'damage'},14);
  assert.equal(first.result.modifier,1);assert.equal(first.result.total,15);
  t=first.trial;
  const second=resolveShipCritical(t,2,{systemId:reactor.id,kind:'damage'},20);
  t=second.trial;
  assert.equal(t.condition.effects.baseReactors[reactor.id].powerLoss,12);
  assert.equal(t.condition.effects.baseReactors[reactor.id].isolated,true);
  assert.equal(t.condition.effects.reactorLoss,0);
 }
 for(const reactor of reactors)assert.equal(t.condition.effects.baseReactors[reactor.id].powerLoss,12);
 const restored=JSON.parse(JSON.stringify(t));
 assert.deepEqual(restored.condition.effects.baseReactors,t.condition.effects.baseReactors);
});

test('SR4: Freedom sectional power pooling, isolation and local deficit recovery',()=>{
 const h=getBuiltinShip('civilian-freedom-station-2258'),systemPower=generalSystemPower(h);
 for(const section of ['forward','port','starboard','aft','primary']){
  const t={libraryId:h.id,condition:newCondition(h.id)},damage=t.condition.damage;
  const reactor=h.scs.systems.find(s=>s.kind==='reactor'&&s.section===section);
  const local=h.weaponMounts.find(m=>m.section===section&&systemPower[m.id]>=2);
  const other=h.weaponMounts.find(m=>m.section!==section&&systemPower[m.id]>=2);
  assert.ok(local&&other);
  const network=(opts={})=>basePowerNetwork({hull:h,systemPower,damage,...opts});
  assert.equal(network().valid,true);
  assert.equal(network({deactivated:[local.id],extraDemand:{[other.section]:2}}).valid,true);
  const isolated={[reactor.id]:{isolated:true}};
  assert.equal(network({reactors:isolated,deactivated:[local.id],extraDemand:{[other.section]:2}}).shortage,2);
  const damaged={[reactor.id]:{powerLoss:2}};
  assert.equal(network({reactors:damaged,deactivated:[other.id]}).shortage,2);
  assert.equal(network({reactors:damaged,deactivated:[local.id]}).valid,true);
  t.condition.effects.baseReactors=damaged;
  assert.throws(()=>prepareShipPower({hull:h,trial:t,turn:1,deactivated:[other.id]}),/section reactor power/);
  assert.equal(prepareShipPower({hull:h,trial:t,turn:1,deactivated:[local.id]}).allocation.baseNetwork.valid,true);
  const plan=passivePowerChoices(h,t,1);
  assert.equal(plan.shutdown,false);
  assert.ok(plan.deactivated.some(id=>by(h,id).section===section));
  if(section!=='primary'){
   const lost=applyFlashSystem({state:damage,systemId:reactor.id,damage:reactor.armour+reactor.boxes}).state;
   const result=basePowerNetwork({hull:h,systemPower,damage:lost});
   assert.equal(result.valid,true);
   const row=result.sections.find(x=>x.section===section);
   assert.equal(row.supply,0);assert.equal(row.demand,0);assert.equal(row.destroyed,true);
   for(const otherRow of result.sections.filter(x=>x.section!==section)){
    assert.equal(otherRow.destroyed,false);assert.equal(otherRow.supply,otherRow.normal);
   }
  }
 }
});

import {resolveBaseContainment} from '../shared/battle-command-power.mjs';
test('SR5: Freedom containment checks use marked boxes and destroy only the affected section',()=>{
 const h=getBuiltinShip('civilian-freedom-station-2258');
 for(const reactor of h.scs.systems.filter(v=>v.kind==='reactor')){
  for(const roll of [5,6]){
   const t={libraryId:h.id,condition:newCondition(h.id)},s={turn:1,phase:'power',journal:[]},ship={id:'base',owner_id:'p1'};
   t.condition.damage.tracks[reactor.id].marked=5;
   t.condition.effects.baseReactors={[reactor.id]:{containmentBreach:true,powerLoss:10,isolated:true}};
   resolveBaseContainment(s,ship,t,h,n=>{assert.equal(n,100);return roll;});
   assert.equal(s.journal.filter(e=>e.type==='containment_check').length,1);
   assert.equal(s.journal[0].chance,5);
   assert.equal(s.journal.filter(e=>e.type==='reactor_explosion').length,roll===5?1:0);
   assert.equal(!!effectiveCondition(t,1).shipDestroyed,roll===5&&reactor.section==='primary');
   if(roll===5&&reactor.section!=='primary')assert.ok(t.condition.damage.destroyedSections.includes(reactor.section));
   for(const other of h.scs.systems.filter(v=>v.kind==='reactor'&&v.id!==reactor.id))assert.equal(t.condition.damage.tracks[other.id].marked,0);
  }
 }
});

test('SR5B: individual Freedom reactor shutdown prevents containment checks and permits restart',()=>{
 const h=getBuiltinShip('civilian-freedom-station-2258'),t={libraryId:h.id,condition:newCondition(h.id)},id='reactor_forward';
 t.condition.damage.tracks[id].marked=5;
 t.condition.effects.baseReactors={[id]:{containmentBreach:true,powerLoss:10,isolated:true}};
 const p=prepareShipPower({hull:h,trial:t,turn:1,shutdownReactors:[id]});
 assert.equal(p.allocation.reactorShutdown,false);
 assert.equal(p.allocation.baseNetwork.sections.find(x=>x.section==='forward').supply,0);
 assert.ok(h.weaponMounts.filter(m=>m.section==='forward').every(m=>p.allocation.deactivated.includes(m.id)));
 const s={turn:1,phase:'power',journal:[]},ship={id:'base',owner_id:'p1'};
 resolveBaseContainment(s,ship,t,h,()=>{throw Error('Offline reactor rolled');},p.allocation.shutdownReactors);
 assert.equal(s.journal.length,0);
 t.powerAllocation=p.allocation;
 const local=Object.keys(generalSystemPower(h)).filter(k=>by(h,k)?.section==='forward');
 const restart=prepareShipPower({hull:h,trial:t,turn:2,deactivated:local});
 assert.deepEqual(restart.allocation.shutdownReactors,[]);
 resolveBaseContainment({...s,turn:2},ship,t,h,()=>6,restart.allocation.shutdownReactors);
 assert.equal(s.journal[0].chance,5);
});

import {aiSectionReactorShutdown} from '../shared/advanced-ship-state.mjs';
test('SR5B.3: AI protects primary reactor and preserves useful low-risk peripheral batteries',()=>{
 const h=getBuiltinShip('civilian-freedom-station-2258'),t={libraryId:h.id,condition:newCondition(h.id)};
 t.condition.effects.baseReactors={reactor_primary:{containmentBreach:true,powerLoss:10},reactor_forward:{containmentBreach:true,powerLoss:0}};
 t.condition.damage.tracks.reactor_primary.marked=5;
 t.condition.damage.tracks.reactor_forward.marked=1;
 assert.deepEqual(aiSectionReactorShutdown(h,t),['reactor_primary']);
 assert.deepEqual(new Set(aiSectionReactorShutdown(h,t,[],true,()=>0)),new Set(['reactor_primary','reactor_forward']));
 assert.deepEqual(aiSectionReactorShutdown({...h,id:'generic-sectional-base'},t),['reactor_primary']);
 assert.deepEqual(aiSectionReactorShutdown({...h,sourceMechanics:[]},t),[]);
 assert.deepEqual(new Set(aiSectionReactorShutdown(h,t,[],false)),new Set(['reactor_primary','reactor_forward']));
 t.condition.effects.baseReactors.reactor_forward.powerLoss=1000;
 assert.deepEqual(new Set(aiSectionReactorShutdown(h,t)),new Set(['reactor_primary','reactor_forward']));
 const plan=passivePowerChoices(h,t,1);
 assert.equal(plan.shutdown,false);
 assert.equal(prepareShipPower({hull:h,trial:t,turn:1,...plan}).allocation.baseNetwork.valid,true);
});

test('SR5B.4: saved sectional shutdown disables local weapons without destroying them',()=>{
 const h=getBuiltinShip('civilian-freedom-station-2258'),id='reactor_forward';
 let t={libraryId:h.id,condition:newCondition(h.id),weaponReadiness:initialWeaponHistory(1,h.id)};
 const local=h.weaponMounts.filter(m=>m.section==='forward'),other=h.weaponMounts.filter(m=>m.section==='aft');
 t.powerAllocation=prepareShipPower({hull:h,trial:t,turn:1,shutdownReactors:[id]}).allocation;
 t=JSON.parse(JSON.stringify(t));
 assert.deepEqual(t.powerAllocation.shutdownReactors,[id]);
 assert.equal(effectiveCondition(t,1).shipDestroyed,false);
 for(const m of local){
  assert.ok(t.powerAllocation.deactivated.includes(m.id));
  assert.equal(weaponReadiness({trial:t,mountId:m.id,gun:1,turn:1,mode:'Standard'}).ready,false);
  assert.ok(!effectiveCondition(t,1).destroyedSystems.includes(m.id));
 }
 for(const m of other)assert.ok(!t.powerAllocation.deactivated.includes(m.id));
 const restarted=prepareShipPower({hull:h,trial:t,turn:2});
 assert.deepEqual(restarted.allocation.shutdownReactors,[]);
 assert.ok(local.every(m=>!restarted.allocation.deactivated.includes(m.id)));
 assert.throws(()=>prepareShipPower({hull:h,trial:t,turn:2,shutdownReactors:['invalid']}),/Invalid section reactor shutdown/);
 assert.throws(()=>prepareShipPower({hull:h,trial:t,turn:2,shutdownReactors:[id,id]}),/Invalid section reactor shutdown/);
});

import {filterAfterBallistics} from '../shared/ballistic-ship-tier.mjs';
for(const section of ['forward','port','starboard','aft','primary']){
 test('SR6: ballistic '+section+' reactor destruction filters subsequent fire',()=>{
  const h=getBuiltinShip('civilian-freedom-station-2258');
  const make=(id,owner)=>({id,owner_id:owner,private_state:{trial:{libraryId:h.id,condition:newCondition(h.id),weaponReadiness:initialWeaponHistory(1,h.id)}}});
  const base=make('base','p1'),enemy=make('enemy','p2'),other=make('other','p2');
  const t=base.private_state.trial,reactor=by(h,'reactor_'+section);
  const shots=h.weaponMounts.map(m=>({shipId:'base',mountId:m.id,gun:1,role:'offensive',targetId:'enemy'}));
  const incoming=[{shipId:'enemy',mountId:h.weaponMounts[0].id,gun:1,role:'offensive',targetId:'base'},{shipId:'enemy',mountId:h.weaponMounts[1].id,gun:1,role:'offensive',targetId:'other'}];
  const s={turn:1,ships:[base,enemy,other],declarations:[{playerId:'p1',fire:{shots}},{playerId:'p2',fire:{shots:incoming}}],defences:[]};
  t.condition.damage=applyFlashSystem({state:t.condition.damage,systemId:reactor.id,damage:reactor.armour+reactor.boxes}).state;
  const saved=JSON.parse(JSON.stringify(s));
  filterAfterBallistics(saved);
  const expected=section==='primary'?[]:h.weaponMounts.filter(m=>m.section!==section).map(m=>m.id);
  assert.deepEqual(saved.declarations[0].fire.shots.map(x=>x.mountId),expected);
  assert.deepEqual(saved.declarations[1].fire.shots.map(x=>x.targetId),section==='primary'?['other']:['base','other']);
  assert.deepEqual(saved.ships[0].private_state.trial.weaponReadiness,t.weaponReadiness,'Cancelled guns must not expend their firing interval');
  const once=structuredClone(saved);filterAfterBallistics(saved);assert.deepEqual(saved,once);
 });
}

function sr6GunFixture(){
 const h=hullProfile(LIB.id);
 const make=(id,owner)=>({id,owner_id:owner,private_state:{trial:{libraryId:h.id,condition:newCondition(h.id),weaponReadiness:initialWeaponHistory(1,h.id)}}});
 const a=make('a','p1'),b=make('b','p2');
 const shot=(shipId,mountId,gun,role='offensive',targetId='b')=>({shipId,mountId,gun,role,...(role==='offensive'?{targetId}:{})});
 const port='twin_nose_port',starboard='twin_nose_starboard';
 const incoming=shot('b',port,1,'offensive','a');
 const s={turn:1,ships:[a,b],declarations:[{playerId:'p1',fire:{shots:[shot('a',port,1),shot('a',port,2),shot('a',starboard,1,'defensive'),shot('a',starboard,2,'defensive')]}},{playerId:'p2',fire:{shots:[incoming]}}],defences:[{playerId:'p1',defence:{assignments:[1,2].map(gun=>({...shot('a',starboard,gun,'defensive'),attackId:attackId(incoming)}))}}]};
 return {s,t:a.private_state.trial,port,starboard};
}
test('SR6.2: individual destroyed barrels cancel only their own offensive and defensive orders',()=>{
 const {s,t,port,starboard}=sr6GunFixture();
 t.condition.effects.weapons[port]={destroyedGuns:[1]};
 t.condition.effects.weapons[starboard]={destroyedGuns:[1]};
 filterAfterBallistics(s);
 assert.deepEqual(s.declarations[0].fire.shots.map(x=>[x.mountId,x.gun]),[[port,2],[starboard,2]]);
 assert.deepEqual(s.defences[0].defence.assignments.map(x=>x.gun),[2]);
 assert.equal(s.declarations[1].fire.shots.length,1);
});
test('SR6.2: destroyed mount removes all barrels but preserves independent defensive battery',()=>{
 const {s,t,port,starboard}=sr6GunFixture();
 const h=hullProfile(LIB.id),system=by(h,port);
 t.condition.damage=applyFlashSystem({state:t.condition.damage,systemId:port,damage:system.armour+system.boxes}).state;
 filterAfterBallistics(s);
 assert.deepEqual(s.declarations[0].fire.shots.map(x=>[x.mountId,x.gun]),[[starboard,1],[starboard,2]]);
 assert.equal(s.defences[0].defence.assignments.length,2);
});
test('SR6.2: ballistic interceptor cannot be reused by surviving conventional battery',()=>{
 const {s,t,starboard}=sr6GunFixture();
 s.defences[0].ballistic={assignments:[{shipId:'a',mountId:starboard,gun:1,attackId:'salvo'}]};
 filterAfterBallistics(s);
 assert.deepEqual(s.defences[0].defence.assignments.map(x=>x.gun),[2]);
 assert.equal(t.weaponReadiness[starboard][1].lastFiredTurn,1);
 assert.notEqual(t.weaponReadiness[starboard][2].lastFiredTurn,1);
 assert.equal(s.declarations[0].fire.shots.filter(x=>x.role==='offensive').length,2);
});

for(const section of ['forward','port','starboard','aft','primary']){
 test('SR6.5: '+section+' reactor destruction preserves surviving defensive allocations',()=>{
  const h=getBuiltinShip('civilian-freedom-station-2258');
  const make=(id,owner)=>({id,owner_id:owner,private_state:{trial:{libraryId:h.id,condition:newCondition(h.id),weaponReadiness:initialWeaponHistory(1,h.id)}}});
  const base=make('base','p1'),enemy=make('enemy','p2'),t=base.private_state.trial;
  const reserves=h.weaponMounts.filter(m=>['standard-particle-beam','flak-cannon'].includes(m.weaponId)).map(m=>({shipId:'base',mountId:m.id,gun:1,role:'defensive'}));
  assert.equal(reserves.length,20);
  assert.ok(reserves.some(x=>h.weaponMounts.find(m=>m.id===x.mountId).section===section));
  const incoming={shipId:'enemy',mountId:h.weaponMounts[0].id,gun:1,role:'offensive',targetId:'base'};
  const assignments=reserves.map(x=>({...x,attackId:attackId(incoming)}));
  const s={turn:1,ships:[base,enemy],declarations:[{playerId:'p1',fire:{shots:reserves}},{playerId:'p2',fire:{shots:[incoming]}}],defences:[{playerId:'p1',defence:{assignments}}]};
  const reactor=by(h,'reactor_'+section);
  t.condition.damage=applyFlashSystem({state:t.condition.damage,systemId:reactor.id,damage:reactor.armour+reactor.boxes}).state;
  const expected=section==='primary'?[]:reserves.filter(x=>h.weaponMounts.find(m=>m.id===x.mountId).section!==section);
  const history=structuredClone(t.weaponReadiness);
  filterAfterBallistics(s);
  assert.deepEqual(s.declarations[0].fire.shots,expected);
  assert.deepEqual(s.defences[0].defence.assignments,expected.map(x=>({...x,attackId:attackId(incoming)})));
  assert.deepEqual(t.weaponReadiness,history);
  assert.equal(s.declarations[1].fire.shots.length,section==='primary'?0:1);
 });
}

import {shipAIRole} from '../shared/battle-ai-roles.mjs';
import {isWorthusSource} from '../shared/worthus-layout.mjs';
test('SA10.3A: source-defined stationary combat role applies across factions and layouts',()=>{
 const freedom=getBuiltinShip('civilian-freedom-station-2258');
 const worthus=getBuiltinShip('centauri-worthus-v2-2e-wcr');
 for(const hull of [freedom,worthus,...bases]){
  assert.equal(isStarbase(hull),true);
  assert.ok(hull.weaponMounts.length>0);
  assert.equal(shipAIRole(hull),'stationary-combat');
 }
 assert.equal(isWorthusSource(worthus),true);
 assert.equal(isWorthusSource(freedom),false);
 for(const hull of bases)assert.equal(isWorthusSource(hull),false);
});
