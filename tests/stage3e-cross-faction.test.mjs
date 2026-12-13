import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../shared/hull-registry.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';
import {newCondition,effectiveCondition} from '../shared/ship-condition.mjs';
import {interceptorWebForAttack,publicInactiveInterceptorWeb} from '../shared/advanced-defences.mjs';
import {physicalMountArc,baseCalledShotOptions} from '../shared/weapon-targeting.mjs';
import {isInterceptor} from '../shared/interceptor-rules.mjs';
import {laterTierDefenceInputs} from '../shared/later-tier-defence.mjs';
import {newFighterFlight} from '../shared/centauri-combat-data.mjs';
import {TARZA_FLIGHT_DATA} from '../shared/fighter-catalog.mjs';
import {lightTorpedoGuidance} from '../shared/fighter-ballistic.mjs';
import {weaponForMode} from '../shared/weapon-mode-profile.mjs';
import {shipMagazineRackIds} from '../shared/ship-missile-technology.mjs';
const ids={centauri:'centauri-vorchan-v3-2e-sf',earth:'earth-omega-v3-2e-sf',minbari:'minbari-sharlin-v3-2e-sf',narn:'narn-gquan-v3-2e-sf',vorlon:'vorlon-battle-destroyer-v2-2e-sf',shadow:'shadow-cruiser-v2-2e-sf'};
const turn=2;
const publicShip=(id,owner,libraryId,q=4,facing=1)=>({id,owner_id:owner,libraryId,q,r:4,facing,speed:0,public_state:{libraryId}});
const privateShip=(id,owner,libraryId,q=4,facing=1)=>({...publicShip(id,owner,libraryId,q,facing),private_state:{trial:{libraryId,condition:newCondition(libraryId),powerAllocation:{turn,deactivated:[]},ewAllocation:{turn,offensive:{},defensive:0},guardianModes:{}}}});
test('six-faction energy web matrix uses admitted hull identities, actual arcs and public parity',()=>{
 for(const libraryId of Object.values(ids))assert.ok(getBuiltinShip(libraryId)?.selectable,libraryId);
 const target=privateShip('omega','def',ids.earth,5,4),h=hullProfile(ids.earth),t=target.private_state.trial;
 const mounts=h.weaponMounts.filter(m=>isInterceptor(h.weapons.find(w=>w.id===m.weaponId)));
 const attack=publicShip('enemy','atk',ids.centauri);
 const m=mounts.find(m=>physicalMountArc({shooter:target,target:attack,arc:m.arc}).allowed);
 assert.ok(m);const rating=h.weapons.find(w=>w.id===m.weaponId).intercept;
 t.powerAllocation.deactivated=mounts.filter(x=>x.id!==m.id).map(x=>x.id);
 const projection=()=>({...target,private_state:undefined,public_state:{...target.public_state,condition:effectiveCondition(t,turn),deactivated:t.powerAllocation.deactivated,inactiveInterceptorWeb:publicInactiveInterceptorWeb(target,turn)}});
 for(const [f,libraryId] of Object.entries(ids)){
  const a=publicShip('enemy','atk',libraryId),expected=['vorlon','shadow'].includes(f)?0:rating;
  assert.equal(interceptorWebForAttack({attacker:a,target,turn}),expected,f);
  assert.equal(interceptorWebForAttack({attacker:a,target:projection(),turn}),expected,f+' public');
 }
 const flight={...newFighterFlight(TARZA_FLIGHT_DATA.id,2),id:'tarza',owner_id:'atk',kind:'fighter-flight',status:'deployed',q:4,r:4,facing:1};
 const reserve={shipId:target.id,mountId:m.id,gun:1,role:'defensive'};
 const declarations=[{playerId:'def',fire:{shots:[reserve]}}],defences=[{playerId:'def',defence:{assignments:[{...reserve,attackId:'tarza-shot'}]},fighterAttacks:[{id:'tarza-shot',source:flight,target,flightSize:2}]}];
 const check=()=>laterTierDefenceInputs({turn,units:[target,flight],declarations,defences,shipTargets:true});
 assert.equal(check().defences[0].defence.assignments.length,1);
 t.condition.damage.tracks[m.id].marked=h.scs.systems.find(s=>s.id===m.id).boxes;
 flight.fighters[0].destroyed=true;
 assert.equal(check().defences[0].defence.assignments.length,0);assert.equal(check().fighterAttacks[0].flightSize,1);
 assert.equal(interceptorWebForAttack({attacker:attack,target,turn}),0);assert.equal(interceptorWebForAttack({attacker:attack,target:projection(),turn}),0);
 assert.equal(declarations[0].fire.shots.length,1);assert.equal(defences[0].defence.assignments.length,1);
});
test('Narn Tarza guidance disappears against Minbari jamming or after complete casualties',()=>{
 const f={...newFighterFlight(TARZA_FLIGHT_DATA.id,2),id:'tarza',owner_id:'atk',kind:'fighter-flight',status:'deployed',q:4,r:4,facing:1};
 const target=publicShip('sharlin','def',ids.minbari,5,4);
 assert.equal(lightTorpedoGuidance(f,target,turn),TARZA_FLIGHT_DATA.offensiveBonus);
 target.public_state.advancedDefence={jammers:{jammer:{installed:true,powered:true,critical:'none'}}};
 assert.equal(lightTorpedoGuidance(f,target,turn),0);
 delete target.public_state.advancedDefence;
 f.fighters[0].destroyed=true;assert.equal(lightTorpedoGuidance(f,target,turn),TARZA_FLIGHT_DATA.offensiveBonus);
 f.fighters[1].destroyed=true;assert.equal(lightTorpedoGuidance(f,target,turn),0);
});
test('real Warlock arrays retain one physical mount when switching modes and separate missile racks',()=>{
 const h=hullProfile('earth-warlock-v1-2e-s3'),m=h.weaponMounts.find(x=>x.weaponId==='laser-pulse-array'),w=h.weapons.find(x=>x.id===m.weaponId),before=structuredClone(w);
 const laser=weaponForMode(w,'Raking'),pulse=weaponForMode(w,'Pulse');
 assert.equal(laser.id,pulse.id);assert.equal(laser.intercept,null);assert.ok(pulse.intercept<0);assert.notEqual(laser.armingTurns,pulse.armingTurns);
 assert.deepEqual(w,before);
 const racks=shipMagazineRackIds(h);assert.equal(Object.keys(racks).length,4);assert.equal(Object.values(racks).filter(v=>v==='class-lh-missile-rack').length,2);
});
test('Centauri attack can call an exposed Vorlon Cannon but never a Shadow system',()=>{
 const a=publicShip('a','atk',ids.centauri,5,4),h=hullProfile(ids.centauri),w=h.weapons.find(x=>x.id==='twin-array');
 const options=libraryId=>baseCalledShotOptions({shooter:a,target:publicShip('b','def',libraryId,4,1),weapon:w,mode:'Standard'});
 assert.equal(options(ids.vorlon).length,2);assert.ok(options(ids.vorlon).every(x=>x.hitModifier===-8));
 assert.deepEqual(options(ids.shadow),[]);
});
