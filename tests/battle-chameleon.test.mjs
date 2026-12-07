import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareChameleonTrial,hasBattleChameleon,refreshBattleChameleons,revealForObservedManoeuvre,revealForObservedWeapon,projectedChameleonShip,resolveChameleonAttack} from '../shared/battle-chameleon.mjs';
import {newSentriFlight} from '../shared/centauri-combat-data.mjs';
const real={id:'real',name:'Actual cruiser',class:'capital',elint:true,chameleonSensors:{sensorSystemId:'array'},scs:{systems:[{id:'array',kind:'sensor',verified:true}]}};
const apparent={id:'fake',name:'Apparent vessel',class:'medium',pivotCost:null,rollCost:null,weaponMounts:[{id:'fakeGun',weaponId:'particle'}]};
const lookup=id=>[real,apparent].find(h=>h.id===id);
const damage=id=>({libraryId:id,tracks:{[id+'-structure']:{marked:0}}});
const condition=t=>({destroyedSystems:t.destroyedSystems??[],powerOff:t.powerOff===true,shipDestroyed:t.condition.damage.shipDestroyed===true});
const ship=(id,owner,q,r,h=apparent)=>({id,owner_id:owner,q,r,facing:0,speed:0,label:h.name,public_state:{libraryId:h.id,combatPoints:900},private_state:{trial:{libraryId:h.id,condition:{damage:damage(h.id)}}}});
const setup=()=>{const u=ship('opaque','p1',0,0,real);u.private_state.trial.chameleon=prepareChameleonTrial(real,'fake',lookup,damage);return {turn:1,phase:'movement',ships:[u,ship('enemy','p2',6,0)],journal:[],shuttles:[],fighterFlights:[]};};
const css=s=>s.ships[0].private_state.trial.chameleon;
test('registered disguise is initialised with independent damage, not client supplied state',()=>{
 const s=setup();assert.equal(hasBattleChameleon(s),true);assert.equal(css(s).apparentDamage.libraryId,'fake');assert.equal(s.ships[0].private_state.trial.condition.damage.libraryId,'real');
 assert.throws(()=>prepareChameleonTrial(apparent,'real',lookup,damage));
 assert.throws(()=>prepareChameleonTrial(real,'missing',lookup,damage));
 assert.throws(()=>prepareChameleonTrial(real,'custom-test:fake',lookup,damage));
 assert.equal(prepareChameleonTrial(apparent,undefined,lookup,damage),undefined);
 assert.equal(prepareChameleonTrial(real,null,lookup,damage).revealed,true);
});
test('crossing within detection range reveals even if the endpoint is outside',()=>{
 const s=setup();refreshBattleChameleons(s,condition);assert.equal(css(s).revealed,false);
 refreshBattleChameleons(s,condition,{id:'enemy',q:5,r:0});assert.equal(css(s).revealed,true);
 refreshBattleChameleons(s,condition);assert.equal(s.journal.length,1);assert.deepEqual(s.journal[0],{turn:1,phase:'movement',type:'chameleon_revealed',shipId:'opaque'});
 assert.equal(s.ships[1].q,6);
});
test('only active enemy fighters and shuttles detect within two hexes',()=>{
 const s=setup();s.shuttles=[{id:'aboard',owner_id:'p2',q:0,r:0,status:'aboard',kind:'shuttle'},{id:'friendly',owner_id:'p1',q:0,r:0,status:'deployed',kind:'shuttle'}];
 s.fighterFlights=[{id:'flight',owner_id:'p2',q:3,r:0,kind:'fighter-flight',status:'deployed',...newSentriFlight()}];
 refreshBattleChameleons(s,condition);assert.equal(css(s).revealed,false);
 refreshBattleChameleons(s,condition,{id:'flight',q:2,r:0});assert.equal(css(s).reveal.reason,'proximity');
 const t=setup();t.fighterFlights=[{id:'empty',owner_id:'p2',q:1,r:0,kind:'fighter-flight',status:'deployed',...newSentriFlight(),fighters:newSentriFlight().fighters.map(f=>({...f,destroyed:true}))}];refreshBattleChameleons(t,condition);assert.equal(css(t).revealed,false);
 t.shuttles=[{id:'scout',owner_id:'p2',q:2,r:0,status:'deployed',kind:'shuttle'}];refreshBattleChameleons(t,condition);assert.equal(css(t).revealed,true);
});
test('sensor power and damage reconcile immediately; critical reduction alone does not',()=>{
 for(const change of [{powerAllocation:{turn:1,deactivated:['array']}},{destroyedSystems:['array']},{powerOff:true}]){
  const s=setup();Object.assign(s.ships[0].private_state.trial,change);refreshBattleChameleons(s,condition);assert.equal(css(s).revealed,true);
 }
 const s=setup();s.ships[0].private_state.trial.sensorStrength=0;refreshBattleChameleons(s,condition);assert.equal(css(s).revealed,false);
});
test('observable incompatible manoeuvre or weapon reveals; ordinary moves and matching weapons do not',()=>{
 const s=setup(),u=s.ships[0];revealForObservedManoeuvre(s,u,{type:'advance'},lookup);revealForObservedWeapon(s,u,'particle',lookup);assert.equal(css(s).revealed,false);revealForObservedManoeuvre(s,u,{type:'pivot-start'},lookup);assert.equal(css(s).reveal.reason,'incompatible-action');
 const t=setup();revealForObservedWeapon(t,t.ships[0],'laser',lookup);assert.equal(css(t).revealed,true);
});
test('opponent ship projection contains no real hull, real points or private state',()=>{
 const s=setup(),u=s.ships[0],view=projectedChameleonShip(s,u,'p2',lookup,condition);assert.equal(view.id,u.id);assert.equal(view.public_state.libraryId,'fake');assert.equal(view.public_state.damage.libraryId,'fake');assert.equal(view.private_state,undefined);assert.equal(view.public_state.combatPoints,undefined);assert.equal(JSON.stringify(view).includes('Actual cruiser'),false);assert.equal(projectedChameleonShip(s,u,'p1',lookup,condition),null);
});
test('dual damage adapter dispatches each hit to the correct independent record',()=>{
 for(const [a,b,expected] of [[9,9,[true,false,1,1]],[9,6,[true,false,1,0]],[6,9,[false,true,0,0]],[6,6,[false,false,0,0]]]){
  const s=setup(),u=s.ships[0],realDamage=u.private_state.trial.condition.damage;
  const out=resolveChameleonAttack(css(s),{roll:7,apparentThreshold:a,actualThreshold:b,realDamage,applyApparent:d=>{d.tracks['fake-structure'].marked++;return d;},applyActual:d=>{d.tracks['real-structure'].marked++;return d;}});
  assert.deepEqual([out.publicHit,out.hiddenDamageRequired,out.css.apparentDamage.tracks['fake-structure'].marked,out.realDamage.tracks['real-structure'].marked],expected);
  assert.equal(realDamage.tracks['real-structure'].marked,0);
  assert.equal(css(s).apparentDamage.tracks['fake-structure'].marked,0);
 }
});
