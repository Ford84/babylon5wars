import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattle,executeBattle,battleView,requiredActors} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {advanceHex,movementHeading} from '../shared/movement-rules.mjs';
import {applyMeteorDefenceToStrike,unspentMeteorGuns} from '../shared/terrain-meteor-defence.mjs';
import {meteorTerrainEntries} from '../shared/terrain-meteor-strikes.mjs';
import {resolveMeteorSwarm} from '../shared/terrain-hazards.mjs';
import {weaponReadiness} from '../shared/weapon-readiness.mjs';
import {weaponEffects,weaponPlaybackDuration,isWeaponPlaybackEvent} from '../shared/weapon-effects.mjs';
const gunA='twin_nose_port:1',gunB='twin_nose_starboard:1';
test('meteor defence spends only selected guns; combined ratings do not degrade; all remain reserved',()=>{
 const trial={terrainMeteorDefence:{turn:1,spent:false,guns:[{mountId:'a',gun:1,intercept:-4},{mountId:'b',gun:1,intercept:-3},{mountId:'c',gun:1,intercept:-2}]},weaponReadiness:{a:{1:{lastFiredTurn:0}},b:{1:{lastFiredTurn:0}},c:{1:{lastFiredTurn:0}}}};
 assert.equal(applyMeteorDefenceToStrike(trial,1,8,[]).damage,8);
 assert.equal(unspentMeteorGuns(trial,1).length,3);
 assert.deepEqual(applyMeteorDefenceToStrike(trial,1,8,['a:1','b:1']),{damage:1,interceptRating:-7,gunIds:['a:1','b:1']});
 assert.equal(trial.weaponReadiness.a[1].lastFiredTurn,1);assert.equal(trial.weaponReadiness.c[1].lastFiredTurn,0);
 assert.throws(()=>applyMeteorDefenceToStrike(trial,1,8,['a:1']),/unused/);
 assert.throws(()=>applyMeteorDefenceToStrike(trial,1,8,['c:1','c:1']),/Invalid/);
 assert.equal(applyMeteorDefenceToStrike(trial,1,1,['c:1']).damage,0);assert.equal(unspentMeteorGuns(trial,1).length,0);
 assert.equal(unspentMeteorGuns({...trial,terrainMeteorDefence:{...trial.terrainMeteorDefence,spent:true,spentGunIds:undefined}},1).length,0);
});
function setup({interactive=false,reserve=true}={}){
 const members=[{user_id:'p1'},{user_id:'p2'}],rows=members.map((m,i)=>({id:'s'+i,owner_id:m.user_id,label:'Ship '+i,q:3+i,r:10-i,facing:3*i,speed:6,private_state:{trial:{...newVorchanTrialState('s'+i,m.user_id,3+i,10-i,3*i),speed:6}}}));
 let s=createBattle(rows,members,'standard',{combatFlow:'automatic'});
 for(const p of members)s=executeBattle(s,p.user_id,{type:'power'},()=>5);
 s=executeBattle(s,'p1',{type:'initiative'},()=>3);s=executeBattle(s,'p2',{type:'initiative'},()=>1);
 const actor=s.moveOrder[0],opponent=members.find(m=>m.user_id!==actor).user_id,ship=s.ships.find(x=>x.owner_id===actor),destination=advanceHex(ship,ship.facing),second=advanceHex(destination,ship.facing);
 s.scenario.terrainHazards=[{id:'swarm',type:'meteor-swarm',hexes:[destination,second]}];
 for(const p of members)s=executeBattle(s,p.user_id,{type:'ew',offensive:{},...(p.user_id===actor&&reserve?{meteorDefence:[{mountId:'twin_nose_port',gun:1},{mountId:'twin_nose_starboard',gun:1}]}:{})},()=>5);
 if(interactive){s.interactiveDice=true;s.combatFlow='guided';}
 return {s,actor,opponent,destination,second,shipId:ship.id};
}
test('actual multihex move pauses on first hit; owner may split reserved guns and resume remaining travel',()=>{
 let {s,actor,opponent,destination,second,shipId}=setup(),rolls=[];
 const die=sides=>{rolls.push(sides);return sides===20&&rolls.length===1?20:1;};
 s=executeBattle(s,actor,{type:'move',action:{type:'advance',hexes:3}},die);
 let ship=s.ships.find(x=>x.id===shipId),p=s.meteorPending;
 assert.ok(p);assert.deepEqual(rolls,[20]);assert.deepEqual({q:ship.q,r:ship.r},destination);
 assert.equal(ship.private_state.trial.movement.state.remaining,5);assert.deepEqual(requiredActors(s),[actor]);
 assert.deepEqual(battleView(s,opponent).meteorPending,{waiting:true});assert.equal(battleView(s,actor).meteorPending.guns.length,2);
 assert.throws(()=>executeBattle(s,opponent,{type:'meteor-intercept',id:p.id,guns:[gunA]},()=>1),/Wait|meteor/i);
 assert.throws(()=>executeBattle(s,actor,{type:'movement-done'},()=>1),/meteor/i);
 assert.throws(()=>executeBattle(s,actor,{type:'meteor-intercept',id:p.id,guns:['invented:1']},()=>1),/reserved/i);
 s=executeBattle(s,actor,{type:'meteor-intercept',id:p.id,guns:[gunA]},()=>1);
 assert.ok(s.meteorPending);assert.notEqual(s.meteorPending.id,p.id);
 assert.deepEqual(battleView(s,actor).meteorPending.guns.map(g=>g.id),[gunB]);
 assert.throws(()=>executeBattle(s,actor,{type:'meteor-intercept',id:p.id,guns:[gunB]},()=>1),/current meteor/i);
 const nextId=s.meteorPending.id;
 s=executeBattle(s,actor,{type:'meteor-intercept',id:nextId,guns:[]},()=>1);
 assert.equal(s.meteorPending,undefined);ship=s.ships.find(x=>x.id===shipId);
 assert.deepEqual({q:ship.q,r:ship.r},destination);
 const t=ship.private_state.trial;assert.deepEqual(unspentMeteorGuns(t,s.turn).map(g=>g.mountId),['twin_nose_starboard']);
 assert.ok(weaponReadiness({mountId:'twin_nose_starboard',gun:1,turn:s.turn,trial:t}).reasons.includes('Gun reserved for meteor defence'));
 assert.ok(s.journal.some(e=>e.type==='terrain_meteor_strike'&&!e.intercepted));
 s=executeBattle(s,actor,{type:'move',action:{type:'advance',hexes:1}},()=>16);
 assert.ok(s.meteorPending);ship=s.ships.find(x=>x.id===shipId);assert.deepEqual({q:ship.q,r:ship.r},second);
 assert.deepEqual(battleView(s,actor).meteorPending.guns.map(g=>g.id),[gunB]);
});
test('interactive dice checkpoint persists detection before the interception choice and rolls damage after it',()=>{
 let {s,actor,destination,shipId}=setup({interactive:true});
 const command={type:'move',action:{type:'advance',hexes:2}};
 s=executeBattle(s,actor,command,()=>20);
 assert.equal(s.diceRequest.label,'Meteor Swarm Check');assert.equal(s.meteorPending,undefined);
 let request=s.diceRequest.id;
 s=executeBattle(s,actor,{type:'dice-roll',requestId:request},()=>20);
 s=executeBattle(s,actor,{type:'dice-ok',requestId:request},()=>{throw Error('unexpected reroll');});
 assert.ok(s.meteorPending);assert.equal(s.diceRequest,null);
 let ship=s.ships.find(x=>x.id===shipId);assert.deepEqual({q:ship.q,r:ship.r},destination);
 const id=s.meteorPending.id;
 s=executeBattle(s,actor,{type:'meteor-intercept',id,guns:[gunA]},()=>1);
 assert.equal(s.diceRequest.label,'Meteor Strike Damage');assert.equal(s.meteorPending.id,id);
 assert.equal(s.meteorPending.results.length,0);
});
test('overlapping meteor zones produce one check per entered hex and use the highest scenario modifier',()=>{
 const cell={q:4,r:5},hazards=[{id:'a',type:'meteor-swarm',classModifier:-1,hexes:[cell]},{id:'b',type:'meteor-swarm',classModifier:2,hexes:[cell]},{id:'dust',type:'dust',hexes:[cell]}];
 assert.deepEqual(meteorTerrainEntries(hazards,[cell,cell]).map(x=>[x.step,x.hazardId]),[[1,'dust'],[1,'b'],[2,'dust'],[2,'b']]);
 assert.equal(resolveMeteorSwarm({roll:16,size:'heavy_combat',speed:6,profile:{},expertHelmsman:true}).hits,0);
 assert.equal(resolveMeteorSwarm({roll:19,size:'fighter',speed:6,profile:{},expertPilotSkill:1}).hits,0);
});
test('strike playback uses settled outcome, shows interception and only residual damage reaches ship',()=>{
 const base={id:'strike',event_type:'terrain_meteor_strike',public:{shipId:'s',q:4,r:5,heading:1,damage:7,intercepted:false}};
 assert.ok(isWeaponPlaybackEvent(base));const [rock]=weaponEffects(base);assert.deepEqual(rock.from,{q:5,r:5});assert.deepEqual(rock.to,{q:4,r:5});assert.equal(rock.effect,'meteor');
 const partial=weaponEffects({...base,public:{...base.public,intercepted:true,damage:3}});
 assert.deepEqual(partial.map(x=>x.effect),['meteor','meteor-interceptor','meteor-fragment']);assert.deepEqual(partial[2].to,rock.to);assert.ok(weaponPlaybackDuration(partial)>750);
 const blocked=weaponEffects({...base,public:{...base.public,intercepted:true,damage:0}});assert.equal(blocked.length,2);assert.ok(blocked.every(e=>e.to.q!==4||e.to.r!==5));
 assert.deepEqual(weaponEffects({...base,public:{...base.public,heading:6}}),[]);
});

import {startMeteorExposure} from '../shared/terrain-meteor-strikes.mjs';
import {newSentriFlight,eligibleFighterSlots} from '../shared/centauri-combat-data.mjs';
test('meteor exposure checks each active fighter slot independently, and damage cannot transfer to another fighter',()=>{
 const flight={...newSentriFlight(4),id:'flight',owner_id:'p1',kind:'fighter-flight',status:'deployed',q:4,r:5,facing:1,motionFacing:1,speed:6};
 flight.fighters[1].droppedOut=true;flight.fighters[3].destroyed=true;
 const s={turn:2,phase:'movement',journal:[],scenario:{terrainHazards:[]}},entry={hazardId:'m',hazardType:'meteor-swarm',q:4,r:5,step:1},h={id:'m',type:'meteor-swarm',hexes:[{q:4,r:5}]};
 const rolls=[1,20,10],sides=[];
 assert.equal(startMeteorExposure(s,flight,entry,h,n=>{sides.push(n);const roll=rolls.shift();assert.ok(roll>=1&&roll<=n);return roll;}),true);
 assert.deepEqual(sides,[20,20,10]);assert.equal(rolls.length,0);
 const checks=s.journal.filter(e=>e.type==='terrain_hazard_resolved');
 assert.deepEqual(checks.map(e=>[e.fighterSlot,e.roll]),[[1,1],[3,20]]);
 assert.equal(flight.fighters[0].damage,0);assert.equal(flight.fighters[1].damage,0);assert.ok(flight.fighters[2].damage>0);assert.equal(flight.fighters[2].lastDamagedTurn,2);
 assert.equal(s.journal.filter(e=>e.type==='terrain_meteor_strike').length,1);
 assert.equal(s.journal.find(e=>e.type==='terrain_meteor_strike').fighterSlot,3);
 assert.equal(s.meteorPending,undefined);
});
test('each fighter that survives the first hex receives its own next-hex check',()=>{
 const flight={...newSentriFlight(3),id:'flight',owner_id:'p1',kind:'fighter-flight',status:'deployed',q:4,r:5,facing:1,motionFacing:1,speed:6};
 const s={turn:2,phase:'movement',journal:[],scenario:{terrainHazards:[]}},h={id:'m',type:'meteor-swarm',hexes:[{q:4,r:5},{q:5,r:5}]};
 startMeteorExposure(s,flight,{hazardId:'m',hazardType:'meteor-swarm',q:4,r:5,step:1},h,n=>n===20?20:10);
 const survivors=eligibleFighterSlots(flight);
 assert.equal(s.journal.filter(e=>e.type==='terrain_hazard_resolved').length,3);
 startMeteorExposure(s,flight,{hazardId:'m',hazardType:'meteor-swarm',q:5,r:5,step:2},h,()=>1);
 assert.deepEqual(s.journal.filter(e=>e.type==='terrain_hazard_resolved'&&e.step===2).map(e=>e.fighterSlot),survivors);
});
