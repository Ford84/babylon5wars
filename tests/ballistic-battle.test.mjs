import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {initialiseBallisticLaunchers,powerBallisticLaunchers,launchOptions,commitShipBallistics,launcherProfile,ballisticBattleView,revealBallisticLaunches} from '../shared/ballistic-battle.mjs';
import {BALLISTIC_TORPEDO} from '../shared/ballistic-weapons.mjs';
const base=hullProfile('centauri-vorchan-v3-2e-sf');
const mount={id:'torpedo_test',weaponId:'ballistic-torpedo',arc:{verified:true,start:315,end:45,coverageDegrees:90}};
const hull={...base,weaponMounts:[...base.weaponMounts,mount]};
const ship=(id,owner,q,r=0,facing=1)=>({id,owner_id:owner,label:id,q,r,facing,public_state:{libraryId:base.id},private_state:{trial:{libraryId:base.id,condition:newCondition(base.id),powerAllocation:{turn:1,deactivated:[],reactorShutdown:false}}}});
function fixture(){const a=ship('A','p1',0),b=ship('B','p2',5);a.private_state.trial.ballisticLaunchers=initialiseBallisticLaunchers(hull);return {a,b};}
test('launcher lifecycle derives charge and targets from the mounted SCS and authoritative positions',()=>{
 const {a,b}=fixture(),behind=ship('behind','p2',-5),far=ship('far','p2',26),friend=ship('friend','p1',4);
 const options=launchOptions(a,[a,b,behind,far,friend],1,{hull});
 assert.equal(options.length,1);assert.equal(options[0].stored,6);assert.deepEqual(options[0].targets.map(t=>t.id),['B']);
 assert.deepEqual(launchOptions(a,[b],1,{hull,blockingHexes:[{q:2,r:0}]}),[]);
 const orders=[{mountId:mount.id,salvos:[{targetId:b.id,mode:'saturation',count:3}]}];
 const r=commitShipBallistics(a,[a,b],1,orders,{hull});
 assert.equal(r.trial.ballisticLaunchers[mount.id].stored,3);
 assert.equal(a.private_state.trial.ballisticLaunchers[mount.id].stored,6);
 assert.deepEqual(r.salvos[0].origin,{q:0,r:0});assert.equal(r.salvos[0].maximumTravelRange,25);
 assert.throws(()=>commitShipBallistics(a,[a,b],1,[...orders,...orders],{hull}),/repeated/);
 a.private_state.trial=r.trial;
 assert.deepEqual(launchOptions(a,[b],1,{hull}),[]);
 assert.throws(()=>commitShipBallistics(a,[b],1,orders,{hull}),/Invalid/);
 const t=powerBallisticLaunchers(r.trial,hull,2,{deactivated:[],reactorShutdown:false});
 assert.equal(t.ballisticLaunchers[mount.id].stored,4);
 assert.equal(powerBallisticLaunchers(t,hull,3,{deactivated:[mount.id],reactorShutdown:false}).ballisticLaunchers[mount.id].stored,0);
});
test('power shutdown and destroyed launchers discharge; range critical reduces both limits',()=>{
 const {a,b}=fixture(),t=a.private_state.trial;
 assert.equal(powerBallisticLaunchers(t,hull,1,{deactivated:[],reactorShutdown:true}).ballisticLaunchers[mount.id].stored,0);
 assert.equal(powerBallisticLaunchers(t,hull,1,{deactivated:[],reactorShutdown:false},[mount.id]).ballisticLaunchers[mount.id].stored,0);
 t.condition.effects.weapons[mount.id]={rangeLoss:1,damageLoss:2};
 assert.equal(launcherProfile(mount,t).maximumTravelRange,20);
 b.q=21;assert.deepEqual(launchOptions(a,[b],1,{hull}),[]);
});
test('no launch details leak until reveal; marker stays at original hex when source moves',()=>{
 const {a,b}=fixture(),r=commitShipBallistics(a,[b],1,[{mountId:mount.id,salvos:[{targetId:b.id,mode:'normal',count:1}]}],{hull});
 const s={turn:1,phase:'ballistic_launch',ships:[a,b],ballisticOrders:[{shipId:a.id,salvos:r.salvos}]};
 assert.deepEqual(ballisticBattleView(s,'p2',[a,b]).ballisticSalvos,[]);
 assert.deepEqual(ballisticBattleView(s,'p2',[a,b]).ballisticMarkers,[]);
 revealBallisticLaunches(s);s.phase='movement';a.q=4;
 const view=ballisticBattleView(s,'p2',[a,b]);assert.equal(view.ballisticMarkers[0].q,0);
 assert.equal(view.ballisticSalvos[0].targetId,b.id);
 s.turn=2;assert.deepEqual(ballisticBattleView(s,'p2',[a,b]).ballisticMarkers,[]);
});
test('ordinary ships have no launcher state or launch decision',()=>{
 const {a,b}=fixture();assert.deepEqual(initialiseBallisticLaunchers(base),{});
 assert.deepEqual(launchOptions(a,[b],1),[]);
 assert.equal(powerBallisticLaunchers(a.private_state.trial,base,1,{deactivated:[],reactorShutdown:false}),a.private_state.trial);
});

test('two Elutarian-style launchers retain independent stores, geometry and power',()=>{
 const second={...mount,id:'torpedo_test_2'},dual={...hull,weaponMounts:[...hull.weaponMounts,second]};
 const {a,b}=fixture();a.private_state.trial.ballisticLaunchers=initialiseBallisticLaunchers(dual);
 assert.equal(launchOptions(a,[a,b],1,{hull:dual}).length,2);
 const result=commitShipBallistics(a,[a,b],1,[{mountId:mount.id,salvos:[{targetId:b.id,mode:'normal',count:1}]},{mountId:second.id,salvos:[{targetId:b.id,mode:'saturation',count:2}]}],{hull:dual});
 assert.equal(result.salvos.length,2);assert.notEqual(result.salvos[0].id,result.salvos[1].id);
 assert.equal(result.trial.ballisticLaunchers[mount.id].stored,5);assert.equal(result.trial.ballisticLaunchers[second.id].stored,4);
 const next=powerBallisticLaunchers(result.trial,dual,2,{deactivated:[mount.id],reactorShutdown:false});
 assert.equal(next.ballisticLaunchers[mount.id].stored,0);assert.equal(next.ballisticLaunchers[second.id].stored,5);
});
