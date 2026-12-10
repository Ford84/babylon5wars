import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile,setClientBattleHulls} from '../shared/hull-registry.mjs';
import {VORCHAN_LIBRARY_RECORD as LIB} from '../shared/vorchan-trial-library.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {resolveGravityAtTurnEnd,resolveElectromagneticStorms} from '../shared/terrain-hazard-events.mjs';
import {resolveAtmospherePass,resolveGravityPull,resolveAsteroidImpact,resolveDustPass,resolveMeteorSwarm,resolveNebulaEffects,environmentalResistance} from '../shared/terrain-hazards.mjs';
import {terrainUnitProfile} from '../shared/terrain-unit-profile.mjs';
import {resolveDarkMatterPings,darkMatterContact,darkMatterViewUnit,darkMatterLockMultiplier,darkMatterEventForViewer,noteDarkMatterMovement,darkMatterSnapshotView} from '../shared/dark-matter-battle.mjs';
import {shieldProjectionSnapshot} from '../shared/advanced-defences.mjs';
import {newFighterFlight} from '../shared/centauri-combat-data.mjs';
import {fighterFlightData} from '../shared/fighter-catalog.mjs';
const ordinary=hullProfile(LIB.id),ancient={...ordinary,id:'custom-test:fo5-resistant',firstOne:{technology:true,capabilities:{environmentalResistance:true}}},hybrid={...ordinary,id:'custom-test:fo5-hybrid',firstOne:{technology:false,capabilities:{environmentalResistance:true}},hybridTechnology:true},disabled={...ordinary,id:'custom-test:fo5-disabled',firstOne:{technology:true,capabilities:{environmentalResistance:false}}};
function withProfiles(fn){setClientBattleHulls([ancient,hybrid,disabled]);try{return fn()}finally{setClientBattleHulls([])}}
function ship(id,owner,q,h=ordinary,pingEW=0){return {id,owner_id:owner,label:id,q,r:0,facing:0,speed:0,public_state:{libraryId:h.id},private_state:{trial:{libraryId:h.id,condition:newCondition(h.id),ewAllocation:{turn:1,pingEW,defensive:0,offensive:{}}}}};}
const cells=Array.from({length:20},(_,q)=>({q,r:0}));
function battle(ships,terrainHazards,fighterFlights=[]){return {turn:1,phase:'ew_commit',status:'active',mapPreset:'standard',ships,fighterFlights,shuttles:[],scenario:{terrainHazards},journal:[]};}
test('source numerical boundaries: atmosphere, gravity, asteroid, dust fractions and Table 13',()=>{
 for(const h of [ancient,hybrid]){
  assert.equal(resolveAtmospherePass({thickness:1,speed:8,profile:h,atmosphericCapable:false}).damage,0);
  assert.equal(resolveGravityPull({strength:1,profile:h}).strength,0);
  assert.equal(resolveAsteroidImpact({speed:1,roll:10,profile:h}).damage,0);
  assert.equal(resolveDustPass({speed:11,profile:h}).damage,4);
  assert.equal(resolveDustPass({speed:15,profile:h,smallCraft:true}).damage,1);
  assert.equal(resolveMeteorSwarm({roll:16,size:'capital',speed:6,profile:h}).hits,0);
  assert.equal(resolveMeteorSwarm({roll:17,size:'capital',speed:6,profile:h}).hits,1);
 }
 assert.equal(resolveDustPass({speed:11,profile:disabled}).damage,5);
 for(const [roll,hits] of [[14,0],[15,1],[17,1],[18,2],[20,2]])assert.equal(resolveMeteorSwarm({roll,size:'capital',speed:6,profile:ordinary}).hits,hits);
});
test('reviewed fighter profiles, not mutable flight fields, grant environmental resistance',()=>{
 for(const id of ['vorlon-heavy-fighter-v2-2e-sf','vorlon-assault-fighter-v2-2e-sf2']){
  const f={kind:'fighter-flight',flightType:id,environmentalResistance:false};
  assert.equal(environmentalResistance(terrainUnitProfile(f)),true);
 }
 assert.equal(environmentalResistance(terrainUnitProfile({kind:'fighter-flight',flightType:'sentri',environmentalResistance:true})),false);
});
test('live storm subtracts one per effect roll and skips power/system attack rolls; fighter uses actual profile',()=>withProfiles(()=>{
 const a=ship('a','p1',0,ancient),f={...newFighterFlight(1,fighterFlightData('vorlon-heavy-fighter-v2-2e-sf')),id:'f',kind:'fighter-flight',flightType:'vorlon-heavy-fighter-v2-2e-sf',status:'deployed',owner_id:'p1',q:1,r:0,facing:0};
 const s=battle([a],[{type:'electromagnetic-storm',id:'storm',hexes:cells}],[f]),dice=[1,4,3,3,4,3],calls=[];
 resolveElectromagneticStorms(s,sides=>{calls.push(sides);return dice.shift()});
 assert.deepEqual(calls,[6,6,6,3,6,6]);assert.equal(dice.length,0);
 assert.deepEqual(a.private_state.trial.terrainHazardEffects,{turn:1,sensorLoss:0,initiativeLoss:6,powerLoss:0});
 assert.equal(f.terrainHazardEffects.offensiveLoss,2);assert.equal(f.terrainHazardEffects.initiativeLoss,6);
 assert.equal(s.journal.some(e=>e.type==='terrain_storm_system_attack'),false);
}));
test('gravity live movement uses resistant ship and fighter profiles while ordinary unit moves full distance',()=>withProfiles(()=>{
 const a=ship('a','p1',1,ancient),b=ship('b','p2',1),f={...newFighterFlight(1,fighterFlightData('vorlon-heavy-fighter-v2-2e-sf')),id:'f',kind:'fighter-flight',flightType:'vorlon-heavy-fighter-v2-2e-sf',status:'deployed',owner_id:'p1',q:1,r:0,facing:0};
 const s=battle([a,b],[{type:'gravity',id:'g',hexes:cells,strength:2,source:{q:9,r:0}}],[f]);resolveGravityAtTurnEnd(s);
 assert.equal(a.q,2);assert.equal(b.q,3);assert.equal(f.q,2);
}));
test('nebula only exempts thrust and jinking; actual shield terrain reaches resistant hull',()=>withProfiles(()=>{
 const ordinaryResult=resolveNebulaEffects(ordinary,{fireControlBonus:5,fireControlPenalty:2,weaponDamageDice:[4],pulseHits:2,missileRange:9,defensiveIntercept:3});
 const r=resolveNebulaEffects(ancient,{fireControlBonus:5,fireControlPenalty:2,weaponDamageDice:[4],pulseHits:2,missileRange:9,defensiveIntercept:3});
 assert.deepEqual(r,{...ordinaryResult,thrusterPenalty:0,jinkingPenalty:0});
 const units=[ship('a','p1',0,ancient),ship('b','p2',3)];assert.ok(shieldProjectionSnapshot(units,1,{terrain:'nebula'}).every(u=>u.shieldTerrain==='nebula'));
 assert.ok(shieldProjectionSnapshot(units,1).every(u=>!u.shieldTerrain));
}));
test('First One scan 10 and reveal 5: per-owner contact, target First One and prior contacts',()=>withProfiles(()=>{
 const a=ship('a','p1',0,ancient,1),b=ship('b','p2',5),c=ship('c','p3',8,ancient),d=ship('d','p4',10),e=ship('e','p5',11),s=battle([a,b,c,d,e],[{type:'dark-matter-cloud',id:'cloud',hexes:cells}]);
 const [ping]=resolveDarkMatterPings(s);
 assert.deepEqual(ping.visibleTo,['p1','p2']);assert.equal(ping.pingRange,10);assert.equal(ping.revealRange,5);
 assert.ok(darkMatterContact(s,'p1','c'));assert.ok(darkMatterContact(s,'p1','d'));assert.equal(darkMatterContact(s,'p1','e'),null);
 assert.ok(darkMatterContact(s,'p2','a'));assert.equal(darkMatterContact(s,'p3','a'),null);assert.equal(darkMatterContact(s,'p4','a'),null);
 assert.equal(darkMatterViewUnit(s,'p3',a),null);assert.equal(darkMatterLockMultiplier(s,'p3',a,1),null);
 assert.equal(darkMatterLockMultiplier(s,'p1',c,1),1);
 const contact=darkMatterViewUnit(s,'p1',{...c,secret:'test',fighters:[{damage:2}],stats:{damage:2}});
 assert.equal(contact.private_state,undefined);assert.equal(contact.fighters,undefined);assert.equal(contact.stats,undefined);assert.equal(contact.secret,undefined);
 assert.deepEqual(darkMatterSnapshotView(s,'p3',[{id:'a',q:0,r:0,owner_id:'p1'}]),[]);
 const event={...ping,type:'dark_matter_ping_resolved'};
 assert.equal(darkMatterEventForViewer(event,'p3'),null);assert.equal(darkMatterEventForViewer(event,'p2').shipId,'a');assert.equal(darkMatterEventForViewer(event,'p2').visibleTo,undefined);
 const ew={type:'ew_allocations_revealed',allocations:[{shipId:'a',visibleTo:['p1'],offensive:{c:1}},{shipId:'b',visibleTo:['p2']}]};assert.deepEqual(darkMatterEventForViewer(ew,'p3').allocations,[]);
 noteDarkMatterMovement(s,c,{q:8,r:0},{q:9,r:0});assert.equal(darkMatterContact(s,'p1','c').current,false);assert.equal(darkMatterContact(s,'p1','c').q,8);
 s.turn=2;assert.equal(darkMatterLockMultiplier(s,'p1',c,2),2);
}));
test('ordinary pings retain public counters; resistant detection not bestowed by name or fake runtime field',()=>withProfiles(()=>{
 const a=ship('a','p1',0,ordinary,1),b=ship('b','p2',5,ancient),c=ship('c','p3',8),s=battle([a,b,c],[{type:'dark-matter-cloud',id:'cloud',hexes:cells}]);
 a.environmentalResistance=true;const [ping]=resolveDarkMatterPings(s);assert.equal(ping.pingRange,5);assert.equal(ping.visibleTo,undefined);
 assert.ok(darkMatterContact(s,'p3','a'));assert.ok(darkMatterContact(s,'p3','b'));assert.equal(darkMatterContact(s,'p1','c'),null);
}));
