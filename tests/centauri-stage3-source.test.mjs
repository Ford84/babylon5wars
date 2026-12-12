import test from 'node:test';
import assert from 'node:assert/strict';
import {CENTAURI_STAGE3_CANDIDATES as candidates,STRELA_ID as S,EQUATA_ID as E,stage3Candidate} from '../shared/centauri-stage3-source.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {weaponRecord} from '../shared/weapon-catalog.mjs';
import {fleetDeploymentLimits} from '../shared/fleet-setup.mjs';
import {validateVariantCounts} from '../shared/variant-deployment.mjs';
import {jumpDeactivationStatus,jumpRechargeAfterShutdown} from '../shared/jump-power.mjs';
import {crewJumpDelay} from '../shared/crew-rules.mjs';
test('five original source records retain exact refits, dates, ratings and all-or-none canonical registration',()=>{
 assert.deepEqual(candidates.map(h=>[h.servicePeriod.start,h.combatPoints,h.sensorStrength,h.shipBoxes,h.weaponMounts.length]),[[1970,425,6,329,7],[2003,440,6,325,9],[2008,470,7,320,9],[2003,430,7,311,7],[2008,445,7,312,7]]);
 assert.equal(candidates.reduce((n,h)=>n+h.weaponMounts.length,0),39);
 const registered=candidates.filter(h=>getBuiltinShip(h.id));assert.ok(registered.length===0||registered.length===5);
 if(process.env.PHASE9D_REQUIRE_REGISTERED==='1')assert.equal(registered.length,5,'Registration workflow must exercise all five actual hulls');
 assert.deepEqual(candidates[2].weaponMounts.slice(5),candidates[1].weaponMounts.slice(5));
 assert.deepEqual(candidates[4].weaponMounts.slice(1),candidates[3].weaponMounts.slice(1));
 assert.deepEqual(candidates.map(h=>h.elint),[false,false,false,true,true]);
 for(const h of candidates){
  assert.equal(h.source.sha256.length,64);assert.equal(h.selectable,false);assert.equal(h.automaticCombatReady,false);assert.equal(h.registrationAllowed,false);
  const live=getBuiltinShip(h.id);if(live){
   assert.equal(live.selectable,true);assert.equal(live.automaticCombatReady,true);assert.equal(live.source.sha256,h.source.sha256);
   for(const k of ['combatPoints','sensorStrength','jumpDelay','limitedDeploymentFamily','limitedDeploymentPercent','elint'])assert.equal(live[k],h[k],h.id+' '+k);
   assert.deepEqual(live.servicePeriod,h.servicePeriod);assert.equal(live.scs.systems.reduce((n,s)=>n+s.boxes,0),h.shipBoxes);
   assert.deepEqual(live.weaponMounts.map(m=>[m.mountNumber,m.weaponId,m.armour,m.damageBoxes,m.arc.start,m.arc.end]),h.weaponMounts.map(m=>[m.mountNumber,m.weaponId,m.armour,m.damageBoxes,m.arc.start,m.arc.end]));
   assert.equal(live.scs.systems.find(s=>s.kind==='jump-engine').powerRequired,3);
   assert.equal(live.scs.systems.find(s=>s.kind==='sensor').powerRequired,h.elint?5:3);
   assert.equal(live.scs.systems.find(s=>s.kind==='sensor').boxes,h.elint?20:16);
   assert.equal(live.scs.systems.find(s=>s.kind==='hangar').boxes,7);
   assert.equal(live.smallCraftDamageTracks.ordinaryShuttles[0].length,9);
  }else assert.equal(registered.length,0);
  assert.equal(h.jumpDelay,25);assert.equal(h.hangar.fighters,6);assert.equal(h.hangar.shuttles,1);
  for(const m of h.weaponMounts){assert.ok(m.arc.coverageDegrees>0);assert.equal(m.arc.verified,false);assert.ok(weaponRecord(m.weaponId));}
 }
});
test('all printed weapon cards match existing executable weapon definitions',()=>{
 for(const [id,damage,power,range,step,fc,arming,intercept] of [
  ['tactical-laser','2d10+8',4,-1,2,[2,1,-5],2,null],
  ['assault-laser','3d10+4',4,-1,3,[3,3,-4],2,null],
  ['particle-projector','1d10+4',1,-1,1,[2,2,1],2,-2],
  ['light-particle-beam','1d10+4',1,-2,1,[3,3,3],1,-2]
 ]){const w=weaponRecord(id);assert.deepEqual([w.damage,w.powerRequired,w.rangePenaltyPerHex,w.rangeHexesPerStep,w.fireControl,w.armingTurns,w.intercept],[damage,power,range,step,fc,arming,intercept]);}
});
test('shared deployment cap counts Strela refits together, Equata stricter subset and rare class',()=>{
 const members=[{user_id:'p1'}],other='centauri-vorchan-v3-2e-sf';
 const lookup=id=>getBuiltinShip(id)??stage3Candidate(id);
 const check=ids=>fleetDeploymentLimits(ids.map(catalogId=>({ownerId:'p1',catalogId})),members,lookup);
 assert.equal(check([S,other,other]),true);
 assert.throws(()=>check([S,S+'-2003',other]),/Limited Deployment/);
 assert.equal(check([S,S+'-2003',other,other]),true);
 assert.equal(check([E,other,other]),true);
 assert.throws(()=>check([E,S+'-2008',other]),/Limited Deployment/);
 assert.equal(check([E,S+'-2008',other,other]),true);
 const pair=[{record:stage3Candidate(E),count:1},{record:stage3Candidate(E+'-2008'),count:1}];
 assert.throws(()=>validateVariantCounts([...pair,{record:stage3Candidate(S),count:7}]),/Rare variant/);
 assert.equal(validateVariantCounts([...pair,{record:stage3Candidate(S+'-2008'),count:8}]),true);
 // Both nested restrictions are additional to the family rarity. Within the
 // current 17-ship fleet limit the Rare restriction precludes two Equatas.
 assert.throws(()=>check([E,E+'-2008',...Array(15).fill(other)]),/Rare variant/);
});
test('existing jump power rules handle the printed fifteen-box engine and twenty-five-turn delay',()=>{
 for(const h of candidates){
  const fixture={...h,scs:{systems:[{id:'jump_aft_centre',kind:'jump-engine',boxes:15}]}};
  const trial=marked=>({condition:{damage:{tracks:{jump_aft_centre:{marked}}}}});
  assert.equal(jumpDeactivationStatus(fixture,trial(7)).allowed,false);
  assert.equal(jumpDeactivationStatus(fixture,trial(8)).allowed,true);
  assert.equal(jumpDeactivationStatus(fixture,trial(15)).allowed,false);
  assert.equal(crewJumpDelay(h.jumpDelay,'standard'),25);
  assert.equal(jumpRechargeAfterShutdown(fixture,1),251);
 }
});

import {registerHooks} from 'node:module';
// Isolated test-module imports resolve only the source-specific hull lookup
// through the exact disabled candidates. No production catalogue mutation,
// public option, mocked combat result or new runtime rule is introduced.
async function candidateCombatModules(){
 if(candidates.every(h=>getBuiltinShip(h.id)?.selectable))return Promise.all([import('../shared/elint.mjs'),import('../shared/jump-operations.mjs')]);
 const real=new URL('../shared/vorchar.mjs',import.meta.url).href;
 const source=new URL('../shared/centauri-stage3-source.mjs',import.meta.url).href;
 const e=new URL('../shared/elint.mjs?stage3-source-test',import.meta.url).href;
 const j=new URL('../shared/jump-operations.mjs?stage3-source-test',import.meta.url).href;
 const shim='data:text/javascript,'+encodeURIComponent(
  'export * from '+JSON.stringify(real)+'; import {hullProfile as fallback,hullSystems as fallbackSystems} from '+JSON.stringify(real)+'; import {stage3Candidate} from '+JSON.stringify(source)+'; export const hullProfile=id=>stage3Candidate(id)??fallback(id); export const hullSystems=id=>stage3Candidate(id)?[{id:"jump_aft_centre",kind:"jump-engine",boxes:15}]:fallbackSystems(id);');
 const hook=registerHooks({resolve(specifier,context,next){
  if(specifier==='./vorchar.mjs'&&[e,j].includes(context.parentURL))return {url:shim,shortCircuit:true};
  return next(specifier,context);
 }});
 try{return await Promise.all([import(e),import(j)]);}finally{hook.deregister();}
}
test('Equata ELINT and Strela exclusion exercise actual allocation, loans and disruption before and after registration',async()=>{
 const [ew]=await candidateCombatModules(),other='centauri-vorchan-v3-2e-sf';
 const unit=(id,owner,q,libraryId,ewAllocation)=>({id,owner_id:owner,q,r:0,public_state:{libraryId},ewAllocation:{defensive:0,offensive:{},...ewAllocation}});
 for(const h of candidates){
  const scout=unit('scout','p1',1,h.id,{offensive:{ally:1,enemy:4}}),ally=unit('ally','p1',0,other,{offensive:{enemy:2}}),enemy=unit('enemy','p2',3,other,{offensive:{ally:2}});
  const units=[scout,ally,enemy],args={ship:scout,units,offensive:scout.ewAllocation.offensive,elint:{}};
  if(!h.elint){assert.throws(()=>ew.validateElint(args),/Only an ELINT/);assert.equal(ew.elintAttackEffects({shooter:ally,target:enemy,units,baseDefence:12}).offensive,0);continue;}
  assert.deepEqual(ew.validateElint(args),{defensive:{},disruption:{},blanket:0});
  assert.equal(ew.elintAttackEffects({shooter:ally,target:enemy,units,baseDefence:12}).offensive,2);
  const initial=ew.ewPositionSnapshot(units);scout.q=40;
  assert.equal(ew.elintAttackEffects({shooter:ally,target:enemy,units,initial,baseDefence:12}).offensive,0);scout.q=1;
  scout.ewAllocation={defensive:0,offensive:{},elint:{defensive:{ally:2},disruption:{enemy:3}}};
  assert.deepEqual(ew.validateElint({ship:scout,units,offensive:{},elint:scout.ewAllocation.elint}),{defensive:{ally:2},disruption:{enemy:3},blanket:0});
  assert.equal(ew.elintAttackEffects({shooter:enemy,target:ally,units,baseDefence:12}).defensive,1);
  const q=ew.disruptionQueue(units,()=>1).queue;assert.equal(q.length,1);assert.equal(q[0].capacity,1);
  const disruptions=[{...q[0],removed:ew.selectDisruption(q[0],{ally:1})}];
  assert.equal(ew.effectiveOwnOEW(enemy,'ally',units,initial,disruptions).value,1);
  scout.withdrawn=true;assert.equal(ew.effectiveOwnOEW(enemy,'ally',units,initial,disruptions).value,2);
 }
});
test('all five conventional jump drives use actual jump check and close-point recharge paths',async()=>{
 const [,jump]=await candidateCombatModules();
 for(const h of candidates){
  const make=(marked)=>{const trial={libraryId:h.id,condition:{damage:{tracks:{jump_aft_centre:{marked}}}},jump:{readyTurn:1,maintaining:true}};const ship={id:'a',owner_id:'p1',label:h.name,private_state:{trial}};const point={id:'point',shipId:'a',status:'open'};return {trial,ship,point,s:{turn:4,phase:'operations',ships:[ship],jumpPoints:[point],journal:[]}};};
  const good=make(3);assert.equal(jump.jumpCheck(good.s,good.ship,()=>21).risk,20);
  assert.equal(good.trial.condition.damage.shipDestroyed,undefined);
  jump.closePoint(good.s,good.point);assert.equal(good.point.status,'closed');assert.equal(good.trial.jump.readyTurn,29);assert.equal(good.trial.jump.maintaining,false);
  const bad=make(3);assert.equal(jump.jumpCheck(bad.s,bad.ship,()=>20).exploded,true);assert.equal(bad.trial.condition.damage.shipDestroyed,true);assert.equal(bad.point.forcedClose,true);
 }
});
