import {beginCriticals,advanceCriticals,criticalView} from '../shared/guided-criticals.mjs';
import {applyFlashSystem} from '../shared/vorchan-damage.mjs';
import {hangarBayStates} from '../shared/hangar-bays.mjs';
import {hullProfile} from '../shared/vorchar.mjs';
import test from 'node:test';import assert from 'node:assert/strict';
import {createBattle,executeBattle,battleView} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {weaponReadiness} from '../shared/weapon-readiness.mjs';
import {criticalChecksForShip,newCondition,finishShipTurn,resolveShipCritical} from '../shared/ship-condition.mjs';
import {criticalTable,locationTable} from '../shared/rule-tables.mjs';
function ready(){
 let s=createBattle(['a','b'].map((id,i)=>({id,owner_id:'p'+(i+1),label:id,q:3+i*3,r:10-i*3,facing:i*3,private_state:{trial:newVorchanTrialState(id,'p'+(i+1),3+i*3,10-i*3,i*3)}})),[{user_id:'p1'},{user_id:'p2'}]);
 for(const p of ['p1','p2'])s=executeBattle(s,p,{type:'power'});s=executeBattle(s,'p1',{type:'initiative'},()=>1);s=executeBattle(s,'p2',{type:'initiative'},()=>20);
 for(const p of ['p1','p2'])s=executeBattle(s,p,{type:'ew'});for(const p of s.moveOrder)s=executeBattle(s,p,{type:'movement-done'});return s;
}
function begin(s){for(const p of ['p1','p2'])s=executeBattle(s,p,{type:'fire',fire:{shots:[]}});return s;}
function cmd(s,type,die=()=>1,who=s.criticalResolution.actorId){const r=s.criticalResolution;return executeBattle(s,who,{type,stage:r.stage,checkId:r.check.id},die);}
test('critical phase waits for defender rolls, separate engine follow-up and acknowledgement; saves without rerolling',()=>{
 let s=ready(),t=s.ships[1].private_state.trial;t.condition.damage.tracks.engine.marked=8;t.condition.damage.criticalCandidates=['engine'];s=begin(s);
 assert.equal(s.phase,'critical_resolution');assert.equal(s.turn,1);assert.equal(s.criticalResolution.actorId,'p2');
 assert.throws(()=>cmd(s,'critical-roll',()=>20,'p1'),/Wait/);
 s=cmd(s,'critical-roll',()=>20);assert.equal(s.criticalResolution.result.total,28);assert.equal(s.criticalResolution.requiresSecondary,true);assert.equal(s.ships[1].private_state.trial.condition.effects.engineLoss,0);
 const saved=JSON.parse(JSON.stringify(s));assert.deepEqual(battleView(saved,'p1').criticalResolution,battleView(s,'p2').criticalResolution);
 assert.throws(()=>cmd(saved,'critical-roll'),/Invalid/);s=cmd(saved,'critical-ok',()=>{throw Error('OK cannot roll');});assert.equal(s.criticalResolution.stage,'secondary_roll');
 s=cmd(s,'critical-roll',()=>15);assert.equal(s.criticalResolution.result.secondaryRoll,15);assert.equal(s.turn,1);
 s=cmd(s,'critical-ok',()=>{throw Error('OK cannot roll');});assert.equal(s.turn,2);assert.equal(s.phase,'power');assert.equal(s.ships[1].private_state.trial.condition.effects.engineLoss,2);assert.deepEqual(s.ships[1].private_state.trial.condition.effects.engineShort,{turn:2,mode:'runaway'});
 assert.ok(s.journal.some(e=>e.type==='critical_checks'&&e.results[0]?.secondaryRoll===15));
});
test('damage and overthrust criticals remain separate and include the correct damage plus excess modifiers',()=>{
 let s=ready(),t=s.ships[0].private_state.trial;t.condition.damage.tracks.aft_port_thrust.marked=1;t.condition.damage.criticalCandidates=['aft_port_thrust'];t.movement.thrusterLedger.aft_port_thrust={rating:5,used:6};s=begin(s);
 const seen=[];while(s.criticalResolution){const r=s.criticalResolution;if(r.stage.endsWith('_roll')){s=cmd(s,'critical-roll',()=>1);seen.push([s.criticalResolution.result.kind,s.criticalResolution.result.modifier]);}else s=cmd(s,'critical-ok');}
 assert.deepEqual(seen,[['damage',1],['overthrust',2]]);assert.equal(s.turn,2);
});
test('passive ship rolls automatically but leaves each critical result for the human to review',()=>{
 let s=ready();s.passivePlayerId='p2';const t=s.ships[1].private_state.trial;t.condition.damage.tracks.sensors.marked=1;t.condition.damage.criticalCandidates=['sensors'];
 s=executeBattle(s,'p1',{type:'fire',fire:{shots:[]}},()=>1);assert.equal(s.phase,'critical_resolution');assert.equal(s.criticalResolution.stage,'critical_result');assert.equal(s.criticalResolution.rollerId,'p2');assert.equal(s.criticalResolution.actorId,'p1');assert.equal(s.turn,1);
 s=cmd(s,'critical-ok');assert.equal(s.turn,2);
});
test('twin-array special critical removes one gun, then the mount, instead of applying the generic 20+ effect',()=>{
 let t=ready().ships[0].private_state.trial;t.condition.damage.tracks.twin_nose_port.marked=1;
 const check={systemId:'twin_nose_port',kind:'damage',excess:0};let r=resolveShipCritical(t,1,check,19);t=r.trial;
 assert.deepEqual(t.condition.effects.weapons.twin_nose_port.destroyedGuns,[2]);assert.equal(t.condition.effects.weapons.twin_nose_port.damageLoss,0);
 assert.equal(weaponReadiness({trial:t,turn:1,mountId:'twin_nose_port',gun:2}).ready,false);assert.equal(weaponReadiness({trial:t,turn:1,mountId:'twin_nose_port',gun:1}).ready,true);
 r=resolveShipCritical(t,2,check,19);assert.equal(r.trial.condition.damage.tracks.twin_nose_port.marked,6);
});
test('rule summaries contain the exact location ranges and distinguish twin-array and engine follow-up tables',()=>{
 assert.deepEqual(locationTable('forward').find(x=>x[2]==='primary'),[19,20,'primary']);assert.equal(criticalTable('twin_nose_port').at(-1)[0],20);assert.equal(criticalTable('plasma_forward').at(-1)[0],25);assert.deepEqual(criticalTable('engine',true).map(x=>x.slice(0,2)),[[1,14],[15,20]]);
});

function stationTrial(libraryId='civilian-freedom-station-2258'){
 return {libraryId,condition:newCondition(libraryId)};
}
function hitStructure(t,systemId='forward_structure',damage=6){
 t.condition.damage=applyFlashSystem({state:t.condition.damage,systemId,damage}).state;
}
test('external rails use one natural d20 per damaged supporting block each turn',()=>{
 for(const id of ['civilian-freedom-station','civilian-freedom-station-2258']){
  const t=stationTrial(id);
  hitStructure(t,'forward_structure',1);
  assert.deepEqual(criticalChecksForShip(t,1),[]);
  hitStructure(t);hitStructure(t);hitStructure(t,'port_structure');
  const rolls=[15,16];
  const {trial,results}=finishShipTurn(t,1,size=>{assert.equal(size,20);return rolls.shift();});
  assert.deepEqual(results.map(r=>[r.systemId,r.kind,r.modifier,r.total,r.destroyedRail]),[
   ['forward_structure','external-rail',0,15,undefined],
   ['port_structure','external-rail',0,16,'hangar_port']
  ]);
  assert.deepEqual(criticalChecksForShip(trial,2),[]);
  hitStructure(trial,'port_structure');
  assert.deepEqual(criticalChecksForShip(trial,2),[]);
  hitStructure(trial);
  assert.equal(criticalChecksForShip(trial,2).length,1);
 }
});
test('guided rail destruction waits for acknowledgement, spares deployed fighters, shuttles and internal bays',()=>{
 const t=stationTrial();
 hitStructure(t);
 const ship={id:'s',owner_id:'p',private_state:{trial:t}};
 const flight=(id,hangarBayId,status='aboard')=>({id,hangarBayId,carrierId:'s',status,flightType:'raider-delta-v-v2-2e-rpp',fighters:[{slot:1,damage:0}]});
 const s={turn:1,ships:[ship],journal:[],shuttles:[{id:'sh',carrierId:'s',status:'aboard',hangarBayId:'hangar_forward'}],
  fighterFlights:[flight('a','hangar_forward'),flight('b','hangar_forward','deployed'),flight('c','hangar_port')]};
 assert.equal(beginCriticals(s),true);
 const view=criticalView(s,'p');
 assert.equal(view.check.modifier,0);
 assert.deepEqual(view.modifierBreakdown,{});
 const checkId=view.check.id;
 assert.equal(advanceCriticals(s,'p',{type:'critical-roll',stage:'critical_roll',checkId},()=>20),false);
 assert.equal(s.fighterFlights[0].status,'aboard');
 const saved=JSON.parse(JSON.stringify(s));
 assert.equal(advanceCriticals(saved,'p',{type:'critical-ok',stage:'critical_result',checkId},()=>assert.fail('unexpected extra roll')),true);
 assert.deepEqual(saved.fighterFlights.map(f=>f.status),['destroyed','deployed','aboard']);
 assert.equal(saved.shuttles[0].status,'aboard');
 assert.equal(saved.journal.filter(e=>e.type==='fighter_lost_in_hangar').length,1);
 const bays=hangarBayStates(hullProfile(t.libraryId),saved.ships[0].private_state.trial);
 const rail=bays.find(b=>b.systemId==='hangar_forward');
 assert.deepEqual([rail.fighters,rail.capacity,rail.shuttles],[0,1,1]);
 assert.equal(bays.find(b=>b.systemId==='hangar_forward_2').fighters,6);
});

test('TFS5D.2B.5 rail critical integrates structure damage, fighter inventory and mandatory capacity',()=>{
 for(const libraryId of ['civilian-freedom-station','civilian-freedom-station-2258']){
  const trial=stationTrial(libraryId);
  hitStructure(trial,'forward_structure');
  const check=criticalChecksForShip(trial,1).find(x=>x.kind==='external-rail');
  assert.ok(check);
  const miss=resolveShipCritical(trial,1,check,15);
  assert.equal(miss.result.destroyedRail,undefined);
  assert.equal(miss.trial.condition.effects.hangarBays?.hangar_forward?.railDestroyed,undefined);
  const hit=resolveShipCritical(trial,1,check,16);
  assert.equal(hit.result.modifier,0);
  assert.equal(hit.result.total,16);
  assert.equal(hit.result.destroyedRail,'hangar_forward');
  const saved=JSON.parse(JSON.stringify(hit.trial));
  const bays=hangarBayStates(hullProfile(libraryId),saved);
  const forward=bays.find(b=>b.systemId==='hangar_forward');
  assert.equal(forward.railDestroyed,true);
  assert.equal(forward.fighters,0);
  assert.equal(forward.shuttles,1);
  assert.equal(forward.capacity,1);
  assert.equal(bays.find(b=>b.systemId==='hangar_port').fighters,6);
  if(libraryId.endsWith('2258'))assert.equal(bays.find(b=>b.systemId==='hangar_forward_2').fighters,6);
  assert.equal(criticalChecksForShip(saved,2).some(x=>x.kind==='external-rail'&&x.systemId==='forward_structure'),false);
 }
});
test('TFS5D.2B.5 whole-rail loss destroys only aboard fighters, not shuttles or deployed craft',()=>{
 const t=stationTrial();
 hitStructure(t);
 const ship={id:'s',owner_id:'p',private_state:{trial:t}};
 const f=(id,bayId,status='aboard')=>({id,carrierId:'s',hangarBayId:bayId,status,flightType:'raider-delta-v-v2-2e-rpp',fighters:[{slot:1,damage:0},{slot:2,damage:0}]});
 const s={turn:1,phase:'critical_resolution',ships:[ship],journal:[],shuttles:[{id:'sh',carrierId:'s',hangarBayId:'hangar_forward',status:'aboard'}],fighterFlights:[f('lost','hangar_forward'),f('away','hangar_forward','deployed'),f('safe','hangar_port')]};
 assert.equal(beginCriticals(s),true);
 const checkId=s.criticalResolution.check.id;
 advanceCriticals(s,'p',{type:'critical-roll',stage:'critical_roll',checkId},()=>16);
 assert.equal(s.fighterFlights[0].status,'aboard');
 advanceCriticals(s,'p',{type:'critical-ok',stage:'critical_result',checkId},()=>assert.fail('rail critical must not reroll'));
 assert.deepEqual(s.fighterFlights.map(x=>x.status),['destroyed','deployed','aboard']);
 assert.deepEqual(s.fighterFlights[0].fighters.map(x=>x.destroyed),[true,true]);
 assert.equal(s.shuttles[0].status,'aboard');
 assert.equal(s.journal.filter(x=>x.type==='fighter_lost_in_hangar').length,2);
 assert.equal(s.journal.some(x=>x.type==='external_rail_escape_rolled'),false);
 const restored=JSON.parse(JSON.stringify(s));
 assert.equal(restored.ships[0].private_state.trial.condition.effects.hangarBays.hangar_forward.railDestroyed,true);
 assert.equal(restored.fighterFlights[0].fighters.every(x=>x.destroyed),true);
});
