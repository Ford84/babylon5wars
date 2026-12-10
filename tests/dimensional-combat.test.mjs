import test from 'node:test';
import assert from 'node:assert/strict';
import {createDimensionalScenario,dimensionalBoardUnits,sameDimensionalBoard,assertDimensionalTargets,announceDimensionalTransition,beginDimensionalMovement,recordDimensionalUnitSnapshot,completeDimensionalBoard,beginDimensionalClosure,resolveDimensionalClosure,finishDimensionalTurn,dimensionalView,dimensionalJumpOrigin} from '../shared/dimensional-combat.mjs';
const advanced={class:'capital',firstOne:{technology:true,capabilities:{advancedSensors:true,dimensionalCombat:true}}};
const young={class:'heavy_combat'};
const resolve=id=>id==='advanced'?advanced:id==='young'?young:null;
const options={simultaneousDimensions:true,crossDimensionalSensors:true,hyperspaceReserves:true,advancedDriveNoScatter:true,concealJumpPointOrigins:true,dimensionalDisengagement:true};
const unit=(id,ownerId,reserve=false)=>({id,ownerId,hullId:'advanced',q:5,r:10,facing:1,speed:3,reserve});
const create=(extra={})=>createDimensionalScenario({owners:['a','b'],units:[unit('a1','a'),unit('b1','b'),unit('ar','a',true),unit('br','b',true)],options,...extra},resolve);
const auth=(type='traveller')=>({resolveProfile:resolve,authoriseDrive:()=>({ready:true,type})});
const finishBoards=s=>s.boardCompletion.reduce((v,b)=>b.complete?v:completeDimensionalBoard(v,b.locationId,()=>true),s);
const close=(s,extra={})=>resolveDimensionalClosure(beginDimensionalClosure(finishBoards(beginDimensionalMovement(s))),{resolveProfile:resolve,confirmDrive:()=>true,...extra});
test('separate SFA reserves are invisible and same axial hex does not allow fire or other interaction',()=>{
 const s=create();
 assert.equal(s.locations.length,3);
 assert.equal(sameDimensionalBoard(s,'ar','br'),false);
 assert.throws(()=>assertDimensionalTargets(s,'ar',['br']),/across/);
 assert.equal(dimensionalBoardUnits(s,s.primaryLocationId).length,2);
 const v=dimensionalView(s,'a',resolve);
 assert.equal(v.locations.length,2);
 assert.ok(!JSON.stringify(v).includes('br'));
 assert.ok(!v.locations.some(l=>l.id===s.units.find(u=>u.id==='br').locationId));
 assert.throws(()=>announceDimensionalTransition(s,'a','a1',{mode:'proximity',dimension:'hyperspace',locationId:s.units.find(u=>u.id==='br').locationId,q:5,r:10,facing:1},auth()),/known local/);
});
test('proximity arrival is delayed until closure; speed, pivot and roll survive, scatter exception is real',()=>{
 let s=create(),loc=s.units.find(u=>u.id==='ar').locationId;
 const request={mode:'proximity',dimension:'hyperspace',locationId:loc,q:8,r:12,facing:4};
 s=announceDimensionalTransition(s,'a','a1',request,auth());
 assert.equal(s.units[0].locationId,s.primaryLocationId);
 assert.throws(()=>announceDimensionalTransition(s,'a','a1',request,auth()),/not available/);
 assert.throws(()=>announceDimensionalTransition(s,'b','a1',request,auth()),/not available/);
 s=beginDimensionalMovement(s);
 s=recordDimensionalUnitSnapshot(s,'a1',{q:6,r:10,facing:2,motionFacing:3,speed:7,rolled:true,active:true});
 s=resolveDimensionalClosure(beginDimensionalClosure(finishBoards(s)),{resolveProfile:resolve,confirmDrive:()=>true,scatter:()=>{throw Error('special drive must not scatter')}});
 assert.deepEqual([s.units[0].locationId,s.units[0].q,s.units[0].r,s.units[0].facing,s.units[0].motionFacing,s.units[0].speed,s.units[0].rolled],[loc,8,12,4,5,7,true]);
 assert.equal(sameDimensionalBoard(s,'a1','ar'),true);
 const scan=dimensionalView(s,'b',resolve).locations.find(l=>l.id===loc);
 assert.equal(scan.scan,true);assert.equal(scan.contacts.length,2);
 assert.ok(scan.contacts.every(c=>c.id===undefined&&c.speed===undefined));
});
test('standard arrival requires an authoritative scatter callback and failed closure is atomic',()=>{
 let s=create(),loc=s.units.find(u=>u.id==='ar').locationId;
 s=announceDimensionalTransition(s,'a','a1',{mode:'proximity',dimension:'hyperspace',locationId:loc,q:8,r:12,facing:4},auth('standard'));
 s=beginDimensionalClosure(finishBoards(beginDimensionalMovement(s)));
 assert.throws(()=>resolveDimensionalClosure(s,{resolveProfile:resolve,confirmDrive:()=>true}),/scatter resolver/);
 assert.equal(s.units[0].locationId,s.primaryLocationId);
 let calls=0;
 const next=resolveDimensionalClosure(s,{resolveProfile:resolve,confirmDrive:()=>true,scatter:({arrival})=>{calls++;return {q:arrival.q+1}}});
 assert.equal(calls,1);assert.equal(next.units[0].q,9);
});
test('SFA refuge and primary absence are assessed once for both fleets',()=>{
 let s=create();
 s=announceDimensionalTransition(s,'a','a1',{mode:'sfa',dimension:'hyperspace'},auth());
 s=finishDimensionalTurn(close(s));assert.equal(s.absence.a,1);assert.equal(s.status,'active');
 s=finishDimensionalTurn(close(s));assert.equal(s.status,'finished');assert.equal(s.winner,'b');
 let refuge=create({simultaneous:false,options:{},units:[unit('a1','a'),unit('b1','b')]});
 refuge=announceDimensionalTransition(refuge,'a','a1',{mode:'sfa',dimension:'hyperspace'},auth());
 refuge=close(refuge);assert.equal(refuge.units[0].disengaged,true);assert.equal(finishDimensionalTurn(refuge).winner,'b');
});
test('return before the second absence check resets the primary fleet clock',()=>{
 let s=create();
 s=finishDimensionalTurn(close(announceDimensionalTransition(s,'a','a1',{mode:'sfa',dimension:'hyperspace'},auth())));
 // Observed return to known primary requires friendly presence or beacon; set
 // a scenario beacon in an independent fixture to establish that locality.
 s.beacons.push(s.primaryLocationId);
 s=announceDimensionalTransition(s,'a','a1',{mode:'proximity',dimension:'normal-space',locationId:s.primaryLocationId,q:5,r:10,facing:1},auth());
 s=finishDimensionalTurn(close(s));assert.equal(s.absence.a,0);assert.equal(s.status,'active');
});
test('admission and drive confirmation fail closed; additional dimensions are capability gated',()=>{
 const s=create({extraDimensions:['pocket']});
 assert.throws(()=>announceDimensionalTransition(s,'a','a1',{mode:'sfa',dimension:'pocket'},auth('standard')),/Extra-dimensional/);
 const pending=announceDimensionalTransition(s,'a','a1',{mode:'sfa',dimension:'pocket'},auth('extra-dimensional'));
 const canceled=close(pending,{confirmDrive:()=>false});assert.equal(canceled.units[0].locationId,s.primaryLocationId);
 assert.throws(()=>create({simultaneous:false}),/reserves/);
 assert.throws(()=>create({options:{hyperspaceReserves:true}}),/agreement/);
 assert.equal(dimensionalJumpOrigin({observerProfile:advanced,creatorProfile:advanced,driveType:'standard',options}),true);
 assert.equal(dimensionalJumpOrigin({observerProfile:young,creatorProfile:advanced,driveType:'standard',options}),false);
 assert.equal(dimensionalJumpOrigin({observerProfile:young,creatorProfile:advanced,driveType:'standard',friendlyBothSides:true,options}),true);
 assert.equal(dimensionalJumpOrigin({observerProfile:advanced,creatorProfile:advanced,driveType:'phasing',friendlyBothSides:true,options}),false);
});

test('global closure waits for every occupied local board, including reserves',()=>{
 let s=beginDimensionalMovement(create());assert.equal(s.boardCompletion.length,3);
 assert.throws(()=>beginDimensionalClosure(s),/All local boards/);
 assert.throws(()=>completeDimensionalBoard(s,s.primaryLocationId,()=>false),/not complete/);
 s=completeDimensionalBoard(s,s.primaryLocationId,()=>true);
 assert.throws(()=>recordDimensionalUnitSnapshot(s,'a1',{q:5,r:10,facing:1,speed:3,active:true}),/already completed/);
 assert.equal(beginDimensionalClosure(finishBoards(s)).phase,'vortex_closure');
});
test('advanced jump-drive origin is concealed even from advanced sensors without friendly units on both sides',()=>{
 assert.equal(dimensionalJumpOrigin({observerProfile:advanced,creatorProfile:advanced,driveType:'advanced',options}),false);
 assert.equal(dimensionalJumpOrigin({observerProfile:advanced,creatorProfile:advanced,driveType:'advanced',friendlyBothSides:true,options}),true);
});
test('simultaneous opposing departures use the same witness snapshot',()=>{
 let s=create(),a={mode:'sfa',dimension:'hyperspace'};
 s=announceDimensionalTransition(s,'a','a1',a,auth());s=announceDimensionalTransition(s,'b','b1',a,auth());
 for(const state of [close(s),close({...s,pending:[...s.pending].reverse()})]){
  const aloc=state.units.find(u=>u.id==='a1').locationId,bloc=state.units.find(u=>u.id==='b1').locationId;
  assert.ok(state.observations.some(o=>o.ownerId==='b'&&o.locationId===aloc));assert.ok(state.observations.some(o=>o.ownerId==='a'&&o.locationId===bloc));
 }
});
