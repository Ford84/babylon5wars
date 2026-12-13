import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
import {newCondition,effectiveCondition} from '../shared/ship-condition.mjs';
import {interceptorWebForAttack,publicInactiveInterceptorWeb} from '../shared/advanced-defences.mjs';
import {isInterceptor} from '../shared/interceptor-rules.mjs';
import {physicalMountArc,vorchanTargetingPreview} from '../shared/weapon-targeting.mjs';
import {fighterShipPreview} from '../shared/fighter-ship-combat.mjs';
import {newSentriFlight} from '../shared/centauri-combat-data.mjs';
import {carrierFlyers} from '../shared/flyer-shuttle.mjs';
import {newShuttleMovement} from '../shared/vorchan-operations.mjs';
import {combatFlyerTargeting} from '../shared/flyer-fire.mjs';
import {ballisticShipPreview} from '../shared/ballistic-ship-impact.mjs';
import {WEAPON_CATALOG} from '../shared/weapon-catalog.mjs';
import {readFileSync} from 'node:fs';
const turn=2;
const ship=(id,owner,libraryId,q,facing)=>{const h=hullProfile(libraryId);return {id,owner_id:owner,kind:'ship',label:id,libraryId,hullClass:h.class,q,r:4,facing,speed:0,public_state:{libraryId},private_state:{trial:{libraryId,condition:newCondition(libraryId),powerAllocation:{turn,deactivated:[]},ewAllocation:{turn,offensive:{},defensive:0},guardianModes:{}}}};};
function fixture(){
 const source=ship('a','a','centauri-vorchan-v3-2e-sf',4,1),target=ship('b','b','earth-omega-v3-2e-sf',5,4),h=hullProfile(target.libraryId),mounts=h.weaponMounts.filter(m=>isInterceptor(h.weapons.find(w=>w.id===m.weaponId))),cover=mounts.filter(m=>physicalMountArc({shooter:target,target:source,arc:m.arc}).allowed);
 assert.ok(cover.length,'Omega has a covering printed interceptor arc');
 const mount=cover[0],rating=h.weapons.find(w=>w.id===mount.weaponId).intercept,t=target.private_state.trial;
 t.powerAllocation.deactivated=mounts.filter(m=>m.id!==mount.id).map(m=>m.id);
 return {source,target,h,mount,rating,t,mounts};
}
const web=(source,target,extra={})=>interceptorWebForAttack({attacker:source,target,turn,...extra});
test('registered EA passive field survives firing mode and spent reserve, but respects forced current shutdown and public parity',()=>{
 const {source,target,mount,rating,t,h}=fixture();
 const publicTarget=()=>({...target,private_state:undefined,public_state:{...target.public_state,condition:effectiveCondition(t,turn),deactivated:t.powerAllocation?.turn===turn?t.powerAllocation.deactivated:[],inactiveInterceptorWeb:publicInactiveInterceptorWeb(target,turn)}});
 assert.equal(web(source,target),rating);assert.equal(web(source,publicTarget()),rating);
 t.guardianModes[mount.id]={mode:'offensive'};t.weaponReadiness={[mount.id]:{1:{lastFiredTurn:turn,lastActivatedTurn:1}}};
 assert.equal(web(source,target),rating);assert.equal(web(source,publicTarget()),rating);
 t.guardianModes[mount.id]={mode:'switching',pendingMode:'defensive',readyTurn:turn+1};assert.equal(web(source,target),0);assert.equal(web(source,publicTarget()),0);
 t.guardianModes[mount.id]={mode:'switching',pendingMode:'defensive',readyTurn:turn};assert.equal(web(source,target),rating);
 t.shadowCloud={exposure:{turn,inside:true,consecutive:1},disabled:[mount.id],lostPower:0};
 assert.equal(web(source,target),0);assert.equal(web(source,publicTarget()),0);assert.ok(publicTarget().public_state.inactiveInterceptorWeb.includes(mount.id));
 delete t.shadowCloud;assert.equal(web(source,target),rating);
 const condition=effectiveCondition(t,turn);assert.equal(web(source,{...publicTarget(),public_state:{...publicTarget().public_state,condition:{...condition,burstPower:{forced:[mount.id]}}}}),0);
 t.condition.damage.tracks[mount.id].marked=h.scs.systems.find(s=>s.id===mount.id).boxes;assert.equal(web(source,target),0);assert.equal(web(source,publicTarget()),0);
});
test('ship, fighter, Combat Flyer and ballistic launch-origin previews use the same passive rating; shutdown removes it',()=>{
 const {source,target,mount,rating,t}=fixture();
 const f={...newSentriFlight(2),id:'f',owner_id:'a',kind:'fighter-flight',status:'deployed',q:source.q,r:source.r,facing:source.facing};
 const white=JSON.parse(readFileSync(new URL('../ship-imports/white-star/ship.json',import.meta.url)));
 const flyer=carrierFlyers({...source,id:'ws'},white,1)[0];flyer.status='deployed';newShuttleMovement(flyer,turn);
 const salvo={id:'salvo',sourceId:source.id,ownerId:source.owner_id,targetId:target.id,mountId:'torpedo',count:1,mode:'normal',origin:{q:source.q,r:source.r},targetAtLaunch:{q:target.q,r:target.r}};
 const moved={...source,q:target.q+3};
 const previews=()=>[
  vorchanTargetingPreview({shooter:source,target,mountId:'plasma_forward',attackerOffensiveEW:2,turn}),
  fighterShipPreview(f,target,{turn}),
  combatFlyerTargeting(flyer,target,{gun:1,turn}),
  ballisticShipPreview({salvo,source:moved,target,units:[moved,target],turn})
 ];
 const before=previews();assert.equal(before[0].breakdown.interceptorWeb,rating);assert.equal(before[1].interceptorWeb,rating);assert.equal(before[2].interceptorWeb,rating);assert.equal(before[3].breakdown.interceptorWeb,rating);
 t.powerAllocation.deactivated.push(mount.id);const after=previews();
 const numbers=p=>[p[0].hitOnD20AtOrBelow,p[1].chanceToHit,p[2].threshold,p[3].targetNumber];
 assert.ok(numbers(before).every(Number.isFinite));assert.deepEqual(numbers(after).map((n,i)=>n-numbers(before)[i]),Array(4).fill(-rating));
});
test('advanced sensors and phasing bypass EA fields; laser is affected despite not being actively interceptable',()=>{
 const {source,target,rating}=fixture();
 assert.equal(web(source,target,{weapon:WEAPON_CATALOG['heavy-laser-cannon']}),rating);
 assert.equal(web(source,target,{weapon:WEAPON_CATALOG['medium-phasing-pulse-cannon']}),0);
 const ancient=ship('v','a','vorlon-light-cruiser-v2-2e-sf',source.q,source.facing);
 assert.equal(web(ancient,target),0);
});
