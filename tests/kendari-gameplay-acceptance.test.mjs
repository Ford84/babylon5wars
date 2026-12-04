import test from 'node:test';
import assert from 'node:assert/strict';
import {KENDARI_VENTRUS_SOURCES as sources} from '../shared/kendari-ventrus-sources.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {createBattle,executeBattle,requiredActors} from '../shared/automated-battle.mjs';
import {newVorchanTrialState,VORCHAN_LIBRARY_RECORD as LIB} from '../shared/vorchan-trial-library.mjs';
import {validateFleet,fighterPurchase} from '../shared/fleet-setup.mjs';
import {weaponReadiness} from '../shared/weapon-readiness.mjs';
import {effectiveCondition,systemPowerForHull} from '../shared/ship-condition.mjs';
import {hangarOptions,jumpAvailability,shuttleCombatUnit} from '../shared/vorchan-operations.mjs';
import {checkMountArc,vorchanTargetingPreview} from '../shared/weapon-targeting.mjs';
import {validateFireDeclaration,validateDefensiveAssignment} from '../shared/fire-orders.mjs';
import {interceptModifiers} from '../shared/weapon-interception.mjs';
import {validateElint,elintAttackEffects} from '../shared/elint.mjs';
import {hullModel,tacticalModelYaw} from '../shared/ship-assets.mjs';
import {facingYawRadians} from '../shared/ship-facing.mjs';
const players=[{user_id:'p1'},{user_id:'p2'}],sentri='centauri-sentri-v3-2e-sf';
const row=(id,owner_id,h,q,r,facing,fighterFlights={})=>({id,owner_id,label:h.name,q,r,facing,speed:0,private_state:{trial:{...newVorchanTrialState(id,owner_id,q,r,facing),libraryId:h.id,shipDataRevision:h.dataRevision,fighterFlights}}});
const own=(s,id)=>s.ships.find(x=>x.id===id),trial=x=>x.private_state.trial,die=n=>n===20?1:Math.min(n,5);
function harness(rows){let state=createBattle(rows,players,'standard',{combatFlow:'guided',operations:true}),events=[];return {get s(){return state},events,send(p,c,d=die){try{state=executeBattle(state,p,c,d);events.push(...state.journal);}catch(e){throw Error(state.phase+' T'+state.turn+' '+p+' '+JSON.stringify(c)+': '+e.message,{cause:e});}return state;}};}
function toFire(b,ew={}){
 for(const type of ['power','initiative','ew','jump']){
  const phase={power:'power',initiative:'initiative',ew:'ew_commit',jump:'jump_formation'}[type];
  for(const p of players)for(const x of b.s.ships.filter(x=>x.owner_id===p.user_id)){if(b.s.phase!==phase||b.s.unitPhaseLocks?.[x.id]||b.s.locks[p.user_id])continue;b.send(p.user_id,{type,shipId:x.id,...(type==='jump'?{open:false}:type==='ew'?(ew[x.id]??{}):{})},n=>p.user_id==='p1'?1:Math.min(n,20));}
 }
 let i=0;while(b.s.phase==='movement'){assert.ok(i++<50);b.send(requiredActors(b.s)[0],{type:'movement-done'});}assert.equal(b.s.phase,'fire_commit');
}
function fire(b,shipId,shots){const x=own(b.s,shipId);if(b.s.phase==='fire_commit'&&!b.s.unitPhaseLocks?.[shipId]&&!b.s.locks[x.owner_id])b.send(x.owner_id,{type:'fire',shipId,fire:{shots}});}
function finishGuided(b){let i=0;while(b.s.resolution){assert.ok(i++<150);const z=b.s.resolution;b.send(z.actorId,{type:z.stage.endsWith('_roll')?'combat-roll':z.stage.endsWith('_result')?'combat-ok':'combat-choice',stage:z.stage,attackId:z.attack.id,...(z.candidates.length?{value:z.candidates[0]}:{})},n=>n===10?5:z.stage==='location_roll'||z.stage==='primary_roll'?11:1);}}
const shot=(shipId,targetId,mountId,order=1)=>({shipId,targetId,mountId,gun:1,role:'offensive',order});
function emptyDefence(b){if(b.s.phase==='fire_resolution'&&!b.s.resolution){for(const p of requiredActors(b.s))if(b.s.phase==='fire_resolution'&&!b.s.resolution)b.send(p,{type:'defence',assignments:[]});}}
for(const h of sources)test(h.name+' powered, selectable, full guided weapon cycle and six-fighter launch',()=>{
 const enemy=getBuiltinShip(LIB.id),x=row('a','p1',h,3,10,0,{[sentri]:1}),y=row('b','p2',enemy,6,7,3);
 const entries=[x,y].map(z=>({ownerId:z.owner_id,catalogId:trial(z).libraryId,q:z.q,r:z.r,facing:z.facing,speed:0,fighterFlights:trial(z).fighterFlights}));
 assert.equal(validateFleet(entries,players,'standard','free').length,2);assert.equal(fighterPurchase(h,{[sentri]:1}).count,6);assert.throws(()=>fighterPurchase(h,{[sentri]:2}));
 const b=harness([x,y]),a=own(b.s,'a');assert.equal(effectiveCondition(trial(a),1).sensorStrength,h.sensorStrength);assert.equal(jumpAvailability(b.s,a).ready,true);
 assert.equal(hangarOptions(b.s,a).rate,6);assert.equal(b.s.fighterFlights.find(f=>f.carrierId==='a').fighters.length,6);
 const craft=b.s.shuttles.filter(c=>c.carrierId==='a');assert.equal(craft.length,2);for(const c of craft){assert.equal(c.stats.boxes,h.hangar.shuttleDamageBoxes);assert.equal(c.stats.thrust,h.hangar.shuttleThrust);assert.equal(c.stats.defence.forward,h.hangar.shuttleDefence[0]);assert.equal(c.stats.defence.port,h.hangar.shuttleDefence[1]);}
 const preview=vorchanTargetingPreview({shooter:{...y,libraryId:LIB.id,hullClass:LIB.class},target:{...shuttleCombatUnit({...craft[0],q:3,r:10,facing:0}),libraryId:craft[0].stats.id,hullClass:'shuttle'},mountId:'twin_nose_port',attackerOffensiveEW:2});assert.equal(preview.breakdown.baseDefence,h.hangar.shuttleDefence[0]);
 toFire(b,{a:{offensive:{b:Math.min(6,h.sensorStrength)}}});
 const front=h.weaponMounts.find(m=>m.section==='forward'&&m.weaponId!=='sentinel-point-defence'&&checkMountArc({shooter:own(b.s,'a'),target:own(b.s,'b'),arc:m.arc}).allowed);assert.ok(front);
 const w=getBuiltinShip(h.id).weapons.find(w=>w.id===front.weaponId);assert.equal(systemPowerForHull(h.id)[front.id],w.powerRequired);assert.equal(weaponReadiness({mountId:front.id,turn:1,trial:trial(own(b.s,'a'))}).ready,true);
 fire(b,'a',[shot('a','b',front.id)]);fire(b,'b',[]);emptyDefence(b);finishGuided(b);assert.equal(b.s.phase,'hangar');assert.ok(Object.values(trial(own(b.s,'b')).condition.damage.tracks).some(t=>t.marked>0));
 assert.equal(trial(own(b.s,'a')).weaponReadiness[front.id][1].lastFiredTurn,1);
 const flight=b.s.fighterFlights.find(f=>f.carrierId==='a');b.send('p1',{type:'hangar',shipId:'a',launchFighters:[flight.id]});if(b.s.phase==='hangar')b.send('p2',{type:'hangar',shipId:'b'});
 assert.equal(b.s.turn,2);assert.equal(b.s.fighterFlights.find(f=>f.id===flight.id).status,'deployed');
 assert.equal(weaponReadiness({mountId:front.id,turn:2,trial:trial(own(b.s,'a'))}).ready,w.armingTurns===1);
 for(let facing=0;facing<6;facing++)assert.equal(tacticalModelYaw(facing,hullModel(h.id)),facingYawRadians(facing));
});
for(const h of sources.filter(h=>h.elint))test(h.name+' friendly Sentinel non-stacking through battle commands and ELINT support',()=>{
 const enemy=getBuiltinShip(LIB.id),b=harness([row('guard','p1',h,4,9,0),row('ally','p1',enemy,3,10,0),row('attacker','p2',enemy,6,7,3)]);
 toFire(b,{guard:{offensive:{ally:1,attacker:4},elint:{defensive:{ally:2}}},ally:{offensive:{attacker:2}}});
 const g=own(b.s,'guard'),a=own(b.s,'ally'),e=own(b.s,'attacker'),units=b.s.ships;
 assert.equal(elintAttackEffects({shooter:a,target:e,units,baseDefence:15}).offensive,2);assert.equal(elintAttackEffects({shooter:e,target:a,units,baseDefence:15}).defensive,1);
 const sentinels=h.weaponMounts.filter(m=>m.weaponId==='sentinel-point-defence'&&checkMountArc({shooter:g,target:e,arc:m.arc}).allowed);assert.ok(sentinels.length>=2);
 const reserve=sentinels.slice(0,2).map(m=>({shipId:g.id,mountId:m.id,gun:1,role:'defensive'}));
 assert.throws(()=>validateFireDeclaration({playerId:'p1',ships:units,turn:1,fire:{shots:[shot(g.id,e.id,reserve[0].mountId)]}}),/defensive only/);
 const off=shot(e.id,a.id,'twin_nose_port'),declarations=[{playerId:'p1',fire:validateFireDeclaration({playerId:'p1',ships:units,turn:1,fire:{shots:reserve}})},{playerId:'p2',fire:validateFireDeclaration({playerId:'p2',ships:units,turn:1,fire:{shots:[off]}})}];
 const assignments=reserve.map(({shipId,mountId,gun})=>({shipId,mountId,gun,attackId:'attacker:twin_nose_port:1'}));
 assert.deepEqual(validateDefensiveAssignment({playerId:'p1',ships:units,declarations,assignments}).assignments,assignments);
 const result=interceptModifiers({ships:units,declarations,defences:[{playerId:'p1',defence:{assignments}}]})['attacker:twin_nose_port:1'];assert.equal(result.total,-3);assert.equal(result.contributions.filter(x=>x.suppressedByNonStacking).length,1);
 const t=structuredClone(trial(g));t.powerAllocation.deactivated=[reserve[0].mountId];assert.equal(weaponReadiness({trial:t,mountId:reserve[0].mountId,turn:1}).ready,false);
 fire(b,'guard',reserve);fire(b,'ally',[]);fire(b,'attacker',[off]);assert.equal(b.s.phase,'fire_resolution');assert.equal(b.s.resolution??null,null);
 b.send('p1',{type:'defence',assignments});finishGuided(b);assert.equal(b.s.phase,'hangar');assert.ok(reserve.every(m=>trial(own(b.s,'guard')).weaponReadiness[m.mountId][1].lastFiredTurn===1));
});
for(const h of sources.filter(h=>!h.elint))test(h.name+' raking laser and non-scout EW limitations',()=>{
 const enemy=getBuiltinShip(LIB.id),mount=h.weaponMounts.find(m=>m.weaponId==='tactical-laser'||m.weaponId==='assault-laser'),a=row('a','p1',h,3,10,0),brow=row('b','p2',enemy,6,7,3);
 a.facing=[0,1,2,3,4,5].find(facing=>checkMountArc({shooter:{...a,facing},target:brow,arc:mount.arc}).allowed);trial(a).facing=a.facing;
 const b=harness([a,brow]);assert.throws(()=>validateElint({ship:own(b.s,'a'),units:b.s.ships,offensive:{},elint:{blanket:4}}),/Only an ELINT/);
 toFire(b,{a:{offensive:{b:6}}});fire(b,'a',[{...shot('a','b',mount.id),mode:'Raking'}]);fire(b,'b',[]);emptyDefence(b);finishGuided(b);
 assert.equal(b.s.phase,'hangar');assert.ok(b.events.flatMap(j=>j.attacks??[]).some(x=>x.mode==='Raking'&&x.effect==='beam'&&x.damage>0));assert.ok(Object.values(trial(own(b.s,'b')).condition.damage.tracks).some(t=>t.marked>0));
});
