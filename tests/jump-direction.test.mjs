import test from 'node:test';
import assert from 'node:assert/strict';
import {jumpFormationDirection,jumpPointAllowsEntry,jumpPointOnBoard,reverseEntranceProjection} from '../shared/jump-direction.mjs';
import {createBattle,battleView} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {openJumpPoint,entryOptions,enterJump,noteEntry,vortexClosure,settleJumpClosure} from '../shared/jump-operations.mjs';
import {offerForcedJump,forcedStep} from '../shared/forced-jump-entry.mjs';
import {advanceHex} from '../shared/movement-rules.mjs';
const owners=[{user_id:'p1'},{user_id:'p2'}];
function make(environment='normal-space'){
 const rows=[['a','p1',5,5],['b','p2',10,10]].map(([id,owner_id,q,r])=>({id,owner_id,label:id,q,r,facing:1,speed:0,private_state:{trial:newVorchanTrialState(id,owner_id,q,r,1)}}));
 return createBattle(rows,owners,'standard',{mapEnvironment:environment,operations:true});
}
const open=(direction,extra={})=>({id:'v',status:'open',activeTurn:2,...direction,...extra});
test('only the source-reviewed three one-way formation combinations are permitted',()=>{
 assert.deepEqual(jumpFormationDirection('normal-space'),{generatorEnvironment:'normal-space',endpointEnvironment:'normal-space',sourceEnvironment:'normal-space',destinationEnvironment:'hyperspace',reverse:false,vortexRole:'entry'});
 assert.equal(jumpFormationDirection('nebula').sourceEnvironment,'normal-space');
 const normal=jumpFormationDirection('hyperspace');assert.equal(normal.sourceEnvironment,'hyperspace');assert.equal(normal.destinationEnvironment,'normal-space');
 const reverse=jumpFormationDirection('hyperspace',true);assert.equal(reverse.sourceEnvironment,'normal-space');assert.equal(reverse.destinationEnvironment,'hyperspace');assert.equal(reverse.vortexRole,'exit');
 for(const env of ['normal-space','nebula','electromagnetic-storm'])assert.throws(()=>jumpFormationDirection(env,true),/only be opened from hyperspace/);
 assert.throws(()=>jumpFormationDirection('hyperspace','true'),/valid one-way/);
});
test('ordinary and legacy entry points are one-way, inactive on formation turn and never entry on a visual exit',()=>{
 for(const env of ['normal-space','hyperspace']){
  const p=open(jumpFormationDirection(env)),other=p.destinationEnvironment;
  assert.equal(jumpPointAllowsEntry(p,env,1),false);assert.equal(jumpPointAllowsEntry(p,env,2),true);assert.equal(jumpPointAllowsEntry(p,other,2),false);
  const legacy={status:'open',activeTurn:2,sourceEnvironment:env,destinationEnvironment:other};assert.equal(jumpPointAllowsEntry(legacy,env,2),true);
  assert.equal(jumpPointAllowsEntry({...p,disrupted:true},env,2),false);assert.equal(jumpPointAllowsEntry({...p,visualOnly:true},env,2),false);assert.equal(jumpPointAllowsEntry({...p,vortexRole:'exit'},env,2),false);
 }
});
test('reverse local exit never admits traffic on either map without an explicit entrance projection',()=>{
 const p=open(jumpFormationDirection('hyperspace',true),{q:5,r:5,facing:4});
 assert.equal(jumpPointOnBoard(p,'hyperspace'),true);assert.equal(jumpPointOnBoard(p,'normal-space'),false);
 assert.equal(jumpPointAllowsEntry(p,'hyperspace',2),false);assert.equal(jumpPointAllowsEntry(p,'normal-space',2),false);
 const entrance=reverseEntranceProjection(p,{q:13,r:16,facing:2});
 assert.deepEqual([entrance.q,entrance.r,entrance.facing],[13,16,2]);assert.equal(entrance.id,p.id);assert.equal(entrance.generatorEnvironment,'hyperspace');
 assert.equal(jumpPointAllowsEntry(entrance,'normal-space',2),true);assert.equal(jumpPointAllowsEntry(entrance,'hyperspace',2),false);
 assert.throws(()=>reverseEntranceProjection(p,{}),/authoritative normal-space geometry/);
 assert.equal(p.endpointEnvironment,'hyperspace');
});
test('reverse formation stays local, is visible, persists, can maintain and close, but cannot be entered voluntarily or under gravity',()=>{
 const s=make('hyperspace'),a=s.ships[0],b=s.ships[1];
 openJumpPoint(s,a,{q:6,r:5,facing:4,reverse:true},()=>100);
 const p=s.jumpPoints[0];assert.equal(p.status,'forming');assert.equal(p.generatorEnvironment,'hyperspace');assert.equal(p.vortexRole,'exit');
 settleJumpClosure(s);s.turn=2;const saved=JSON.parse(JSON.stringify(s)),v=saved.jumpPoints[0];
 assert.equal(battleView(saved,'p1').jumpPoints[0].id,v.id);
 for(const u of saved.ships){Object.assign(u,{q:v.q,r:v.r});const from=advanceHex(v,v.facing);noteEntry(saved,u,from);assert.deepEqual(entryOptions(saved,u),[]);assert.throws(()=>enterJump(saved,u,v.id),/marked entry side/);forcedStep(saved,u,from);assert.equal(offerForcedJump(saved,u,from,{source:'gravity',continuation:'post-turn'}),false);}
 assert.equal(v.forcedClose,undefined);vortexClosure(saved,saved.ships[0],true);assert.equal(saved.ships[0].private_state.trial.jump.maintaining,true);vortexClosure(saved,saved.ships[0],false);assert.equal(v.status,'closed');assert.equal(saved.ships[0].private_state.trial.jump.readyTurn,18);
});
test('normal space reverse request and dimensional trial pairing fail before formation',()=>{
 const a=make(),u=a.ships[0];assert.throws(()=>openJumpPoint(a,u,{q:5,r:5,facing:1,reverse:true},()=>100),/only be opened from hyperspace/);assert.deepEqual(a.jumpPoints,[]);
 const b=make('hyperspace');b.dimensionalBoard=true;assert.throws(()=>openJumpPoint(b,b.ships[0],{q:5,r:5,facing:1,reverse:true},()=>100),/linked entrance coordinator/);assert.deepEqual(b.jumpPoints,[]);
});
test('independently located normal-space entrance applies existing actual approach and escape destination rules',()=>{
 const hyper=make('hyperspace');openJumpPoint(hyper,hyper.ships[0],{q:6,r:5,facing:4,reverse:true},()=>100);settleJumpClosure(hyper);
 const normal=make(),unit=normal.ships[1];normal.turn=2;
 const p=reverseEntranceProjection(hyper.jumpPoints[0],{q:10,r:10,facing:3});normal.jumpPoints=[p];
 Object.assign(unit,{q:p.q,r:p.r});noteEntry(normal,unit,advanceHex(p,0));assert.equal(entryOptions(normal,unit).length,0);
 noteEntry(normal,unit,advanceHex(p,p.facing));assert.equal(entryOptions(normal,unit).length,1);enterJump(normal,unit,p.id);assert.equal(unit.escapedTo,'hyperspace');assert.equal(unit.withdrawn,true);
});
