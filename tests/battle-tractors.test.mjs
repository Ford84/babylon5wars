import {orientationAtMovementStart} from '../shared/orientation-stage.mjs';
import {movementHeading} from '../shared/movement-rules.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {combinedTowingHull,tractorVelocityDifference,tractorActors,beginTractorPhase,commitTractorOrders,resolveTractorOrders,refreshTractorLinks,breakTractorByThrust,moveTractorFollower,tractorCaptureOptions,boardTractorCraft,movementHull} from '../shared/battle-tractors.mjs';
import {VORCHAN_LIBRARY_RECORD as LIB,newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {newStagedMovement,turnCostAtSpeed,vorchanTurnDelayAtSpeed} from '../shared/staged-movement.mjs';
import {applyAdvancedTurn} from '../shared/advanced-movement.mjs';
import {attachTractor} from '../shared/tractor-beams.mjs';
import {PLAY_PHASES} from '../shared/battle-phase-data.mjs';
const white=JSON.parse(readFileSync(new URL('../ship-imports/white-star/ship.json',import.meta.url)));
const unit=(id,owner='p1',q=4,r=4,speed=2)=>({id,owner_id:owner,q,r,speed,facing:1,label:id,private_state:{trial:{...newVorchanTrialState(id,owner,q,r,1),libraryId:LIB.id,condition:newCondition(LIB.id),movement:{turn:2,state:newStagedMovement({q,r,facing:1,speed})}}}});
const link={sourceId:'a',targetId:'b',beamId:'tractor',kind:'tow',attachedTurn:1,requiredPower:34,allocatedPower:34};
test('link unlink follows hangar, absent tractors skip the entire decision',()=>{
 assert.equal(PLAY_PHASES.at(-1).id,'shadow_fighter_discharge');assert.equal(PLAY_PHASES.at(-2).id,'adjust');assert.equal(PLAY_PHASES.at(-3).id,'link_unlink');assert.equal(PLAY_PHASES.at(-4).id,'hangar');
 const s={turn:2,ships:[unit('a'),unit('b','p2')],journal:[],phase:'hangar'};
 assert.equal(beginTractorPhase(s),false);assert.deepEqual(tractorActors(s),[]);
});
test('hex vector relative velocity accounts for opposing and crossing motion',()=>{
 const a={facing:1,speed:3};assert.equal(tractorVelocityDifference(a,{facing:1,speed:2}),1);
 assert.equal(tractorVelocityDifference(a,{facing:4,speed:3}),6);
 assert.equal(tractorVelocityDifference(a,{facing:2,speed:3}),3);
 assert.equal(tractorVelocityDifference(a,{facing:4,speed:-3}),0);
 assert.equal(tractorVelocityDifference(a,{facing:5,speed:0}),3);
});
test('source SCS combined manoeuvre costs sum printed ratios before rounding',()=>{
 const h=combinedTowingHull(white,LIB);
 assert.equal(h.agile,false);assert.equal(h.graviticDrive,false);
 assert.equal(h.accelerationCost,4);assert.deepEqual(h.pivotCost,[3,2]);
 assert.equal(turnCostAtSpeed(3,h.turnCost,h.turnCostDivisor),3);
 assert.equal(vorchanTurnDelayAtSpeed(4,h.turnDelay,h.turnDelayDivisor),3);
 const both=combinedTowingHull(white,white);
 assert.equal(both.agile,true);assert.equal(both.graviticDrive,true);
 const x=applyAdvancedTurn(newStagedMovement({q:4,r:4,facing:1,speed:6}),{direction:1,steps:2},both,12);
 assert.equal(x.thrustSpent,8);
});
test('follower tracks a committed ship movement and cannot move a second time',()=>{
 const a=unit('a'),b=unit('b','p2'),before=structuredClone(a),s={turn:2,ships:[a,b],tractorLinks:[{...link}],journal:[],phase:'movement'};
 Object.assign(a,{q:5,r:4});Object.assign(a.private_state.trial.movement.state,{q:5,r:4,remaining:1});
 moveTractorFollower(s,before,a);
 assert.equal(b.q,5);assert.equal(b.private_state.trial.movement.state.remaining,1);assert.equal(s.unitLocks.b,true);
 breakTractorByThrust(s,'b');assert.equal(s.tractorLinks.length,0);assert.equal(s.journal.at(-1).refundPower,0);
});
test('invalid or unowned tractor orders cannot create a link',()=>{
 const s={turn:2,phase:'link_unlink',ships:[unit('a'),unit('b','p2')],journal:[],tractorOrders:{}};
 assert.throws(()=>commitTractorOrders(s,'p1',{attach:[{sourceId:'a',targetId:'b',beamId:'tractor'}]}));
 assert.throws(()=>commitTractorOrders(s,'p2',{consent:['a']}));
});
test('a link with no operational beam is removed without refund',()=>{
 const a=unit('a'),b=unit('b','p2'),s={turn:2,ships:[a,b],phase:'power',journal:[],tractorLinks:[{...link}]};
 refreshTractorLinks(s);assert.equal(s.tractorLinks.length,0);assert.equal(s.journal.at(-1).reason,'beam-destroyed');
});
test('capture cannot be boarded during attachment turn; next hangar allows unarmed craft',()=>{
 const a=unit('a'),b={id:'b',label:'Shuttle',kind:'shuttle',owner_id:'p2',q:4,r:4,facing:1,speed:2,status:'deployed',damage:0,stats:{thrust:4}};
 const s={turn:1,phase:'hangar',ships:[a],shuttles:[b],journal:[],tractorLinks:[{...link,kind:'capture'}]};
 assert.deepEqual(tractorCaptureOptions(s,a),[]);s.turn=2;
 assert.equal(tractorCaptureOptions(s,a)[0].id,'b');boardTractorCraft(s,a,'b');assert.equal(b.status,'captured');assert.equal(b.capturedBy,'a');assert.equal(s.tractorLinks.length,0);
});
test('prepared White Star beam power is variable and willing craft pays at least one',()=>{
 const sys=white.scs.systems.find(x=>x.kind==='tractor');assert.equal(sys.boxes,4);
 const source={id:'ws',kind:'ship',class:'medium',q:1,r:1,speed:2,facing:1};
 const target={id:'sh',kind:'shuttle',q:1,r:1,speed:2,facing:1,currentThrust:0};
 const l=attachTractor({phase:'link-unlink',turn:2,source,target,beam:{id:sys.id,kind:'tractor',operational:true},allocatedPower:3,availablePower:3,velocityDifference:0});
 assert.equal(l.requiredPower,1);assert.equal(l.wastedPower,2);
});

test('tow preserves reverse travel direction and continuing pivot state',()=>{
 const a=unit('a'),b=unit('b','p2'),s={turn:2,ships:[a,b],tractorLinks:[{...link}],journal:[],phase:'movement'};
 b.facing=4;b.speed=-2;Object.assign(b.private_state.trial.movement.state,{facing:4,motionFacing:4,speed:-2});
 let before=structuredClone(a);a.q=5;Object.assign(a.private_state.trial.movement.state,{q:5,remaining:1});
 moveTractorFollower(s,before,a);assert.equal(b.facing,4);assert.equal(b.speed,-2);assert.equal(movementHeading(b.private_state.trial.movement.state),1);assert.equal(b.private_state.trial.movement.state.pivotActive,false);
 before=structuredClone(a);a.facing=2;Object.assign(a.private_state.trial.movement.state,{facing:2,pivotInProgress:true,pivotActive:true,pivotDirection:1,pivotStartPair:'forward-port',pivotTurn:2,turn:2});
 moveTractorFollower(s,before,a);const m=b.private_state.trial.movement.state;
 assert.equal(m.pivotDirection,1);assert.equal(m.pivotStartPair,'forward-port');assert.equal(orientationAtMovementStart({...m,turn:2},3).facing,(b.facing+1)%6);
});
