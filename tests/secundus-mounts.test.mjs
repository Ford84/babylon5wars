import test from 'node:test';
import assert from 'node:assert/strict';
import {SECUNDUS_ARCS,SECUNDUS_TRACTORS,prepareSecundusMounts} from '../shared/secundus-mounts.mjs';
import {attachTractor,tractorLinkAvailable} from '../shared/tractor-beams.mjs';
import {checkMountArc} from '../shared/weapon-targeting.mjs';
import {moveTractorFollowers,tractorSourceLinks,releaseTractorForCondition,tractorLinkKey} from '../shared/battle-tractors.mjs';
import {advancedSystemConfig,fixedSystemPower} from '../shared/advanced-ship-state.mjs';
import {VORCHAN_LIBRARY_RECORD as LIB,newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {newStagedMovement} from '../shared/staged-movement.mjs';
const ship={id:'sec',kind:'ship',class:'capital',q:4,r:4,facing:0,speed:2};
const target=(id)=>({id,kind:'shuttle',q:4,r:4,facing:0,speed:2,currentThrust:0});
const attach=(beam,target,links=[])=>attachTractor({phase:'link-unlink',turn:1,source:ship,target,beam:{...beam,operational:true},allocatedPower:2,availablePower:2,velocityDifference:0,links});
test('eight verified arcs and two variable-power non-weapon tractor tracks',()=>{
 const draft={weaponMounts:Object.keys(SECUNDUS_ARCS).map(n=>({mountNumber:+n})),scs:{systems:SECUNDUS_TRACTORS.map(s=>({...s,kind:'tractor-beam'}))},hitCharts:{port:[[4,5,'tractor_beam']]}};
 const out=prepareSecundusMounts(draft);assert.equal(out.weaponMounts.length,8);assert.equal(out.hitCharts.port[0][2],'tractor');assert.equal(out.selectable,false);
 assert.deepEqual(advancedSystemConfig(out).tractors,['tractor_9','tractor_10']);assert.deepEqual(fixedSystemPower(out),{tractor_9:0,tractor_10:0});
 assert.deepEqual(Object.values(SECUNDUS_ARCS).map(a=>[a.start,a.end,a.coverageDegrees]),[[300,60,120],[300,60,120],[240,0,120],[0,120,120],[180,60,240],[180,60,240],[300,180,240],[300,180,240]]);
 for(const a of Object.values(SECUNDUS_ARCS))assert.equal((a.end-a.start+360)%360,a.coverageDegrees);
});
test('each physical beam can independently capture a different shuttle',()=>{
 const [a,b]=SECUNDUS_TRACTORS,l=attach(a,target('a')),m=attach(b,target('b'),[l]);
 assert.equal(l.requiredPower,1);assert.equal(m.requiredPower,1);assert.notEqual(tractorLinkKey(l),tractorLinkKey(m));
 assert.throws(()=>attach(a,target('b'),[l]));assert.throws(()=>attach(b,target('a'),[l]));
 assert.equal(tractorLinkAvailable([l],ship.id,'other',b.id,'tow'),false);
 assert.equal(tractorLinkAvailable([l],'a','other',b.id,'capture'),false);
});
test('two captured craft follow carrier movement and both release on power loss',()=>{
 const a={id:'sec',owner_id:'p',q:4,r:4,facing:0,speed:2,private_state:{trial:{...newVorchanTrialState('sec','p',4,4,0),libraryId:LIB.id,condition:newCondition(LIB.id),movement:{turn:2,state:newStagedMovement({q:4,r:4,facing:0,speed:2})}}}};
 const craft=id=>({...target(id),owner_id:'p',status:'deployed',movement:{turn:2,spent:0,remaining:0}});
 const b=craft('a'),c=craft('b'),l=attach(SECUNDUS_TRACTORS[0],b),m=attach(SECUNDUS_TRACTORS[1],c,[l]);
 const s={ships:[a],shuttles:[b,c],tractorLinks:[l,m],turn:2,phase:'movement',journal:[]},before=structuredClone(a);
 a.q=5;a.r=3;Object.assign(a.private_state.trial.movement.state,{q:5,r:3,remaining:1});
 assert.equal(moveTractorFollowers(s,before,a).length,2);assert.deepEqual([b.q,b.r,c.q,c.r],[5,3,5,3]);assert.equal(s.unitLocks.a,true);assert.equal(s.unitLocks.b,true);
 releaseTractorForCondition(s,'sec');assert.equal(tractorSourceLinks(s,'sec').length,0);assert.equal(s.journal.filter(x=>x.type==='tractor_released').length,2);
});
