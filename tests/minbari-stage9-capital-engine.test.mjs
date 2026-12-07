import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile,setClientBattleHulls} from '../shared/hull-registry.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {fleetInitiativeSupport} from '../shared/fleet-initiative.mjs';
import {initialiseAdvancedState,prepareShipPower} from '../shared/advanced-ship-state.mjs';
import {sustainedShot,sustainedConfig} from '../shared/sustained-fire.mjs';
import {shipWeapon} from '../shared/weapon-catalog.mjs';
import {initialVorchanDamage,vorchanHitToken,applyVorchanStandardVolley} from '../shared/vorchan-damage.mjs';
import {replayFlashAttack} from '../shared/flash-damage.mjs';
// Synthetic hull fixtures exercise the actual runtime, not source approval.
// Printed Drala Fi: +1 to all Minbari units in scenario.
// Printed Neshati: both improved neutron lasers initially sustained-charged.
const parent=hullProfile('minbari-neshatan-v2-2e-sf');
const drala={...parent,id:'custom-test:stage9-command',fleetInitiativeBonus:1,fleetInitiativeScope:'scenario-faction-units'};
const missing={...parent,id:'custom-test:stage9-missing',hitCharts:{...parent.hitCharts,port:[[1,6,'stage9_absent_weapon'],[7,20,'port_structure']]},hitLocationOverrides:{...parent.hitLocationOverrides,port:{port_structure:['port_structure']}}};
const ids=['precharged_1','precharged_2'];
const laser=shipWeapon('improved-neutron-laser',2);
const neshati={...parent,id:'custom-test:stage9-charge',extraPower:14,weapons:[laser],weaponMounts:ids.map(id=>({id,weaponId:laser.id})),scs:{...parent.scs,systems:ids.map(id=>({id,kind:'weapon',weaponCardId:laser.id,powerRequired:7}))},initialSustainedMountIds:ids};
setClientBattleHulls([drala,missing,neshati]);
const ship=(id,owner,h)=>({id,owner_id:owner,private_state:{trial:{libraryId:h.id,condition:newCondition(h.id)}}});
test('scenario-wide command includes all Minbari ships and deployed small craft, not foreign craft',()=>{
 const a=ship('command','p1',drala),b=ship('ally','p1',parent),c=ship('enemy','p2',parent);
 const s={turn:1,ships:[a,b,c]};
 const flyer={id:'flyer',kind:'shuttle',owner_id:'p2',carrierId:c.id,status:'deployed'};
 const fighter={id:'nial',kind:'fighter-flight',owner_id:'p1',carrierId:b.id,flightType:'minbari-nial-v3-2e-sf',status:'deployed'};
 for(const x of [a,b,c,flyer,fighter])assert.deepEqual(fleetInitiativeSupport(s,x),{bonus:1,sources:['command']});
 for(const x of [{...fighter,flightType:'centauri-sentri-v3-2e-sf'},{...flyer,status:'aboard'},{...flyer,carrierId:'missing'}])assert.equal(fleetInitiativeSupport(s,x).bonus,0);
 a.withdrawn=true;assert.equal(fleetInitiativeSupport(s,c).bonus,0);
});
test('starting sustained charge uses existing turn-one double power and is not a free hit',()=>{
 const initial=initialiseAdvancedState(neshati);
 for(const id of ids){assert.equal(initial.sustained[id].armed,3);assert.equal(initial.sustained[id].active,null);}
 const trial={libraryId:neshati.id,advancedSystems:initial};
 const r=prepareShipPower({hull:neshati,trial,turn:1,doubleArm:ids});
 assert.equal(r.budget.sustainedPower,14);assert.equal(r.budget.unusedPower,0);
 for(const id of ids){const shot=sustainedShot(sustainedConfig({power:7,armingTurns:3,maxTurns:3}),r.advancedSystems.sustained[id],{targetId:'target',inArc:true,lineOfSight:true,movementQualified:true});assert.equal(shot.allowed,true);assert.equal(shot.automaticHit,false);}
 const normal=prepareShipPower({hull:neshati,trial,turn:1});for(const id of ids)assert.equal(normal.advancedSystems.sustained[id].armed,0);
 assert.equal(initialiseAdvancedState({...neshati,initialSustainedMountIds:undefined}).sustained[ids[0]].armed,0);
 assert.throws(()=>initialiseAdvancedState({...neshati,initialSustainedMountIds:['unknown']}));
 assert.throws(()=>initialiseAdvancedState({...neshati,initialSustainedMountIds:[ids[0],ids[0]]}));
});
test('ordinary unavailable hit routes to facing structure, without invented weapon',()=>{
 const state=initialVorchanDamage(missing.id),sys=missing.scs.systems.find(s=>s.id==='port_structure');
 const hit=vorchanHitToken({incoming:'port',locationRoll:4,libraryId:missing.id});assert.deepEqual(hit.candidates,[]);
 const result=applyVorchanStandardVolley({state,damage:sys.armour+5,incoming:'port',locationRoll:4});assert.equal(result.state.tracks.port_structure.marked,5);
});
test('Flash unavailable system rerolls rather than automatically hitting structure',()=>{
 const target={...ship('target','p2',missing),q:10,r:10,facing:0},source={...ship('attacker','p1',drala),q:5,r:5,facing:0};
 const states={target:initialVorchanDamage(missing.id),attacker:initialVorchanDamage(drala.id)};
 const attack={id:'test',shipId:'attacker',targetId:'target',mountId:'test',targetNumber:12,roll:10,hit:true,collateralAspect:{requiresChoice:false,direction:'port'}};
 const weapon=shipWeapon('antimatter-converter',1);
 const a=replayFlashAttack({units:[source,target],states,attack,weapon,journal:[{type:'location',targetId:'target',value:4}]});
 assert.equal(a.complete,false);assert.equal(a.pending.type,'location');assert.ok(a.trace.some(x=>x.reroll===true&&x.token==='stage9_absent_weapon'));assert.equal(a.states.target.tracks.port_structure.marked,0);
});
