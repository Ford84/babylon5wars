import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {flakIntercept,flakFlash,useFlak,blastLoad,fireBlast,blastCriticalLoss,removeBlastAmmo,destroyBlast,purchaseBlastAmmo} from '../shared/freedom-refit-weapon-rules.mjs';
test('flak degradation and laser restrictions',()=>{
 for(const [count,rating,laser] of [[1,-3,-1],[2,-5,-2],[3,-6,-3]]){assert.equal(flakIntercept({count}),rating);assert.equal(flakIntercept({count,laser:true}),laser);}
 assert.equal(flakIntercept({count:2,friendly:true,laser:true}),0);
 assert.equal(flakIntercept({count:2,friendly:true,distance:6}),0);
 assert.equal(flakIntercept({count:2,friendly:true,distance:5}),-5);
 assert.equal(flakIntercept({count:2,friendly:true,friendlyInArc:false}),0);
});
test('flak flash and mutually exclusive firing',()=>{
 assert.deepEqual(flakFlash(12,3).map(x=>x.damage),[12,3,3]);
 assert.ok(flakFlash(12,3).every(x=>x.ignoreArmour));
 assert.throws(()=>useFlak(useFlak({},1,'defensive'),1,'offensive'));
});
test('blast ammunition and criticals',()=>{
 const ammo=blastLoad({basic:18,penetrating:1,cluster:1});
 assert.throws(()=>blastLoad({basic:17,penetrating:3}));
 const p=fireBlast({ammo},'penetrating');assert.equal(p.damagePerPulse,7);assert.equal(p.state.ammo.penetrating,0);
 const c=fireBlast({ammo},'cluster');assert.equal(c.groupingRange,4);assert.equal(c.volleyBonus,1);assert.equal(c.maximumPulses,5);
 assert.equal(blastCriticalLoss(ammo,21),3);
 assert.deepEqual(removeBlastAmmo(ammo,{basic:2,cluster:1},3),{basic:16,penetrating:1,cluster:0});
 assert.throws(()=>fireBlast(destroyBlast({ammo})));
});
test('all 34 mounts inherit section arcs',()=>{
 const d=JSON.parse(readFileSync(new URL('../ship-imports/civilian-freedom-station-2258/stage3-layout.json',import.meta.url)));
 const sections=d.sourceMechanics.find(m=>m.id==='base-section-arcs').printedData.sections;
 assert.equal(d.weaponMounts.length,34);
 for(const m of d.weaponMounts){assert.equal(m.arc.start,sections[m.section].arcStart);assert.equal(m.arc.end,sections[m.section].arcEnd);}
});

test('blast purchases enforce per-cannon allowance and CP independently',()=>{
 const hull={weaponMounts:[{id:'a',weaponId:'medium-blast-cannon'},{id:'b',weaponId:'medium-blast-cannon'},{id:'c',weaponId:'other'}]};
 assert.equal(purchaseBlastAmmo(hull).points,0);
 assert.deepEqual(purchaseBlastAmmo(hull,{a:{penetrating:2},b:{cluster:2}}),{ammunition:{a:{basic:18,penetrating:2,cluster:0},b:{basic:18,penetrating:0,cluster:2}},points:36});
 assert.equal(purchaseBlastAmmo(hull,{a:{penetrating:1,cluster:1}}).points,18);
 assert.equal(purchaseBlastAmmo(hull,{a:{basic:9,cluster:1}}).points,8);
 for(const load of [{a:{basic:8,cluster:1}},{a:{penetrating:3}},{a:{basic:20,cluster:1}},{a:{cluster:-1}},{a:{cluster:0.5}},{a:{cluster:'1'}},{a:{cluster:null}},{c:{cluster:1}},{a:{points:0}}])assert.throws(()=>purchaseBlastAmmo(hull,load),RangeError);
 assert.throws(()=>blastLoad({basic:8,cluster:1}),RangeError);
});

import {buildPulseDamage} from '../shared/advanced-fire-resolution.mjs';
import {blast} from '../shared/weapons/freedom-refit-cards.mjs';
import {commitBlastRound} from '../shared/battle-combat-phase.mjs';
test('authoritative blast pulse damage uses selected ammunition and printed maximum',()=>{
 const attack={weapon:blast,rateOfFireTurns:2,targetNumber:12,attackRoll:8,volleyRoll:2};
 assert.deepEqual(buildPulseDamage({...attack,ammoType:'basic'}).pulseVolleys,[5,5]);
 assert.deepEqual(buildPulseDamage({...attack,ammoType:'penetrating'}).pulseVolleys,[7,7]);
 assert.deepEqual(buildPulseDamage({...attack,ammoType:'cluster'}).pulseVolleys,[5,5,5,5]);
 assert.equal(buildPulseDamage({...attack,ammoType:'cluster',volleyRoll:5}).pulseCount,5);
 assert.equal(buildPulseDamage({...attack,attackRoll:20,ammoType:'cluster'}).pulseCount,0);
 assert.throws(()=>buildPulseDamage({...attack,ammoType:'unknown'}));
});
test('purchased ammunition survives fire completion, misses and repeated resolution',()=>{
 const hull={weaponMounts:[{id:'a',weaponId:'medium-blast-cannon'},{id:'b',weaponId:'medium-blast-cannon'}]};
 const {ammunition}=purchaseBlastAmmo(hull,{a:{penetrating:1,cluster:1}});
 const t={weaponReadiness:Object.fromEntries(Object.entries(ammunition).map(([id,ammo])=>[id,{1:{ammo}}]))};
 const shot={mountId:'a',gun:1,ammoType:'penetrating',hit:false};
 commitBlastRound(t,hull,shot,1);commitBlastRound(t,hull,shot,1);
 assert.deepEqual(t.weaponReadiness.a[1].ammo,{basic:18,penetrating:0,cluster:1});
 const next=JSON.parse(JSON.stringify(t));
 commitBlastRound(next,hull,{...shot,ammoType:'cluster'},3);
 assert.deepEqual(next.weaponReadiness.a[1].ammo,{basic:18,penetrating:0,cluster:0});
 assert.deepEqual(next.weaponReadiness.b[1].ammo,{basic:20,penetrating:0,cluster:0});
 assert.throws(()=>commitBlastRound(next,hull,shot,5));
});

test('blast critical thresholds, owner selection, and depletion survive serialization',()=>{
 const ammo={basic:18,penetrating:1,cluster:1};
 for(let roll=1;roll<=40;roll++)assert.equal(blastCriticalLoss(ammo,roll),Math.min(20,Math.max(0,roll-18)));
 assert.equal(blastCriticalLoss({basic:0,penetrating:1,cluster:0},24),1);
 assert.equal(blastCriticalLoss({basic:0,penetrating:0,cluster:0},24),0);
 const selected=removeBlastAmmo(ammo,{basic:1,penetrating:1,cluster:1},3);
 assert.deepEqual(selected,{basic:17,penetrating:0,cluster:0});
 assert.deepEqual(ammo,{basic:18,penetrating:1,cluster:1});
 for(const invalid of [{basic:2},{penetrating:2,basic:1},{basic:-1,cluster:4},{basic:1.5,cluster:1.5}])assert.throws(()=>removeBlastAmmo(ammo,invalid,3),RangeError);
 const restored=JSON.parse(JSON.stringify({ammo:selected}));
 assert.equal(fireBlast(restored).state.ammo.basic,16);
 assert.throws(()=>fireBlast(restored,'penetrating'));
 const destroyed=destroyBlast(restored);
 assert.deepEqual(destroyed.ammo,{basic:0,penetrating:0,cluster:0});
 assert.throws(()=>fireBlast({...destroyed,destroyed:false}));
});

import {flak} from '../shared/weapons/freedom-refit-cards.mjs';
import {flashDamage,replayFlashAttack} from '../shared/flash-damage.mjs';
import {newSentriFlight} from '../shared/centauri-combat-data.mjs';
import {initialVorchanDamage} from '../shared/vorchan-damage.mjs';
test('offensive flak flash is Matter, rounds collateral down and excludes ships',()=>{
 for(let die=1;die<=10;die++){const d=flashDamage(flak,{hit:true},{},[die]);assert.equal(d.damage,die+2);assert.equal(d.collateral,Math.floor((die+2)/4));assert.equal(d.matter,true);assert.ok(!d.plasma);}
 assert.equal(flashDamage(flak,{hit:false}).matter,true);
 const id='minbari-sharlin-v3-2e-sf',source={id:'a',owner_id:'p1',q:1,r:-1,facing:3,public_state:{libraryId:id}};
 const flight=(id,owner_id,q=0)=>({...newSentriFlight(),id,owner_id,kind:'fighter-flight',q,r:0,facing:0,status:'deployed'});
 const b=flight('b','p2'),c=flight('c','p1'),z=flight('z','p2',4),ship={id:'s',owner_id:'p2',q:0,r:0,facing:0,public_state:{libraryId:id}};
 const states={a:initialVorchanDamage(id),b,c,z,s:initialVorchanDamage(id)};
 const attack={id:'a:flak:1',shipId:'a',targetId:'b',mountId:'flak',hit:true,collateralAspect:{direction:'forward',relative:0}};
 const args={units:[source,b,c,z,ship],states,attack,weapon:flak,damageDice:[10]};
 let result=replayFlashAttack(args);const journal=[];
 for(let i=0;!result.complete&&i<20;i++){const p=result.pending;journal.push({type:p.type,targetId:p.targetId,value:p.choices[0]});result=replayFlashAttack({...args,journal});}
 assert.equal(result.complete,true);
 assert.equal(result.states.b.fighters.filter(f=>f.destroyed).length,1);
 assert.equal(result.states.b.fighters.filter(f=>f.damage===3).length,5);
 assert.ok(result.states.c.fighters.every(f=>f.damage===3));
 assert.deepEqual(result.states.z,z);assert.deepEqual(result.states.s,states.s);
 assert.throws(()=>replayFlashAttack({...args,attack:{...attack,targetId:'s'}}));
});

test('assigned defensive blast rounds spend selected special ammunition once; unused reserves retain ammunition',()=>{
 const hull={weaponMounts:[{id:'a',weaponId:'medium-blast-cannon'},{id:'b',weaponId:'medium-blast-cannon'}]};
 const t={weaponReadiness:{a:{1:{ammo:{basic:18,penetrating:1,cluster:1}}},b:{1:{ammo:{basic:18,penetrating:1,cluster:1}}}}};
 const assignment={shipId:'station',mountId:'a',gun:1,attackId:'incoming',ammoType:'cluster'};
 commitBlastRound(t,hull,assignment,1);
 commitBlastRound(t,hull,assignment,1);
 assert.deepEqual(t.weaponReadiness.a[1].ammo,{basic:18,penetrating:1,cluster:0});
 assert.deepEqual(t.weaponReadiness.b[1].ammo,{basic:18,penetrating:1,cluster:1});
 commitBlastRound(t,hull,{...assignment,ammoType:'penetrating'},3);
 assert.deepEqual(t.weaponReadiness.a[1].ammo,{basic:18,penetrating:0,cluster:0});
 assert.throws(()=>commitBlastRound(t,hull,assignment,5));
});
