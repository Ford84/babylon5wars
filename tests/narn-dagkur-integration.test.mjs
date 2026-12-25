import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
import {initialWeaponHistory} from '../shared/weapon-resolution.mjs';
import {initialiseBallisticLaunchers,launchOptions,commitShipBallistics,launcherProfile,powerBallisticLaunchers} from '../shared/ballistic-battle.mjs';
import {ballisticShipPreview} from '../shared/ballistic-ship-impact.mjs';
import {newCondition,criticalChecksForShip,finishShipTurn} from '../shared/ship-condition.mjs';
import {beginCriticals,advanceCriticals} from '../shared/guided-criticals.mjs';
import {createBattle,executeBattle,battleView,requiredActors} from '../shared/automated-battle.mjs';
import {runPassiveActions} from '../shared/battle-passive.mjs';
import {activeShuttles,activeFighterFlights,shuttleCombatUnit} from '../shared/vorchan-operations.mjs';
import {missileMagazineMarkers} from '../shared/missile-magazine-tracks.mjs';
const id='narn-dagkur-v1-2e-s9',h=hullProfile(id),enemy=hullProfile('narn-gquan-v3-2e-sf');
const players=[{user_id:'p1'},{user_id:'p2'}];
const roundTrip=s=>JSON.parse(JSON.stringify(s));
const unit=(h,id,owner,q,r,facing)=>({id,owner_id:owner,label:h.name,q,r,facing,speed:0,public_state:{libraryId:h.id},private_state:{trial:{libraryId:h.id,shipDataRevision:h.dataRevision,condition:newCondition(h.id),weaponReadiness:initialWeaponHistory(1,h.id),ballisticLaunchers:initialiseBallisticLaunchers(h),powerAllocation:{turn:1,deactivated:[],reactorShutdown:false},ewAllocation:{turn:1,offensive:{},defensive:0},fighterFlights:{}}}});
const units=s=>[...s.ships,...activeShuttles(s).map(shuttleCombatUnit),...activeFighterFlights(s)].map(x=>({...x,sameHexPrevious:s.approaches?.[x.id]??{}}));
function defaultAction(s,actor,view){
 let command;
 runPassiveActions({...s,passivePlayerId:actor},undefined,{requiredActors:x=>command?[]:requiredActors(x),attackShips:units,ccewEligible:x=>x.ships.filter(ship=>view.closeCombatOptions.some(o=>o.shipId===ship.id)),executeCommand:(x,who,action)=>{command=action;return {...x,journal:[]};}});
 assert.ok(command,'No default action for '+s.phase);return command;
}
test('Registered Dagkur uses eight independent basic missile launchers with own guidance and no ordinary fire',()=>{
 assert.ok(h?.selectable&&h.automaticCombatReady);
 const a=unit(h,'a','p1',3,10,0),b=unit(enemy,'b','p2',6,7,3),t=a.private_state.trial;
 assert.deepEqual(initialWeaponHistory(1,id),{});
 assert.equal(Object.keys(t.ballisticLaunchers).length,8);
 assert.ok(Object.values(t.ballisticLaunchers).every(l=>l.stored===20));
 const options=launchOptions(a,[a,b],1);assert.equal(options.length,8);
 assert.ok(options.every(o=>o.stored===1&&o.magazineCapacity===20&&o.magazineRemaining===20));
 const orders=[{mountId:'w_01',salvos:[{targetId:'b',mode:'normal',count:1}]}];
 const result=commitShipBallistics(a,[a,b],1,orders);assert.equal(result.salvos.length,1);assert.equal(result.trial.ballisticLaunchers.w_01.stored,19);assert.equal(result.trial.ballisticLaunchers.w_02.stored,20);
 const salvo=result.salvos[0];assert.equal(salvo.maximumTravelRange,45);assert.equal(salvo.ammunitionId,'basic-missile');
 t.ewAllocation.offensive.b=6;
 const preview=ballisticShipPreview({salvo,source:a,target:b,units:[a,b],turn:1});
 assert.ok(preview.ready);assert.equal(preview.breakdown.missileOffensive,3);assert.equal(preview.breakdown.fireControl,3);assert.equal(preview.breakdown.offensiveEW,0);
 const departed={...a,withdrawn:true};
 const unguided=ballisticShipPreview({salvo,source:departed,target:b,units:[departed,b],turn:1});
 assert.ok(unguided.ready);assert.equal(unguided.breakdown.fireControl,0);assert.equal(unguided.breakdown.missileOffensive,3);assert.equal(unguided.targetNumber,preview.targetNumber-3);
 const next=powerBallisticLaunchers(result.trial,h,2,{deactivated:[],reactorShutdown:false});
 assert.equal(next.ballisticLaunchers.w_01.stored,19);
 const a2={...a,private_state:{trial:next}};assert.ok(!launchOptions(a2,[a2,b],2).some(o=>o.mountId==='w_01'));
 const third=powerBallisticLaunchers(next,h,3,{deactivated:[],reactorShutdown:false});
 const a3={...a,private_state:{trial:third}};assert.ok(launchOptions(a3,[a3,b],3).some(o=>o.mountId==='w_01'&&o.magazineRemaining===19));
 t.condition.effects.weapons.w_01={rangeLoss:1,damageLoss:2};
 assert.equal(launcherProfile(h.weaponMounts[0],t).maximumLaunchRange,12);assert.equal(launcherProfile(h.weaponMounts[0],t).maximumTravelRange,36);
});
test('Actual Dagkur guided combat launches on turns one and three, persists rounds and resolves ballistic damage',()=>{
 const rows=[unit(h,'a','p1',14,13,0),unit(enemy,'b','p2',17,10,3)].map(x=>({...x,private_state:{trial:{libraryId:x.public_state.libraryId,shipDataRevision:1,fighterFlights:{}}}}));
 let s=createBattle(rows,players,'standard',{operations:true,combatFlow:'guided',initialDie:()=>2}),steps=0;
 const launches=[],journal=[];
 const die=(sides,context)=>sides===20&&context?.label?.includes('Hit Location')?13:sides===20?1:Math.min(2,sides);
 while(s.status==='active'&&s.turn<=3&&steps++<1000){
  const actor=requiredActors(s)[0];assert.ok(actor);
  const view=battleView(s,actor);let action=defaultAction(s,actor,view);
  assert.ok(view.ships.filter(x=>x.owner_id!==actor).every(x=>x.private_state===undefined));
  if(actor==='p1'&&s.phase==='ballistic_launch'){
   const mount=view.ballisticOptions.find(x=>x.shipId==='a'&&x.mountId==='w_01');
   if(s.turn===2)assert.equal(mount,undefined);
   else{assert.ok(mount);assert.equal(mount.magazineRemaining,s.turn===1?20:19);action={...action,orders:[{mountId:'w_01',salvos:[{targetId:'b',mode:'normal',count:1}]}]};launches.push(s.turn);}
  }
  try{s=executeBattle(roundTrip(s),actor,action,die);}catch(e){throw Error('Dagkur turn '+s.turn+' '+s.phase+' '+JSON.stringify(action)+': '+e.message,{cause:e});}
  journal.push(...s.journal);
 }
 assert.equal(s.turn,4,JSON.stringify({phase:s.phase,steps,status:s.status,diceRequest:s.diceRequest,ballisticPending:s.ballisticPending,pending:s.pending,actors:requiredActors(s),lastEvents:journal.slice(-8)}));assert.deepEqual(launches,[1,3]);
 assert.equal(s.ships.find(x=>x.id==='a').private_state.trial.ballisticLaunchers.w_01.stored,18);
 assert.equal(s.ships.find(x=>x.id==='a').private_state.trial.ballisticLaunchers.w_02.stored,20);
 const owner=battleView(s,'p1').ships.find(x=>x.id==='a'),opponent=battleView(s,'p2').ships.find(x=>x.id==='a');
 assert.equal(missileMagazineMarkers(h,owner.private_state.trial.ballisticLaunchers).filter(x=>x.marked).length,2);
 assert.equal(missileMagazineMarkers(h,opponent.private_state?.trial?.ballisticLaunchers).length,0);
 assert.ok(journal.some(e=>e.type==='ballistic_attacks_rolled'&&e.attacks.some(a=>a.hits===1)));
 assert.ok(journal.some(e=>e.type==='ballistic_damage_resolved'&&e.outcomes.some(o=>o.trace.length)));
});
test('Natural twenty on a destroyed Dagkur rack resolves identical guided and automatic internal raking damage',()=>{
 const a=unit(h,'a','p1',3,10,0),t=a.private_state.trial;
 t.ballisticLaunchers.w_01.stored=12;t.ballisticLaunchers.w_01.online=false;t.ballisticLaunchers.w_01.chargedTurns=0;
 t.condition.damage.tracks.w_01.marked=h.scs.systems.find(x=>x.id==='w_01').boxes;
 t.condition.damage.criticalCandidates=['w_01'];
 assert.equal(criticalChecksForShip(t,1)[0].kind,'magazine');
 const s={ships:[a],turn:1,phase:'fire_resolution',journal:[]};
 assert.equal(beginCriticals(s),true);
 const act=(type,stage,die,value)=>advanceCriticals(s,'p1',{type,stage,checkId:s.criticalResolution.check.id,...(value===undefined?{}:{value})},die);
 act('critical-roll','critical_roll',()=>20);
 act('critical-ok','critical_result',()=>13);
 for(let i=0;s.criticalResolution&&i<40;i++){
  const stage=s.criticalResolution.stage,p=s.criticalResolution.magazinePending;
  act(stage==='magazine_choice'?'critical-choice':'critical-roll',stage,()=>13,stage==='magazine_choice'?p.choices[0]:undefined);
 }
 assert.equal(s.criticalResolution,null);
 assert.equal(s.criticalResults[0].magazineExplosion.damage,60);
 assert.deepEqual(s.criticalResults[0].magazineExplosion.volleys,Array(6).fill(10));
 assert.ok(s.criticalResults[0].magazineTrace.length);
 assert.equal(a.private_state.trial.ballisticLaunchers.w_01.stored,0);
 assert.equal(a.private_state.trial.ballisticLaunchers.w_02.stored,20);
 let i=0;const auto=finishShipTurn(t,1,()=>i++===0?20:13);
 assert.deepEqual(auto.results[0].magazineTrace,s.criticalResults[0].magazineTrace);
 assert.equal(auto.trial.ballisticLaunchers.w_01.stored,0);
});
