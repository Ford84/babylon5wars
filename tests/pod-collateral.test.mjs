import test from 'node:test';
import assert from 'node:assert/strict';
import {initialiseBattle} from '../shared/battle-initialisation.mjs';
import {newVorchanTrialState,VORCHAN_LIBRARY_RECORD as LIB} from '../shared/vorchan-trial-library.mjs';
import {PRIMUS} from '../shared/primus.mjs';
import {SECUNDUS} from '../shared/secundus.mjs';
import {isBreachingPod,podFireBlock} from '../shared/breaching-pod-rules.mjs';
import {shuttleCombatUnit} from '../shared/vorchan-operations.mjs';
import {podCollateralHost,ballisticCollateralAttack,shipFireQueue} from '../shared/pod-collateral.mjs';
import {validateFireDeclaration} from '../shared/fire-orders.mjs';
import {resolveVorchanShipFire,attackId} from '../shared/weapon-resolution.mjs';
import {beginGuidedCombat,advanceGuidedCombat} from '../shared/guided-combat.mjs';
import {adjudicateVorchanShipTier} from '../shared/vorchan-tier-adjudicator.mjs';
import {resolveBallisticShipTier} from '../shared/ballistic-ship-tier.mjs';
const players=[{user_id:'a'},{user_id:'b'}];
const row=(id,owner,h,q,r,facing,boarding)=>({id,owner_id:owner,label:id,q,r,facing,speed:0,private_state:{trial:{...newVorchanTrialState(id,owner,q,r,facing),libraryId:h.id,shipDataRevision:h.dataRevision,boarding}}});
function make(){const s=initialiseBattle([row('escort','a',LIB,3,10,0),row('host','a',PRIMUS,6,7,3),row('carrier','b',SECUNDUS,9,7,3,{shuttles:1})],players,'standard',{operations:true});for(const x of s.ships){const t=x.private_state.trial;t.ewAllocation={turn:1,offensive:{},defensive:0,elint:{}};t.powerAllocation={turn:1,deactivated:[],reactorShutdown:false};}const p=s.shuttles.find(isBreachingPod);Object.assign(p,{q:6,r:7,facing:3,status:'deployed',podAttachment:{targetId:'host',targetOwnerId:'a',section:'aft',side:'aft',relativeFacing:0,attachedTurn:1}});s.defences=[{playerId:'a',defence:{assignments:[]},directions:{}},{playerId:'b',defence:{assignments:[]},directions:{}}];return {s,p,units:[...s.ships,shuttleCombatUnit(p)],host:s.ships[1],source:s.ships[0]};}
test('ordinary fire at attached pod creates separate automatic host hit despite failed to-hit; host cannot fire at own pod',()=>{const {s,p,units,host,source}=make();assert.match(podFireBlock(host,p,{collateralSupported:true}),/host/);assert.equal(podCollateralHost(source,p,units).id,'host');const shot={shipId:source.id,targetId:p.id,mountId:'twin_nose_port',gun:1,role:'offensive',order:1};const fire=validateFireDeclaration({playerId:'a',ships:units,turn:1,fire:{shots:[shot]}});s.declarations=[{playerId:'a',fire}];assert.equal(shipFireQueue(s.declarations,units).length,2);const result=resolveVorchanShipFire({turn:1,ships:units,declarations:s.declarations,defences:s.defences,rolls:[{attackId:attackId(shot),roll:20}],terrainVerified:true});assert.equal(result.complete,true,JSON.stringify(result.results));assert.equal(result.results[0].hit,false);assert.equal(result.results[1].hit,true);assert.equal(result.results[1].targetId,'host');assert.equal(result.results[1].roll,null);assert.equal(result.results[1].automaticHit,true);assert.throws(()=>validateFireDeclaration({playerId:'a',ships:units,turn:1,fire:{shots:[{...shot,collateralFor:'host'}]}}));});
test('guided independent host damage has no extra attack die, replays the same damage and retains pod on miss',()=>{const {s,p,units}=make();const shot={shipId:'escort',targetId:p.id,mountId:'twin_nose_port',gun:1,role:'offensive',order:1,mode:'Standard'};const fire=validateFireDeclaration({playerId:'a',ships:units,turn:1,fire:{shots:[shot]}});s.declarations=[{playerId:'a',fire}];s.phase='fire_resolution';beginGuidedCombat(s,units);let marked=0;for(let i=0;s.resolution&&i<30;i++){const r=s.resolution,c={attackId:r.attack.id,stage:r.stage,type:r.stage.endsWith('_roll')?'combat-roll':r.stage.endsWith('_result')?'combat-ok':'combat-choice',value:r.candidates[0]};if(r.stage==='damage_result'&&r.attack.collateralFor){marked=r.states.host.tracks.aft_structure.marked;assert.ok(marked>0);assert.equal(r.states[p.id].shuttleDamage,0);}advanceGuidedCombat(s,r.actorId,c,()=>r.stage==='attack_roll'?20:r.stage==='location_roll'?15:8);}assert.equal(s.resolution,null);assert.ok(marked>0);assert.equal(s.dice.length,2);assert.equal(s.dice[1].roll,null);const result=resolveVorchanShipFire({turn:1,ships:units,declarations:s.declarations,defences:s.defences,rolls:s.dice,terrainVerified:true});const out=adjudicateVorchanShipTier({ships:units,attacks:result.results,rollJournal:s.dice,defenderChoices:s.choices});assert.equal(out.complete,true);assert.equal(out.states.host.tracks.aft_structure.marked,marked);assert.equal(out.states[p.id].shuttleDamage,0);});
test('ballistic collateral automatically hits host with each torpedo; abort prevents both hits',()=>{const {s,p,units,source,host}=make();const salvo={id:'salvo',sourceId:source.id,ownerId:'a',targetId:p.id,targetKind:'shuttle',mountId:'test_launcher',count:2,turn:1,mode:'normal',origin:{q:3,r:10}};const a=ballisticCollateralAttack({salvo,source,target:p},units,null);assert.equal(a.result.hits,2);assert.equal(a.salvo.targetId,'host');s.ballisticSalvos=[{...salvo,cancelled:true}];assert.equal(resolveBallisticShipTier(s,units,()=>{throw Error('Aborted salvo must not roll');}),true);assert.equal(host.private_state.trial.condition.damage.tracks.aft_structure.marked,0);});

import {prepareFighterPodCollateral} from '../shared/fighter-pod-collateral.mjs';
import {advanceFighterShipTier} from '../shared/fighter-ship-tier.mjs';
test('automatic fighter collateral hits use each firing fighter and normal ship damage groups',()=>{const {s,p,host}=make();const flight={id:'flight',owner_id:'a',q:3,r:10};const weapon={name:'Light Particle Gun',damage:'1d6+2',guns:1,linked:false};const a=prepareFighterPodCollateral({attacker:flight,pod:p,ships:s.ships,weapon,attackId:'flight-shot',count:3,turn:1},sides=>sides===20?15:6);assert.equal(a.shots.length,3);assert.equal(a.result.roll,null);assert.equal(a.targetId,host.id);assert.equal(a.shots[0].volleys[0].damage,8);const r=advanceFighterShipTier({attacks:[a],attackIndex:0,groupIndex:0},{[host.id]:host.private_state.trial.condition.damage});assert.equal(r.pending,null);assert.ok(r.states.host.tracks.aft_structure.marked>0);assert.equal(prepareFighterPodCollateral({attacker:{...flight,owner_id:'b'},pod:p,ships:s.ships,weapon,attackId:'x',count:1,turn:1},()=>{throw Error('no collateral');}),null);});

import {collateralShots} from '../shared/pod-collateral.mjs';
import {buildPulseDamage} from '../shared/advanced-fire-resolution.mjs';
import {weaponRecord} from '../shared/weapon-catalog.mjs';
test('mixed pulse stack produces one automatic ship attack per friendly host, not per pod',()=>{const {p,units,host,source}=make(),q={...p,id:'second-pod'},r={...p,id:'third-pod',podAttachment:{...p.podAttachment,targetId:'host2'}},h={...host,id:'host2'},flight={id:'flight',kind:'fighter-flight',owner_id:'b'};const shot={shipId:source.id,targetId:flight.id,targetIds:[flight.id,p.id,q.id,r.id],mountId:'test',gun:1,role:'offensive',mode:'Pulse'};const out=collateralShots(shot,[...units,q,r,h,flight]);assert.deepEqual(out.map(x=>x.targetId),['host','host2']);assert.equal(out[0].targetIds,undefined);assert.notEqual(attackId(out[0]),attackId(out[1]));});

import {prepareCSSStandardTier,replayCSSStandardTier} from '../shared/chameleon-standard-tier.mjs';
import {initialiseChameleon} from '../shared/chameleon-sensors.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
test('shared standard pod collateral works in a fleet containing an unrelated distant disguised CSS ship',()=>{
 const {s,p,units}=make(),h=hullProfile(PRIMUS.id),fake=hullProfile(LIB.id);
 const distant=row('remote','b',PRIMUS,22,20,0);
 distant.private_state.trial.condition=newCondition(h.id);
 distant.private_state.trial.ewAllocation={turn:1,offensive:{},defensive:0,elint:{}};
 distant.private_state.trial.powerAllocation={turn:1,deactivated:[],reactorShutdown:false};
 distant.private_state.trial.chameleon=initialiseChameleon({...h,elint:true,chameleonSensors:{sensorSystemId:h.scs.systems.find(x=>x.kind==='sensor').id}},fake,newCondition(fake.id).damage);
 distant.public_state={libraryId:h.id};units.push(distant);
 const shot={shipId:'escort',targetId:p.id,mountId:'twin_nose_port',gun:1,role:'offensive',order:1,mode:'Standard'};
 const fire=validateFireDeclaration({playerId:'a',ships:units,turn:1,fire:{shots:[shot]}});s.declarations=[{playerId:'a',fire}];
 let first=true;const tier=prepareCSSStandardTier(s,units,sides=>first?(first=false,20):sides===20?15:8);
 assert.equal(tier.attacks.length,2);const host=tier.attacks.find(x=>x.collateralFor===p.id);assert.ok(host?.automaticHit);
 assert.equal(tier.publicJournal.find(x=>x.attackId===host.id).roll,null);
 assert.equal(tier.publicTape.filter(x=>x.sides===20).length,3);
 const out=replayCSSStandardTier(tier);assert.equal(out.complete,true);
 assert.ok(out.states.host.tracks.aft_structure.marked>0);assert.equal(out.states[p.id].shuttleDamage,0);
 assert.deepEqual(out.states.remote,distant.private_state.trial.condition.damage);
});

import {prepareCSSGroupedTier,replayCSSGroupedTier} from '../shared/chameleon-grouped-tier.mjs';
import {cssBallisticTargetSupported} from '../shared/chameleon-ballistics.mjs';
test('CSS ballistic pod collateral reuses automatic host attack without an extra to-hit roll',()=>{
 const {p,units,host,source}=make();
 assert.equal(cssBallisticTargetSupported(source,units.find(u=>u.id===p.id)),true);
 assert.equal(cssBallisticTargetSupported(host,units.find(u=>u.id===p.id)),false);
 assert.equal(cssBallisticTargetSupported(source,units.find(u=>u.id===p.id),{missileType:'F'}),false);
 const target=units.find(u=>u.id===p.id),salvo={id:'salvo',publicCSSId:'salvo-1-1',sourceId:source.id,ownerId:'a',targetId:p.id,targetKind:'shuttle',mountId:'test_launcher',weaponId:'ballistic-torpedo',count:1,turn:1,mode:'normal',origin:{q:3,r:10}};
 const a=ballisticCollateralAttack({salvo,source,target},units,null);a.salvo.publicCSSId='salvo-1-1-collateral';
 const args={salvo,source,target,units,turn:1,initial:units,disruptions:[],aspect:{direction:'forward'}};
 let first=true;const die=sides=>first?(first=false,20):sides===20?15:sides;
 const tier=prepareCSSGroupedTier({kind:'ballistic',entries:[{target,args},{target:host,args:{...args,salvo:a.salvo,target:host},preparedAttack:a}],targets:[target,host],turn:1},die);
 const result=replayCSSGroupedTier(tier);
 assert.equal(result.publicResults[0].hits,0);assert.equal(result.publicResults[1].hits,1);
 assert.equal(result.publicResults[1].roll,null);assert.equal(result.publicResults[1].collateralFor,p.id);
 assert.equal(tier.publicTape.filter(d=>d.sides===20).length,3);
 assert.equal(result.states[p.id].real.shuttleDamage,0);
 assert.ok(Object.values(result.states.host.real.tracks).some(x=>x.marked>0));
});
