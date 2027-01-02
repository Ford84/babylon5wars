import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
import {createBattle,executeBattle,requiredActors,battleView} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {effectiveCondition,projectTrial} from '../shared/ship-condition.mjs';
import {vorchanHitToken,applyVorchanStandardVolley} from '../shared/vorchan-damage.mjs';
import {scsDamageMarkers,blastAmmunitionMarkers,carrierSmallCraftMarkers} from '../shared/scs-markers.mjs';
import {guardianPowerMode,guardianAllowsRole,modeSwitchingMounts} from '../shared/guardian-array.mjs';
import {interceptorWebForAttack} from '../shared/advanced-defences.mjs';
import {thrusterGroups} from '../shared/manoeuvre-thrusters.mjs';
import {weaponReadiness} from '../shared/weapon-readiness.mjs';
import {movementOptions} from '../shared/movement-options.mjs';
import {hangarOptions,applyHangar} from '../shared/vorchan-operations.mjs';
import {physicalMountArc} from '../shared/weapon-targeting.mjs';
const id='belt-alliance-heavy-gunboat-v2-2e-sf2',h=hullProfile(id);
const players=[{user_id:'p1'},{user_id:'p2'}];
const row=(sid,owner,q,r,facing,libraryId=id,extra={})=>({id:sid,owner_id:owner,label:sid,q,r,facing,speed:0,private_state:{trial:{...newVorchanTrialState(sid,owner,q,r,facing),libraryId,shipDataRevision:hullProfile(libraryId).dataRevision,...extra}}});
const make=(operations=false,ammo='penetrating')=>createBattle([row('a','p1',5,10,0,id,{blastLoadout:{weapon_1:ammo==='basic'?{}:{[ammo]:1}}}),row('b','p2',8,7,3,'centauri-primus-v3-2e-sf')],players,'standard',{operations,combatFlow:'automatic',initialDie:()=>5});
const die=(sides,ctx={})=>sides===20&&String(ctx.label).includes('Initiative')&&ctx.actorId==='p2'?20:sides===20?1:Math.min(sides,4);

test('all source chart results and redirects apply to real physical tracks with their armour',()=>{
 const state=make().ships[0].private_state.trial.condition.damage;
 for(const section of ['forward','aft','primary'])for(let roll=1;roll<=20;roll++){
  const args={incoming:section==='primary'?'forward':section,forcedChart:section,locationRoll:roll,primaryRoll:1,libraryId:id};
  const hit=vorchanHitToken(args);assert.equal(hit.requiresChoice,false);assert.ok(hit.candidates.length,JSON.stringify({section,roll,hit}));
  for(const candidate of hit.candidates){
   const system=h.scs.systems.find(s=>s.id===candidate);assert.ok(system);
   const blocked=applyVorchanStandardVolley({...args,state,damage:system.armour,systemChoice:candidate});
   assert.equal(blocked.requiresChoice,false);assert.equal(blocked.state.tracks[candidate].marked,0);
   const penetrated=applyVorchanStandardVolley({...args,state,damage:system.armour+1,systemChoice:candidate});
   assert.equal(penetrated.state.tracks[candidate].marked,1,JSON.stringify({section,roll,candidate}));
   assert.equal(state.tracks[candidate].marked,0);
   assert.equal(scsDamageMarkers(penetrated.state,id).length,1);
  }
 }
 for(const incoming of ['forward','aft'])for(const roll of [19,20]){
  const hit=vorchanHitToken({incoming,locationRoll:roll,primaryRoll:20,libraryId:id});
  assert.equal(hit.section,'primary');assert.deepEqual(hit.candidates,['command_and_control']);
 }
});
test('registered thrust groups, damage and power affect movement options',()=>{
 const s=make(),ship=s.ships[0],t=ship.private_state.trial;
 assert.deepEqual(thrusterGroups(id),{aft:['main_port','main_starboard'],forward:['retro_port','retro_starboard'],port:['port_thruster'],starboard:['starboard_thruster']});
 const before=effectiveCondition(t,1);assert.equal(before.freeThrust,8);assert.equal(before.thrusterRatings.main_port,4);
 const damaged=structuredClone(t);damaged.condition.damage.tracks.engine.marked=15;
 assert.equal(effectiveCondition(damaged,1).freeThrust,0);
 damaged.condition.damage.tracks.main_port.marked=10;
 assert.equal(effectiveCondition(damaged,1).thrusterRatings.main_port,0);
 assert.equal(before.thrusterRatings.retro_port,3);
});
test('shuttle complement, launch limits, source stats and independent SCS marks',()=>{
 const s=make(true),ship=s.ships[0],craft=s.shuttles.filter(x=>x.carrierId==='a');
 assert.equal(craft.length,2);
 for(const c of craft){assert.equal(c.stats.thrust,3);assert.equal(c.stats.armour,1);assert.equal(c.stats.boxes,10);assert.deepEqual(c.stats.defence,{forward:8,aft:8,port:10,starboard:10});}
 assert.equal(hangarOptions(s,ship).rate,1);
 assert.throws(()=>applyHangar(s,ship,{launch:craft.map(c=>c.id)}),/rate/);
 applyHangar(s,ship,{launch:[craft[0].id]});
 assert.equal(s.shuttles.find(c=>c.id===craft[0].id).status,'deployed');
 s.shuttles.find(c=>c.id===craft[0].id).damage=3;
 const marks=carrierSmallCraftMarkers(h,'a',s.shuttles);
 assert.equal(marks.length,20);assert.equal(marks.filter(m=>m.marked).length,3);
 assert.equal(marks.filter(m=>m.slot===2&&m.marked).length,0);
});
test('blast tracks and interceptor modes use registered hull state',()=>{
 const s=make(),a=s.ships[0],t=a.private_state.trial;
 assert.deepEqual(t.weaponReadiness.weapon_1[1].ammo,{basic:9,penetrating:1,cluster:0});
 assert.equal(blastAmmunitionMarkers(h,t).length,90);
 assert.equal(weaponReadiness({trial:t,mountId:'weapon_1',turn:1}).ready,true);
 assert.equal(weaponReadiness({trial:t,mountId:'weapon_1',turn:3}).ready,true);
 assert.equal(interceptorWebForAttack({attacker:s.ships[1],target:a,turn:1,hull:h}),0);
 const destroyed=structuredClone(t);destroyed.condition.damage.tracks.weapon_1.marked=6;
 assert.deepEqual(projectTrial(destroyed,1).weaponReadiness.weapon_1[1].ammo,{basic:0,penetrating:0,cluster:0});
});

// Exercise the same command reducer used by the game, with deterministic dice.
function play({move=false,operations=false,shots=true,ammo='penetrating'}={}){
 let s=make(operations,ammo),fired=0,moved=false,launched=false;const phases=new Set(),events=new Set();
 for(let i=0;i<500&&s.turn<=4&&s.status==='active';i++){
  phases.add(s.phase);
  const p=requiredActors(s)[0];assert.ok(p,'No actor at '+s.phase);
  const ship=s.ships.find(x=>x.owner_id===p),t=ship.private_state.trial;
  let cmd;
  switch(s.phase){
   case 'power':cmd={type:'power',shipId:ship.id};break;
   case 'initiative':{
    const unit=[...s.ships,...(s.shuttles??[]).filter(x=>x.status==='deployed')].find(x=>x.owner_id===p&&(x.private_state?.trial?.initiative??x.initiative)?.turn!==s.turn);
    assert.ok(unit,'No unrolled unit');cmd={type:'initiative',unitId:unit.id};break;
   }
   case 'ew_commit':cmd={type:'ew',shipId:ship.id};break;
   case 'jump_formation':cmd={type:'jump',shipId:ship.id,open:false};break;
   case 'movement':{
    const movingId=battleView(s,p).movingUnitId;
    if(move&&!moved&&movingId==='a'){
     const option=movementOptions(ship,s.turn).find(o=>o.name==='Accelerate +1');
     assert.ok(option);cmd={type:'move',action:option.choices[0].action};moved=true;
    }else{
     const unit=[...s.ships,...(s.shuttles??[])].find(x=>x.id===movingId);
     const remaining=unit?.kind==='shuttle'?unit.movement.remaining:unit?.private_state?.trial?.movement?.state?.remaining??0;
     cmd=remaining?{type:'move',action:unit?.kind==='shuttle'?{type:'advance'}:{type:'advance',hexes:remaining}}:{type:'movement-done'};
    }break;
   }
   case 'fire_commit':{
    const target=s.ships.find(x=>x.owner_id!==p),mount=h.weaponMounts[0];
    const fire=shots&&p==='p1'&&fired===0&&weaponReadiness({trial:t,mountId:mount.id,turn:s.turn}).ready&&physicalMountArc({shooter:ship,target,arc:mount.arc}).allowed;
    const orders=fire?[{shipId:ship.id,targetId:target.id,mountId:mount.id,gun:1,role:'offensive',order:1,ammoType:ammo}]:[];
    if(fire)fired++;
    cmd={type:'fire',shipId:ship.id,fire:{shots:orders}};break;
   }
   case 'fire_resolution':{
    if(s.resolution){const r=s.resolution;cmd={type:r.stage.endsWith('_roll')?'combat-roll':r.stage.endsWith('_result')?'combat-ok':'combat-choice',stage:r.stage,attackId:r.attack.id,...(!r.stage.endsWith('_roll')&&!r.stage.endsWith('_result')&&r.candidates?.length?{value:r.candidates[0]}:{})};}
    else if(s.combatStarted){const choice=s.pending[0];cmd={type:'damage-choice',attackId:choice.attackId,value:choice.choices[0]};}
    else cmd={type:'defence',assignments:[]};
    break;
   }
   case 'critical_resolution':{const r=s.criticalResolution;cmd={type:r.stage.endsWith('_roll')?'critical-roll':'critical-ok',stage:r.stage,checkId:r.check.id};break;}
   case 'hangar':{
    cmd={type:'hangar',shipId:ship.id};
    if(p==='p1'&&!launched){cmd.launch=[s.shuttles.find(x=>x.carrierId==='a'&&x.status==='aboard').id];launched=true;}
    break;
   }
   default:throw Error('Unexpected phase '+s.phase);
  }
  try{s=executeBattle(s,p,cmd,die);for(const e of s.journal)events.add(e.type+':'+(e.shuttleId??''));}catch(e){throw new Error('Turn '+s.turn+' '+s.phase+' '+p+' '+JSON.stringify(cmd)+': '+e.message,{cause:e});}
 }
 return {s,fired,moved,launched,phases,events};
}
test('actual battle fires the heavy cannon, spends its selected round and retains state over turns',()=>{
 const {s,fired}=play();
 assert.equal(s.turn,5);assert.equal(fired,1);
 const t=s.ships[0].private_state.trial;
 assert.deepEqual(t.weaponReadiness.weapon_1[1].ammo,{basic:9,penetrating:0,cluster:0});
 assert.equal(t.weaponReadiness.weapon_1[1].lastFiredTurn,1);
 assert.ok(s.journal.some(e=>e.type==='damage_resolved'));
 assert.ok(Object.values(s.ships[1].private_state.trial.condition.damage.tracks).some(t=>t.marked>0));
});
test('actual movement and shuttle launch survive a turn boundary',()=>{
 const {s,moved,launched,events}=play({move:true,operations:true,shots:false});
 assert.equal(s.turn,5);assert.ok(moved&&launched);
 assert.notDeepEqual([s.ships[0].q,s.ships[0].r],[5,10]);
 const shuttle=s.shuttles.find(x=>x.carrierId==='a'&&x.slot===1);
 assert.equal(shuttle.status,'deployed');
 assert.ok(events.has('shuttle_launched:'+shuttle.id),JSON.stringify([...events].filter(e=>e.includes('shuttle'))));
});

test('guided blast resolution agrees with replay for basic and cluster rounds',()=>{
 for(const ammo of ['basic','cluster']){
  const {s,fired}=play({ammo});
  assert.equal(s.turn,5);assert.equal(fired,1);
  const remaining=s.ships[0].private_state.trial.weaponReadiness.weapon_1[1].ammo;
  assert.deepEqual(remaining,ammo==='basic'?{basic:9,penetrating:0,cluster:0}:{basic:9,penetrating:0,cluster:0});
  assert.ok(s.journal.some(e=>e.type==='damage_resolved'));
 }
});

test('Belt interceptors switch independently without an Earth Alliance web',()=>{
 const t=make().ships[0].private_state.trial,weapon=h.weapons.find(w=>w.id==='interceptor-mk-i');
 assert.deepEqual(modeSwitchingMounts(h).map(m=>m.id),['weapon_9','weapon_10']);
 assert.equal(guardianAllowsRole({weapon,trial:t,mountId:'weapon_9',role:'defensive'}),true);
 const switching=guardianPowerMode(t,2,'offensive','weapon_9',weapon);
 assert.deepEqual(switching,{mode:'switching',pendingMode:'offensive',readyTurn:3});
 t.guardianModes={...t.guardianModes,weapon_9:switching};
 assert.equal(guardianAllowsRole({weapon,trial:t,mountId:'weapon_9',role:'defensive'}),false);
 t.guardianModes.weapon_9=guardianPowerMode(t,3,'offensive','weapon_9',weapon);
 assert.equal(guardianAllowsRole({weapon,trial:t,mountId:'weapon_9',role:'offensive',target:{kind:'fighter-flight'}}),true);
 assert.equal(guardianAllowsRole({weapon,trial:t,mountId:'weapon_9',role:'offensive',target:{kind:'ship'}}),false);
 assert.equal(guardianAllowsRole({weapon,trial:t,mountId:'weapon_10',role:'defensive'}),true);
});
