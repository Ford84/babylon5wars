import test from 'node:test';
import assert from 'node:assert/strict';
import {equivalentShieldDefault,resolvedShieldChoices,groupShieldChoices,assignShieldGroup} from '../shared/shield-choice-groups.mjs';
import {validateShieldDecisions,shieldAttackEntries} from '../shared/shield-decisions.mjs';
const a={id:'shield_a',strength:6},b={id:'shield_b',strength:6};
const option=(i,extra={})=>({attackId:'shargoti:gun:'+i,sourceId:'shargoti',targetId:'planet-killer',choices:[a,b],...extra});
test('thirteen equivalent incoming attacks require one group and no manual selection',()=>{
 const opts=Array.from({length:13},(_,i)=>option(i));
 const values=resolvedShieldChoices(opts),groups=groupShieldChoices(opts,values);
 assert.equal(groups.length,1);assert.equal(groups[0].attacks.length,13);assert.equal(groups[0].selected,a.id);
 assert.deepEqual(Object.values(values),Array(13).fill(a.id));assert.deepEqual(validateShieldDecisions(opts,values),values);
 const all=assignShieldGroup({},groups[0],b.id),manual={...all,[opts[3].attackId]:a.id};
 const mixed=groupShieldChoices(opts,resolvedShieldChoices(opts,manual))[0];
 assert.equal(mixed.mixed,true);assert.equal(mixed.selected,'');assert.equal(manual[opts[3].attackId],a.id);
 assert.equal(Object.values(manual).filter(x=>x===b.id).length,12);
 assert.deepEqual(validateShieldDecisions(opts,manual),manual);
});
test('different targets, sources, covering shields or protection do not get merged',()=>{
 const opts=[option(1),option(2,{choices:[b,a]}),option(3,{sourceId:'another'}),option(4,{targetId:'another'}),option(5,{choices:[a,{id:'shield_c',strength:6}]}),option(6,{choices:[a,{...b,absorptionDisabled:true}]})];
 const groups=groupShieldChoices(opts,resolvedShieldChoices(opts));assert.deepEqual(groups.map(g=>g.attacks.length),[2,1,1,1,1]);
 assert.equal(groups[4].selected,'');
});
test('unequal strength or absorption needs a deliberate choice; stale choices are not submitted',()=>{
 for(const choices of [[a,{...b,strength:5}],[a,{...b,absorptionDisabled:true}],[a,{...b,absorptionStrength:4}]]){
  const o=option(1,{choices});assert.equal(equivalentShieldDefault(o),'');
  assert.deepEqual(resolvedShieldChoices([o],{[o.attackId]:'invalid'}),{});
  assert.throws(()=>validateShieldDecisions([o],{}),/Select each/);
  assert.deepEqual(validateShieldDecisions([o],resolvedShieldChoices([o],{[o.attackId]:b.id})),{[o.attackId]:b.id});
 }
});
test('sustained attacks remain individual because shield absorption history can differ',()=>{
 const opts=[option(1,{mode:'Sustained'}),option(2,{mode:'Sustained'}),option(3)];
 const values=resolvedShieldChoices(opts);assert.deepEqual(values,{[opts[2].attackId]:a.id});
 assert.equal(groupShieldChoices(opts,values).length,3);
});
test('public attack labels retain mount, gun, mode and fighter weapon identity without changing IDs',()=>{
 const units=[{id:'shargoti',owner_id:'p2'},{id:'planet-killer',owner_id:'p1'},{id:'fighter',owner_id:'p2'}];
 const entries=shieldAttackEntries({units,turn:1,declarations:[{playerId:'p2',fire:{shots:[{role:'offensive',shipId:'shargoti',targetId:'planet-killer',mountId:'laser_1',gun:2,mode:'Raking'}]}}],fighterOrders:[{attackerId:'fighter',targetId:'planet-killer',weaponId:'tail'}]});
 assert.equal(entries[0].id,'shargoti:laser_1:2');assert.equal(entries[0].mountId,'laser_1');assert.equal(entries[0].gun,2);assert.equal(entries[0].mode,'Raking');assert.equal(entries[1].weaponId,'tail');
});
