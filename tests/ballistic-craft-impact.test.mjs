import test from 'node:test';
import assert from 'node:assert/strict';
import {newSentriFlight,newFighterFlight,fighterFlightStatus} from '../shared/centauri-combat-data.mjs';
import {expandBallisticSalvo,advanceBallisticCraftAttack,prepareBallisticCraftAttack} from '../shared/ballistic-craft-impact.mjs';
import {ballisticOriginSource} from '../shared/ballistic-ship-impact.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {resolveFighterDefensiveFire,fighterDefensiveReserve} from '../shared/fighter-defensive-fire.mjs';
const f={...newSentriFlight(2),id:'f',owner_id:'p2',kind:'fighter-flight',status:'deployed',q:5,r:0,facing:4};
const source={id:'a',owner_id:'p1',q:0,r:0,facing:1,public_state:{libraryId:'centauri-vorchan-v3-2e-sf'},private_state:{trial:{libraryId:'centauri-vorchan-v3-2e-sf',condition:newCondition('centauri-vorchan-v3-2e-sf'),ewAllocation:{offensive:{f:3},defensive:0}}}};
const salvo={id:'salvo',sourceId:'a',ownerId:'p1',targetId:'f',targetKind:'fighter-flight',mountId:'torpedo',mode:'normal',count:3,origin:{q:0,r:0}};
const attack=(s,hits=1)=>({salvo:s,preview:{direction:'forward',defenderId:'p2'},result:{hits},volleys:[],craft:true});
test('spread uses separate interceptable identities and cannot hit one fighter twice',()=>{
 const spread=expandBallisticSalvo(salvo);assert.equal(spread.length,3);assert.equal(new Set(spread.map(s=>s.id)).size,3);assert.ok(spread.every(s=>s.count===1));
 const a=advanceBallisticCraftAttack(attack(spread[0]),f,f,{die:()=>1,choices:{0:{fighterSlot:1}}});
 assert.equal(a.complete,true);assert.deepEqual(a.usedSlots,[1]);
 const b=advanceBallisticCraftAttack(attack(spread[1]),f,a.state,{die:()=>1,usedSlots:a.usedSlots});
 assert.equal(b.complete,true);assert.deepEqual(b.usedSlots,[1,2]);assert.equal(b.trace[0].slot,2);
 const c=advanceBallisticCraftAttack(attack(spread[2]),f,b.state,{die:()=>{throw Error('excess warhead misses');},usedSlots:b.usedSlots});assert.equal(c.trace.length,0);
});
test('saturation can allocate successive surviving hits to the same fighter',()=>{
 const s={...salvo,mode:'saturation',count:2};
 assert.equal(expandBallisticSalvo(s).length,1);
 const first=advanceBallisticCraftAttack(attack(s,2),f,f,{die:()=>1,choices:{0:{fighterSlot:1}}});
 assert.equal(first.pending.choiceType,'fighterSlot');assert.ok(first.pending.choices.includes(1));
 let dice=0;const next=advanceBallisticCraftAttack(first.attack,f,f,{die:()=>{dice++;return 1;},choices:{0:{fighterSlot:1},1:{fighterSlot:1}}});
 assert.equal(next.complete,true);assert.equal(dice,2);assert.deepEqual(next.trace.map(x=>x.slot),[1,1]);
});
test('saturation uses one attack die and separate damage volleys against a shuttle',()=>{
 const shuttle={kind:'shuttle',id:'s',owner_id:'p2',q:5,r:0,facing:4,status:'deployed',stats:{defence:{forward:12},armour:1}};
 const s={...salvo,targetId:'s',targetKind:'shuttle',mode:'saturation',count:3};
 let n=0;const a=prepareBallisticCraftAttack({salvo:s,source,target:shuttle,units:[source,shuttle],turn:1,initial:[source,shuttle],disruptions:[],aspect:{direction:'forward',requiresChoice:false}},()=>{n++;return 1;});
 assert.equal(n,1);assert.equal(a.result.hits,3);
 const d=advanceBallisticCraftAttack(a,shuttle,{shuttleDamage:0,shipDestroyed:false},{die:()=>1});
 assert.equal(d.state.shuttleDamage,3);assert.equal(d.trace.length,3);
});
test('same-hex impact derives approach from target entry rather than moving launcher',()=>{
 const s={...salvo,targetAtLaunch:{q:5,r:0}};
 const o=ballisticOriginSource(s,{...source,q:8}, {...f,q:0},{f:{q:1,r:0}});
 assert.deepEqual(o.sameHexPrevious.f,{shooter:{q:0,r:0},target:{q:1,r:0}});
});
test('fighter interception uses unique groups against the launch hex and supports escort mission',()=>{
 const flight={...f,facing:4},target={...source,id:'friendly',owner_id:'p2',q:5,r:0};
 const g=fighterDefensiveReserve(flight,1).groups[0];
 const incoming={id:'i',source:{...source,q:10},target,ballistic:true,launchHex:{q:0,r:0},interceptable:true};
 const args={flight,turn:1,assignments:[{groupId:g.id,attackId:'i'}],attacks:[incoming],defensiveInterceptMission:true};
 const r=resolveFighterDefensiveFire(args);assert.equal(r.modifiers.i.total,g.rating);
 assert.throws(()=>resolveFighterDefensiveFire({...args,assignments:[...args.assignments,...args.assignments]}),/Invalid/);
 assert.throws(()=>resolveFighterDefensiveFire({...args,defensiveInterceptMission:false}),/cannot protect/);
 assert.throws(()=>resolveFighterDefensiveFire({...args,attacks:[{...incoming,ballistic:false}]}),/only engages ballistic/);
});

test('automatic interception removes projectiles before saturation and skips the roll if none survive',()=>{
 const target={kind:'shuttle',id:'s',owner_id:'p2',q:5,r:0,facing:4,status:'deployed',stats:{defence:{forward:12},armour:1}};
 const args={salvo:{...salvo,targetId:'s',targetKind:'shuttle',mode:'saturation',count:3},source,target,units:[source,target],turn:1,initial:[source,target],disruptions:[],aspect:{direction:'forward',requiresChoice:false}};
 const intercepts=[1,2,3].map(n=>({gunId:'g'+n,base:0,automaticIntercept:true}));
 const partial=prepareBallisticCraftAttack({...args,intercepts:intercepts.slice(0,1)},()=>1);
 assert.equal(partial.result.hits,2);assert.equal(partial.result.automaticInterceptionCount,1);
 const full=prepareBallisticCraftAttack({...args,intercepts},()=>{throw Error('fully intercepted salvo must not roll');});
 assert.equal(full.result.hits,0);assert.equal(full.result.automaticInterceptionCount,3);
});

test('reviewed Vorlon fighter defensive reserve automatically intercepts Younger Race ballistic shot only when opted in',()=>{
 const flight={...newFighterFlight('vorlon-heavy-fighter-v2-2e-sf',2),id:'vf',owner_id:'p2',kind:'fighter-flight',status:'deployed',q:5,r:0,facing:4};
 const group=fighterDefensiveReserve(flight,1).groups[0];
 const incoming={id:'i',source,target:flight,ballistic:true,launchHex:{q:0,r:0},interceptable:true,technologyOrigin:'younger-race'};
 const args={flight,turn:1,assignments:[{groupId:group.id,attackId:'i'}],attacks:[incoming]};
 assert.equal(resolveFighterDefensiveFire(args).modifiers.i.total,group.rating);
 const enhanced=resolveFighterDefensiveFire({...args,firstOneRules:{automaticBallisticInterception:true}}).modifiers.i;
 assert.equal(enhanced.total,0);assert.equal(enhanced.contributions[0].automaticIntercept,true);
});
