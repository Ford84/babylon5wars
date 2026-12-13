import test from 'node:test';
import assert from 'node:assert/strict';
import {initialiseBattle} from '../shared/battle-initialisation.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {SECUNDUS} from '../shared/secundus.mjs';
import {VARLA_PRIDO} from '../shared/churio-ships.mjs';
import {applyHangar,hangarOptions} from '../shared/vorchan-operations.mjs';
import {crashOptions,commitCrash,marineOptions,marineActors,commitMarine,boardingView} from '../shared/boarding-battle.mjs';
import {requiredActors} from '../shared/automated-battle.mjs';
import {criticalChecksForShip} from '../shared/ship-condition.mjs';
const members=[{user_id:'a'},{user_id:'b'}];
const row=(id,owner,hull,combatFlyers=0)=>({id,owner_id:owner,label:id,q:4,r:4,facing:0,speed:0,private_state:{trial:{...newVorchanTrialState(id,owner,4,4,0),libraryId:hull.id,shipDataRevision:hull.dataRevision,combatFlyers}}});
const make=()=>initialiseBattle([row('sec','a',SECUNDUS,12),row('flag','b',VARLA_PRIDO)],members,'standard',{operations:true});
const larisi=s=>s.shuttles.filter(x=>x.carrierId==='sec'&&x.craftType==='centauri-larisi-assault-shuttle');
function landing(){const s=make(),a=s.ships[0],c=larisi(s)[0];applyHangar(s,a,{launch:[c.id],marineLoad:[c.id]});s.turn=2;s.phase='boarding_approach';Object.assign(c,{speed:1,movement:{turn:2,remaining:0}});return {s,a,c,b:s.ships[1]};}
test('four inherent Marine units, reject extra and ordinary craft loading, persist selected load',()=>{
 const s=make(),a=s.ships[0],craft=larisi(s),ordinary=s.shuttles.find(x=>x.carrierId===a.id&&!x.craftType);
 assert.equal(hangarOptions(s,a).marineLoad.reserve,4);assert.equal(hangarOptions(s,a).marineLoad.eligible.length,12);
 assert.throws(()=>applyHangar(s,a,{launch:[ordinary.id],marineLoad:[ordinary.id]}));
 assert.throws(()=>applyHangar(s,a,{launch:craft.slice(0,5).map(x=>x.id),marineLoad:craft.slice(0,5).map(x=>x.id)}));
 const ids=craft.slice(0,4).map(x=>x.id);applyHangar(s,a,{launch:ids,marineLoad:ids});
 assert.equal(hangarOptions(s,a).marineLoad.reserve,0);assert.equal(craft.filter(x=>x.marineLoaded).length,4);
 assert.equal(JSON.parse(JSON.stringify(s)).shuttles.filter(x=>x.marineLoaded).length,4);
});
test('crash phase requires eligible moving loaded craft, failed attempt preserves Marines',()=>{
 const {s,c,b}=landing();assert.deepEqual(requiredActors(s),['a']);assert.equal(crashOptions(s,'a').length,1);assert.equal(crashOptions(s,'b').length,0);
 c.speed=0;assert.equal(crashOptions(s,'a').length,0);c.speed=1;
 assert.throws(()=>commitCrash(s,'b',{type:'boarding-crash',craftId:c.id,targetId:b.id},()=>20));
 commitCrash(s,'a',{type:'boarding-crash',craftId:c.id,targetId:b.id},()=>1);assert.equal(c.status,'deployed');assert.equal(c.marineLoaded,true);assert.equal(crashOptions(s,'a').length,0);
});
test('successful crash destroys Larisi, damages real hangar, and Security Officer shifts actual mission',()=>{
 const {s,c,b}=landing(),d=()=>20;commitCrash(s,'a',{type:'boarding-crash',craftId:c.id,targetId:b.id},d);
 assert.equal(c.status,'destroyed');assert.equal(c.marineLoaded,false);
 const hangar=VARLA_PRIDO.scs.systems.find(x=>x.id==='hangar'),damage=b.private_state.trial.condition.damage;
 assert.equal(damage.tracks.hangar.marked,10-hangar.armour);assert.ok(damage.criticalCandidates.includes('hangar'));
 s.phase='marine_attack';assert.deepEqual(marineActors(s),['a']);const o=marineOptions(s,'a')[0];
 assert.ok(o.systems.some(x=>x.id==='sensors'));assert.ok(!o.systems.some(x=>x.id==='primary_structure'));
 commitMarine(s,'a',{type:'marine-sabotage',partyId:o.partyId,systemId:'sensors'},()=>3);
 assert.deepEqual(requiredActors(s),['b']);assert.equal(boardingView(s,'b').pending.roll,3);
 assert.throws(()=>commitMarine(s,'a',{type:'boarding-security',shift:0},()=>6));
 assert.throws(()=>commitMarine(s,'b',{type:'boarding-security',shift:3},()=>6));
 commitMarine(s,'b',{type:'boarding-security',shift:2},()=>6);
 assert.equal(b.private_state.trial.condition.damage.tracks.sensors.marked,8);assert.equal(s.boardingParties[0].status,'killed');
 assert.ok(b.private_state.trial.condition.damage.criticalCandidates.includes('sensors'));assert.equal(marineActors(s).length,0);
});
test('destroyed hangar and unloaded craft cannot perform crash assaults',()=>{
 const {s,c,b}=landing();c.marineLoaded=false;assert.equal(crashOptions(s,'a').length,0);c.marineLoaded=true;
 b.private_state.trial.condition.damage.tracks.hangar.marked=VARLA_PRIDO.scs.systems.find(x=>x.id==='hangar').boxes;assert.equal(crashOptions(s,'a').length,0);
});

test('NPC diplomatic relations prevent voluntary boarding against non-hostile ships',()=>{
 for(const relation of ['neutral','allied']){
  const {s,c,b}=landing();
  s.scenario={...s.scenario,npcScenario:{relationships:[{a:'a',b:'b',relation}]}};
  assert.deepEqual(crashOptions(s,'a'),[]);
  assert.throws(()=>commitCrash(s,'a',{type:'boarding-crash',craftId:c.id,targetId:b.id},()=>20),/Illegal crash landing/);
  assert.equal(c.marineLoaded,true);
 }
 const {s}=landing();s.scenario={...s.scenario,npcScenario:{relationships:[{a:'a',b:'b',relation:'hostile'}]}};
 assert.equal(crashOptions(s,'a').length,1);
});
