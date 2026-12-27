import test from 'node:test';import assert from 'node:assert/strict';
import {isWeaponPlaybackEvent,weaponEffects,sampleWeaponEffect,weaponPlaybackDuration} from '../shared/weapon-effects.mjs';
import {scsDamageMarkers} from '../shared/scs-markers.mjs';
import {VORCHAN_SCS_IDENTIFICATION as SCS} from '../shared/vorchan-scs-identification.mjs';
test('effects travel from the saved firing hex to the target and only hits produce impacts',()=>{
 const event={public:{attacks:[{id:'a',from:{q:1,r:2},to:{q:9,r:6},hit:true,effect:'plasma'},{id:'b',from:{q:9,r:6},to:{q:1,r:2},hit:false,effect:'pulse'}]}};
 const effects=weaponEffects(event);assert.equal(effects.length,2);assert.equal(sampleWeaponEffect(effects[0],0).t,0);assert.equal(sampleWeaponEffect(effects[0],310).t,.5);
 assert.equal(sampleWeaponEffect(effects[0],620).t,1);assert.equal(sampleWeaponEffect(effects[0],620).impact,1);
 assert.equal(sampleWeaponEffect(effects[1],760).impact,0);assert.equal(sampleWeaponEffect(effects[0],weaponPlaybackDuration(effects)).visible,false);
 assert.deepEqual(event.public.attacks[0].to,{q:9,r:6});
});
test('live SCS maps all 281 boxes exactly once and partial damage uses its actual system track',()=>{
 assert.equal(scsDamageMarkers(null).length,0);
 const partial=scsDamageMarkers({tracks:{sensors:{marked:3}}});assert.equal(partial.length,3);assert.ok(partial.every(x=>x.systemId==='sensors'&&x.rect.length===4));
 const all=scsDamageMarkers({tracks:Object.fromEntries(SCS.systems.map(x=>[x.id,{marked:x.boxes}]))});assert.equal(all.length,281);assert.equal(new Set(all.map(x=>x.id)).size,281);
});

test('Planet-Cracker settled event plays an uninterrupted four-hex beam without damage-roll impacts',()=>{
 const event={id:'settled',event_type:'planet_cracker_fired',public:{hexes:[6,7,8,9].map(q=>({q,r:10})),removedUnits:['a'],removedObjects:['planet']}};
 const [e]=weaponEffects(event);assert.equal(e.effect,'planet-cracker');assert.deepEqual(e.from,{q:5,r:10});assert.deepEqual(e.to,{q:9,r:10});assert.equal(sampleWeaponEffect(e,180).t,1);assert.equal(sampleWeaponEffect(e,900).visible,true);assert.equal(sampleWeaponEffect(e,900).impact,0);assert.equal(sampleWeaponEffect(e,weaponPlaybackDuration([e])).visible,false);
 assert.deepEqual(weaponEffects({...event,event_type:'planet_cracker_cancelled'}),[]);assert.deepEqual(weaponEffects({...event,public:{hexes:[{q:1,r:1}]}}),[]);assert.equal(event.public.hexes.length,4);
});

test('public ballistic playback uses saved geometry and terminal result without private fields',()=>{
 const event={id:'event-1',event_type:'ballistic_salvo_disposition',public:{origin:{q:1,r:2},targetAtResolution:{q:8,r:3},targetAtLaunch:{q:4,r:3},disposition:'hit',count:3,hits:1,intercepted:2,privateMount:'secret'}};
 const before=structuredClone(event);
 assert.equal(isWeaponPlaybackEvent(event),true);
 const effect=weaponEffects(event).find(e=>e.id==='event-1-remaining');
 assert.deepEqual(effect.from,{q:1,r:2});assert.deepEqual(effect.to,{q:8,r:3});
 assert.equal(effect.hit,true);assert.equal(effect.intercepted,2);assert.equal(effect.privateMount,undefined);
 assert.equal(sampleWeaponEffect(effect,620).impact,1);
 assert.deepEqual(event,before);
 for(const disposition of ['missed','intercepted'])assert.ok(weaponEffects({...event,public:{...event.public,disposition}}).filter(e=>e.effect==='ballistic'&&!e.interceptionFlash).every(e=>sampleWeaponEffect(e,620).impact===0));
 for(const disposition of ['cancelled','out_of_range','target_unavailable','area_effect_resolved'])assert.deepEqual(weaponEffects({...event,public:{...event.public,disposition}}),[]);
 assert.deepEqual(weaponEffects({...event,public:{...event.public,origin:null}}),[]);
});

test('ballistic formations are bounded and use only public weapon identity',()=>{
 const event={event_type:'ballistic_salvo_disposition',public:{origin:{q:0,r:0},targetAtResolution:{q:5,r:2},disposition:'hit',count:20,hits:20,weaponId:'class-s-missile-rack'}};
 const [missile]=weaponEffects(event);assert.equal(missile.projectile,'missile');assert.equal(missile.formationCount,6);assert.equal(missile.count,20);
 const [torpedo]=weaponEffects({...event,public:{...event.public,weaponId:'ion-torpedo',count:2,hits:2}});assert.equal(torpedo.projectile,'torpedo');assert.equal(torpedo.formationCount,2);assert.notEqual(torpedo.colour,missile.colour);
 const [unknown]=weaponEffects({...event,public:{...event.public,weaponId:undefined,missileType:'secret'}});assert.equal(unknown.projectile,'generic');assert.equal(unknown.missileType,undefined);
});

test('ballistic interception separates stopped projectiles from survivors',()=>{
 const event={id:'s',event_type:'ballistic_salvo_disposition',public:{origin:{q:0,r:0},targetAtResolution:{q:10,r:0},count:4,hits:1,intercepted:2,disposition:'hit'}};
 const effects=weaponEffects(event),stopped=effects.find(e=>e.interceptionFlash),remaining=effects.find(e=>e.id==='s-remaining');
 assert.equal(stopped.formationCount,2);assert.equal(remaining.formationCount,1);
 assert.ok(stopped.to.q<remaining.to.q);assert.equal(remaining.hit,true);
 assert.ok(weaponEffects({...event,public:{...event.public,disposition:'intercepted'}}).every(e=>e.id!=='s-remaining'));
 const miss=weaponEffects({...event,public:{...event.public,intercepted:0,hits:0,disposition:'missed',missReason:'interception_modifier'}});
 assert.ok(miss.some(e=>e.effect==='ballistic-defence'));assert.equal(miss.find(e=>e.id==='s-miss').hit,false);
});

test('mixed ballistic outcomes produce distinct endpoints and bounded impact effects',()=>{
 const event={id:'mixed',event_type:'ballistic_salvo_disposition',public:{origin:{q:0,r:0},targetAtResolution:{q:8,r:2},count:12,hits:4,intercepted:3,disposition:'hit'}};
 const effects=weaponEffects(event),hit=effects.find(e=>e.id==='mixed-remaining'),miss=effects.find(e=>e.id==='mixed-miss');
 assert.deepEqual(hit.to,{q:8,r:2});assert.notDeepEqual(miss.to,hit.to);assert.equal(hit.impactCount,3);assert.equal(sampleWeaponEffect(miss,620).impact,0);
 assert.ok(effects.filter(e=>e.effect==='ballistic').reduce((n,e)=>n+e.formationCount,0)<=6);
});

test('energy mine playback requires an authorised final reveal and depicts resolved area only',()=>{
 const mine={id:'mine',revealed:true,stage:'complete',origin:{q:0,r:0},target:{q:5,r:0},impact:{kind:'scatter',hex:{q:6,r:1}}};
 const event={id:'roll',event_type:'energy_mine_roll',public:{mine}};
 assert.equal(isWeaponPlaybackEvent(event),true);
 const effects=weaponEffects(event),blast=effects.filter(e=>e.effect==='energy-mine-blast');
 assert.equal(blast.length,7);assert.equal(new Set(blast.map(e=>e.to.q+','+e.to.r)).size,7);
 assert.deepEqual(blast.find(e=>e.centre).to,mine.impact.hex);
 assert.deepEqual(effects.find(e=>e.id==='roll-scatter').from,mine.target);
 assert.ok(blast.every(e=>e.delay===940));
 for(const patch of [{revealed:false},{stage:'distance'},{impact:undefined}])assert.deepEqual(weaponEffects({...event,public:{mine:{...mine,...patch}}}),[]);
 const fizz=weaponEffects({...event,public:{mine:{...mine,impact:{kind:'fizzle',hex:null}}}});
 assert.equal(fizz.filter(e=>e.effect==='energy-mine-blast').length,0);assert.ok(fizz.some(e=>e.effect==='energy-mine-fizzle'));
 const direct=weaponEffects({...event,public:{mine:{...mine,impact:{kind:'hit',hex:mine.target}}}});
 assert.equal(direct.length,8);assert.ok(direct.filter(e=>e.centre).every(e=>e.delay===620));
});

test('specialist playback derives identity from public terminal fields only',()=>{
 const event={id:'special',event_type:'ballistic_salvo_disposition',public:{origin:{q:0,r:0},targetAtResolution:{q:5,r:1},disposition:'hit',count:1,hits:1,weaponId:'class-s-missile-rack'}};
 const effect=patch=>weaponEffects({...event,public:{...event.public,...patch}})[0];
 assert.equal(effect({privateMissileType:'F'}).specialist,null);
 for(const [code,name] of Object.entries({F:'flash',H:'heavy',A:'anti-fighter',L:'long-range',P:'piercing',X:'harm',M:'multiwarhead',C:'chaff'}))assert.equal(effect({missileType:code}).specialist,name);
 assert.equal(effect({weaponId:'confederation-em-missile'}).specialist,'em');
 assert.equal(effect({weaponId:'confederation-ionic-rocket-pod'}).specialist,'ionic');
 const multi=effect({missileType:'M',hits:6});assert.equal(multi.formationCount,6);assert.equal(multi.impactCount,3);
 assert.equal(effect({disposition:'missed',hits:0}).hit,false);
});

test('ballistic and mine playback rejects private-only payloads and reduced motion preserves outcomes',()=>{
 const p={origin:{q:0,r:0},targetAtResolution:{q:3,r:1},disposition:'hit',count:1,hits:1,missileType:'F'};
 assert.deepEqual(weaponEffects({event_type:'ballistic_salvo_disposition',...p}),[]);
 assert.deepEqual(weaponEffects({event_type:'energy_mine_roll',mine:{revealed:true,stage:'complete',origin:p.origin,target:p.targetAtResolution,impact:{kind:'hit',hex:p.targetAtResolution}}}),[]);
 const [hit]=weaponEffects({event_type:'ballistic_salvo_disposition',public:p});
 assert.equal(sampleWeaponEffect(hit,0,true).t,1);assert.equal(sampleWeaponEffect(hit,0,true).impact,0);
 assert.equal(sampleWeaponEffect(hit,620,true).impact,1);assert.equal(sampleWeaponEffect(hit,1040,true).visible,false);
 const [miss]=weaponEffects({event_type:'ballistic_salvo_disposition',public:{...p,disposition:'missed',hits:0}});
 assert.equal(sampleWeaponEffect(miss,620,true).impact,0);
});
