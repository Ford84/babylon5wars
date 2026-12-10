import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
import {fighterPurchase} from '../shared/fleet-setup.mjs';
import {fighterOptionsForCarrier,fighterComplementBoxes} from '../shared/fighter-catalog.mjs';
import {createBattle} from '../shared/automated-battle.mjs';
import {hangarOptions,applyHangar} from '../shared/carrier-operations.mjs';
const H='vorlon-heavy-fighter-v2-2e-sf',A='vorlon-assault-fighter-v2-2e-sf2',C='vorlon-light-carrier-v2-2e-sf';
const h=hullProfile(C),members=[{user_id:'p1'},{user_id:'p2'}];
function start(selection){
 const purchase=fighterPurchase(h,selection,{}, {stagedAssault:true});
 const rows=[{id:'carrier',label:h.name,owner_id:'p1',q:5,r:10,facing:1,speed:0,private_state:{trial:{libraryId:C,shipDataRevision:h.dataRevision,fighterFlights:{}}}},{id:'enemy',label:'Vorchan',owner_id:'p2',q:9,r:10,facing:4,speed:0,private_state:{trial:{libraryId:'centauri-vorchan-v3-2e-sf',shipDataRevision:hullProfile('centauri-vorchan-v3-2e-sf').dataRevision,fighterFlights:{}}}}];
 const s=createBattle(rows,members,'standard',{operations:true,combatFlow:'guided'});
 // Internal fixture injects exact purchase records, never accepts unreviewed
 // selections on a live fleet route.
 const ship=s.ships[0];ship.private_state.trial.fighterComplement=purchase.flights;
 s.fighterFlights=purchase.flights.map((f,i)=>({...f,id:'af'+i,kind:'fighter-flight',owner_id:'p1',carrierId:ship.id,label:f.flightType+' '+i,status:'aboard',q:ship.q,r:ship.r,facing:ship.facing,motionFacing:ship.facing,speed:ship.speed}));
 return {s,ship};
}
test('staged individual purchase mixes six ordinary fighters and three Assault Fighters in twelve boxes',()=>{
 const p=fighterPurchase(h,{[H]:1,[A]:3},{},{stagedAssault:true});
 assert.equal(p.count,9);assert.equal(p.points,1935);assert.equal(p.hangarBoxes,12);assert.equal(fighterComplementBoxes(p.flights),12);
 assert.equal(p.flights.length,4);assert.ok(p.flights.filter(f=>f.flightType===A).every(f=>f.fighters.length===1));
 assert.throws(()=>fighterPurchase(h,{[A]:7},{},{stagedAssault:true}));
 assert.throws(()=>fighterPurchase(h,{[H]:1,[A]:4},{},{stagedAssault:true}));
 assert.equal(fighterPurchase(h,{[A]:1}).points,295);
 assert.ok(fighterOptionsForCarrier(h).some(f=>f.id===A));
 assert.throws(()=>fighterPurchase(hullProfile('centauri-primus-v3-2e-sf'),{[A]:1},{},{stagedAssault:true}));
});
test('launch and recover individual craft, retain damage and weighted occupancy',()=>{
 const {s,ship}=start({[H]:1,[A]:3});let o=hangarOptions(s,ship);
 assert.equal(o.occupiedBoxes,13);assert.equal(o.lossRequired,0);
 const id=o.fighterAboard.find(f=>f.individual).id;
 applyHangar(s,ship,{launchFighters:[id]});const f=s.fighterFlights.find(x=>x.id===id);
 assert.equal(f.status,'deployed');assert.equal(f.fighters.length,1);assert.equal(f.q,ship.q);assert.equal(hangarOptions(s,ship).occupiedBoxes,11);
 f.fighters[0].damage=4;s.turn=2;o=hangarOptions(s,ship);const recover=o.fighterSupport.recover.find(x=>x.flightId===id);assert.equal(recover.boxes,2);
 applyHangar(s,ship,{recoverFighters:[recover.id]});
 const landed=s.fighterFlights.find(x=>x.id!==id&&x.flightType===A&&x.status==='aboard'&&x.fighters[0].damage===4);
 assert.ok(landed);assert.equal(landed.fighters.length,1);assert.equal(hangarOptions(s,ship).occupiedBoxes,13);
});
test('two-box losses and limited autonomy use exact individual craft',()=>{
 const {s,ship}=start({[A]:6});let o=hangarOptions(s,ship);
 assert.equal(o.occupiedBoxes,13);
 const f=o.fighterAboard[0];ship.private_state.trial.condition.damage.tracks.hangar.marked=2;
 o=hangarOptions(s,ship);assert.equal(o.lossRequired,2);
 const loss=o.lossOptions.find(x=>x.boxes===2);applyHangar(s,ship,{loss:[loss.id]});assert.equal(s.fighterFlights.find(x=>x.id===loss.flightId).status,'destroyed');
 s.turn=2;ship.private_state.trial.vorlonAutonomous=true;
 const id=hangarOptions(s,ship).fighterAboard[0].id;applyHangar(s,ship,{launchFighters:[id]});
 assert.equal(s.fighterFlights.find(x=>x.id===id).status,'aboard');s.turn=3;applyHangar(s,ship,{});
 assert.equal(s.fighterFlights.find(x=>x.id===id).status,'deployed');
 assert.ok(!hangarOptions(s,ship).fighterSupport.combine.length);
});

import {processFighterRepairs} from '../shared/fighter-repair.mjs';
test('optional repair recovery cannot fit a two-box Assault Fighter into a one-box gap',()=>{
 const {s,ship}=start({[A]:6});const id=hangarOptions(s,ship).fighterAboard[0].id;
 applyHangar(s,ship,{launchFighters:[id]});
 const f=s.fighterFlights.find(x=>x.id===id);f.fighters[0].droppedOut=true;f.fighters[0].damage=23;
 s.scenario={...s.scenario,fighterRepair:true};s.turn=2;
 ship.private_state.trial.condition.damage.tracks.hangar.marked=1;
 const deps={hangarOptions,live:x=>!x.withdrawn,record:(state,type,data)=>state.journal.push({type,...data})};
 processFighterRepairs(s,deps);assert.equal(f.fighters[0].recovery,undefined);
 ship.private_state.trial.condition.damage.tracks.hangar.marked=0;s.turn=3;
 processFighterRepairs(s,deps);assert.equal(f.fighters[0].recovery.carrierId,ship.id);
 s.turn=4;processFighterRepairs(s,deps);
 assert.equal(f.status,'disbanded');assert.equal(hangarOptions(s,ship).occupiedBoxes,13);
});
