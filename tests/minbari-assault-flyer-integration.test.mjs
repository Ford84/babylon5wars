import test from 'node:test';
import assert from 'node:assert/strict';
import {initialiseBattle} from '../shared/battle-initialisation.mjs';
import {newVorchanTrialState,VORCHAN_LIBRARY_RECORD as LIB} from '../shared/vorchan-trial-library.mjs';
import {setClientBattleHulls,hullProfile} from '../shared/hull-registry.mjs';
import {hangarOptions,applyHangar} from '../shared/vorchan-operations.mjs';
import {crashOptions,commitCrash,marineOptions} from '../shared/boarding-battle.mjs';
import {ASSAULT_FLYER} from '../shared/combat-flyers.mjs';
import {tacticalShuttleModel,SMALL_CRAFT_ASSETS} from '../shared/ship-assets.mjs';
import {carrierSmallCraftMarkers} from '../shared/scs-markers.mjs';
// Test-only carrier fixture, not a substitute for the Torotha's future source import.
const fixtureId='custom-test:minbari-assault-flyer-integration';
const row=(id,owner,hull,extra={})=>({id,owner_id:owner,label:id,q:4,r:4,facing:0,speed:0,private_state:{trial:{...newVorchanTrialState(id,owner,4,4,0),libraryId:hull.id,shipDataRevision:hull.dataRevision,...extra}}});
test('actual battle initialisation, paid marine load, legal crash and surviving marine party',()=>{
 const h={...structuredClone(hullProfile(LIB.id)),id:fixtureId,name:'Assault complement test fixture',faction:'Minbari',combatPoints:550,assaultShip:true,shuttles:0,hangar:{fighters:0,shuttles:0,assaultShuttles:2},assaultShuttleComplement:{id:'minbari-assault-flyer',capacity:2,combatPointsEach:40,damageBoxesEach:16}};
 setClientBattleHulls([h]);
 try{
  const s=initialiseBattle([row('carrier','a',h,{combatFlyers:2,boarding:{extraMarines:2}}),row('target','b',LIB)],[{user_id:'a'},{user_id:'b'}],'standard',{operations:true});
  const a=s.ships[0],b=s.ships[1],craft=s.shuttles.filter(c=>c.carrierId===a.id);assert.equal(craft.length,2);assert.equal(a.public_state.combatPoints,650);
  const c=craft[0];assert.equal(c.craftType,ASSAULT_FLYER.id);assert.equal(tacticalShuttleModel(c),SMALL_CRAFT_ASSETS.minbariFlyer);
  assert.equal(hangarOptions(s,a).marineLoad.reserve,2);assert.throws(()=>applyHangar(s,a,{marineLoad:[c.id]}));
  applyHangar(s,a,{launch:[c.id],marineLoad:[c.id]});assert.equal(c.marineLoaded,true);assert.equal(a.private_state.trial.marineReserve,1);
  s.turn=2;s.phase='boarding_approach';Object.assign(c,{speed:1,movement:{turn:2,remaining:0}});assert.equal(crashOptions(s,'a').length,1);assert.equal(crashOptions(s,'b').length,0);
  assert.throws(()=>commitCrash(s,'b',{type:'boarding-crash',craftId:c.id,targetId:b.id},()=>20));
  commitCrash(s,'a',{type:'boarding-crash',craftId:c.id,targetId:b.id},()=>20);
  assert.equal(c.status,'destroyed');assert.equal(c.damage,16);assert.equal(c.marineLoaded,false);assert.equal(s.boardingParties.length,1);assert.equal(s.boardingParties[0].status,'aboard');
  const sys=hullProfile(LIB.id).scs.systems.find(x=>x.id==='hangar');assert.equal(b.private_state.trial.condition.damage.tracks.hangar.marked,Math.min(sys.boxes,17-sys.armour));
  assert.ok(marineOptions(s,'a').length);
  const h2={smallCraftDamageTracks:{assaultShuttles:[Array.from({length:16},(_,i)=>({id:'box'+i,rect:[i,0,i+1,1]}))]}};
  assert.equal(carrierSmallCraftMarkers(h2,a.id,[c]).filter(x=>x.marked).length,16);
 }finally{setClientBattleHulls([]);}
});
