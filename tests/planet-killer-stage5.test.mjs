// Full registered-hull scenario acceptance. No stub hull, fabricated phase,
// injected battle damage or bypass of the normal command dispatcher.
import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
import {validateFleet} from '../shared/fleet-setup.mjs';
import {createBattle,executeBattle,battleView,requiredActors,SCENARIO_RULES} from '../shared/automated-battle.mjs';
import {runPassiveActions} from '../shared/battle-passive.mjs';
import {activeShuttles,activeFighterFlights,shuttleCombatUnit} from '../shared/vorchan-operations.mjs';
import {planetCrackerAvailable} from '../shared/planet-cracker-battle.mjs';
import {effectiveCondition,newCondition,projectTrial,criticalChecksForShip} from '../shared/ship-condition.mjs';
import {scsDamageMarkers} from '../shared/scs-markers.mjs';
import {createVorlonPower} from '../shared/vorlon-power.mjs';
import {planetCrackerReadiness} from '../shared/planet-cracker-beam.mjs';
const PK='vorlon-planet-killer-v2-2e-sf',V='centauri-vorchan-v3-2e-sf';
const players=[{user_id:'p1'},{user_id:'p2'}];
const trial=x=>x.private_state.trial;
const subject=s=>s.ships.find(x=>x.id==='pk');
const copy=s=>JSON.parse(JSON.stringify(s));
const units=s=>[...s.ships,...activeShuttles(s).map(shuttleCombatUnit),...activeFighterFlights(s)].map(x=>({...x,sameHexPrevious:s.approaches?.[x.id]??{}}));
const die=(n,ctx)=>n===20?(ctx?.label?.includes('Initiative')?(ctx.actorId==='p1'?2:19):ctx?.label?.includes('Primary')?8:ctx?.label?.includes('Location')?16:1):n;
const object=(id,kind,hexes,hazardIds=[])=>({id,kind,label:id,hexes,hazardIds});
const hex=(q,r=10)=>({q,r});
function fixture({readyTurn=1,extraEnemy=false,opposingBeam=false,combatFlow='guided',clearReturnLane=false}={}){
 const specs=[{id:'pk',ownerId:'p1',catalogId:PK,q:5,r:10,facing:1},{id:'victim',ownerId:'p2',catalogId:opposingBeam?PK:V,q:clearReturnLane?6:9,r:10,facing:4},...(extraEnemy?[{id:'outside',ownerId:'p2',catalogId:V,q:13,r:10,facing:4}]:[])];
 const entries=validateFleet(specs.map(({id,...e})=>({...e,speed:0,fighterFlights:{}})),players,'standard','free');
 const rows=entries.map((e,i)=>{const h=hullProfile(e.catalogId);return {id:specs[i].id,label:h.name,owner_id:e.ownerId,q:e.q,r:e.r,facing:e.facing,speed:e.speed,private_state:{trial:{libraryId:h.id,shipDataRevision:h.dataRevision,fighterFlights:e.fighterFlights}}};});
 const scenario={...SCENARIO_RULES,vorlonStartingCharge:{pk:{power_capacitor:0}},terrainHazards:[{id:'planet-linked',type:'asteroid',hexes:[hex(6,11)]},{id:'star-linked',type:'asteroid',hexes:[hex(8,11)]},{id:'unlinked',type:'asteroid',hexes:[hex(7),hex(7,11)]}],planetCracker:{readyTurn,objects:[object('planet','planet',[hex(clearReturnLane?9:6),hex(6,11)],['planet-linked']),object('star','star',[hex(8)],['star-linked']),object('moon','moon',[hex(10)]),object('dust','dust',[hex(7)])]}};
 return createBattle(rows,players,'standard',{operations:true,combatFlow,scenario});
}
function defaultCommand(s,actor,view){let cmd;
 runPassiveActions({...s,passivePlayerId:actor},die,{requiredActors:x=>cmd?[]:requiredActors(x),attackShips:units,ccewEligible:x=>x.ships.filter(ship=>view.closeCombatOptions.some(o=>o.shipId===ship.id)),executeCommand:(x,who,action)=>{cmd=action;return {...x,journal:[]};}});
 assert.ok(cmd,s.phase);return cmd;
}
function play(initial,{fireTurn=1,returnFire=false,stop=s=>s.status==='finished',mutual=false}={}){
 let s=initial;const events=[],observations=[];let steps=0,committed=0,hidden=0,returnOrders=0;
 while(!stop(s)&&steps++<400){
  const actor=requiredActors(s)[0];assert.ok(actor,s.turn+' '+s.phase);
  const view=battleView(s,actor),cmd=defaultCommand(s,actor,view);
  assert.ok(view.ships.filter(x=>x.owner_id!==actor).every(x=>x.private_state===undefined));
  const acting=s.ships.find(x=>x.id===cmd.shipId);
  if(cmd.type==='power'&&acting&&trial(acting).libraryId===PK)cmd.shutdown=false;
  if(cmd.type==='ew'&&actor==='p2'&&returnFire&&s.turn===fireTurn)cmd.offensive={pk:4};
  if(cmd.type==='fire'&&acting&&trial(acting).libraryId===PK){
   const option=view.planetCrackerOptions.find(o=>o.shipId===acting.id);
   assert.equal(option?.ready,true);assert.ok(s.turn>=fireTurn);
   assert.ok(!battleView(s,actor==='p1'?'p2':'p1').planetCrackerOptions.some(o=>o.shipId===acting.id));
   if(s.turn===fireTurn&&(actor==='p1'||mutual)){
    const invalid={...cmd,fire:{shots:[],planetCracker:true,targetId:'victim'}};
    assert.throws(()=>executeBattle(copy(s),actor,invalid,die),/only a fire or hold/);
    cmd.fire={shots:[],planetCracker:true};committed++;
    const charge=trial(acting).vorlonPower.capacitors.power_capacitor.charge;
    if(actor==='p1'){assert.equal(charge,fireTurn*10);assert.equal(trial(acting).vorlonPower.recharged,true);}
    observations.push({turn:s.turn,charge,shipId:acting.id,hexes:option.hexes});
   }
  }else if(cmd.type==='fire'&&acting?.id==='victim'&&returnFire&&s.turn===fireTurn){
   cmd.fire={shots:[{shipId:'victim',targetId:'pk',mountId:'plasma_forward',gun:1,role:'offensive',chargeTurns:3,order:1}]};returnOrders++;
  }
  const before=s;
  try{s=executeBattle(copy(s),actor,cmd,die);}catch(e){throw Error('Stage 5 turn '+before.turn+' '+before.phase+' '+actor+' '+JSON.stringify(cmd)+': '+e.message,{cause:e});}
  if(cmd.fire?.planetCracker&&s.phase==='fire_commit'){
   const other=actor==='p1'?'p2':'p1';assert.ok(!battleView(s,other).declarations.some(d=>d.playerId===actor));hidden++;
   assert.equal(s.planetCrackerFired[acting.id],undefined);
  }
  events.push(...s.journal);s=copy(s);
 }
 assert.ok(stop(s),'Scenario failed to reach expected terminal state: '+s.turn+' '+s.phase);
 return {s,events,observations,committed,hidden,returnOrders,steps};
}
for(const combatFlow of ['guided','automatic'])test('registered '+combatFlow+' battle: delayed beam, simultaneous conventional fire, victory and actual damage',()=>{
 const result=play(fixture({readyTurn:2,combatFlow,clearReturnLane:true}),{fireTurn:2,returnFire:true});
 const {s,events}=result;assert.equal(s.status,'finished');assert.equal(s.winner,'p1');assert.equal(result.committed,1);assert.ok(result.hidden>=1);assert.equal(result.returnOrders,1);
 const beams=events.filter(e=>e.type==='planet_cracker_fired');assert.equal(beams.length,1);assert.equal(beams[0].turn,2);assert.deepEqual(beams[0].hexes,[6,7,8,9].map(q=>hex(q)));assert.deepEqual(beams[0].removedUnits,['victim']);assert.deepEqual(beams[0].removedObjects,['planet']);
 const ordinary=events.filter(e=>e.type==='weapons_fired').flatMap(e=>e.attacks);assert.ok(ordinary.some(a=>a.shipId==='victim'&&a.targetId==='pk'&&a.hit&&a.damageDice.length>0),'Simultaneous conventional return fire must actually hit');
 assert.ok(!ordinary.some(a=>a.shipId==='pk'),'Special beam must not enter ordinary attack rolls');
 const pk=subject(s),damage=trial(pk).condition.damage;assert.ok(Object.values(damage.tracks).some(t=>t.marked>0),'Physical return fire must mark the registered SCS');
 assert.ok(scsDamageMarkers(damage,PK).length>0);assert.equal(s.planetCrackerFired.pk,2);
 const victim=s.ships.find(x=>x.id==='victim');assert.ok(victim.planetCrackerRemoved&&victim.escapeResolved&&effectiveCondition(trial(victim),s.turn).shipDestroyed);
 const shuttles=s.shuttles.filter(x=>x.carrierId==='victim');assert.ok(shuttles.length);assert.ok(shuttles.every(x=>x.status==='destroyed'&&x.planetCrackerRemoved));
 assert.deepEqual(s.scenario.planetCracker.objects.map(x=>x.id),['star','moon','dust']);assert.deepEqual(s.scenario.terrainHazards.map(x=>x.id),['star-linked','unlinked']);assert.deepEqual(s.scenario.terrainHazards.find(x=>x.id==='unlinked').hexes,[hex(7,11)]);
 assert.ok(events.some(e=>e.type==='battle_finished'));assert.equal(battleView(copy(s),'p1').winner,'p1');assert.throws(()=>executeBattle(copy(s),'p1',{type:'fire',fire:{shots:[],planetCracker:true}},die),/finished/);
 console.log('PLANET_KILLER_ACCEPTANCE '+JSON.stringify({combatFlow,steps:result.steps,turn:s.turn,winner:s.winner,charge:result.observations[0].charge,beams:beams.length,conventionalShots:ordinary.length}));
});
test('surviving opponent permits a later turn but never another beam; spent state survives serialization',()=>{
 const {s,events,committed}=play(fixture({extraEnemy:true}),{stop:s=>s.turn>=3||s.status==='finished'});
 assert.equal(s.status,'active');assert.ok(s.turn>=3);assert.equal(committed,1);assert.equal(s.planetCrackerFired.pk,1);assert.equal(planetCrackerAvailable(copy(s),subject(s)),false);
 assert.equal(s.ships.find(x=>x.id==='outside').planetCrackerRemoved,undefined);assert.equal(events.filter(x=>x.type==='planet_cracker_fired').length,1);
 assert.ok(events.some(x=>x.type==='fire_automatic'&&x.shipId==='pk'&&x.turn===2),'Spent beam must be automatically skipped in later fire phase');
});
test('two real registered Planet-Killers firing simultaneously settle as mutual destruction',()=>{
 const {s,events,committed}=play(fixture({opposingBeam:true}),{mutual:true});
 assert.equal(committed,2);assert.equal(s.status,'finished');assert.equal(s.winner,null);assert.ok(s.ships.every(x=>x.planetCrackerRemoved));assert.deepEqual(s.planetCrackerFired,{pk:1,victim:1});assert.equal(events.filter(x=>x.type==='planet_cracker_fired').length,2);
});
test('registered damage projections preserve weighted cells, damaged capacitor limits and beam independence',()=>{
 const hull=hullProfile(PK),condition=newCondition(PK);
 condition.damage.tracks.power_capacitor.marked=25;condition.damage.tracks.forward_structure.marked=15;condition.damage.tracks.planet_cracker_beam.marked=109;condition.damage.criticalCandidates=['planet_cracker_beam'];
 const t=projectTrial({libraryId:PK,condition,vorlonPower:createVorlonPower(hull,{power_capacitor:100})},1);
 assert.equal(t.vorlonPower.capacitors.power_capacitor.intact,75);assert.equal(t.vorlonPower.capacitors.power_capacitor.charge,75);
 const marks=scsDamageMarkers(t.condition.damage,PK).filter(x=>x.systemId==='forward_structure');assert.equal(marks.reduce((n,x)=>n+(x.markedDamagePoints??1),0),15);assert.ok(marks.some(x=>x.damageCapacity===10));
 assert.equal(planetCrackerReadiness({hull,damage:t.condition.damage,turn:1}).ready,true);assert.ok(!criticalChecksForShip(t,1).some(x=>x.systemId==='planet_cracker_beam'));
 t.condition.damage.tracks.planet_cracker_beam.marked=110;assert.equal(planetCrackerReadiness({hull,damage:t.condition.damage,turn:1}).reason,'beam-destroyed');
 t.condition.damage.tracks.planet_cracker_beam.marked=0;t.condition.damage.tracks.command.marked=28;assert.equal(planetCrackerReadiness({hull,damage:t.condition.damage,turn:1}).reason,'command-destroyed');
});
