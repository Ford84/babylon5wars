import test from 'node:test';
import assert from 'node:assert/strict';
import {reconcileFreedomStationComplement} from '../shared/campaign-condition.mjs';
import {newCondition as condition} from '../shared/ship-condition.mjs';
import {hangarBayStates} from '../shared/hangar-bays.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';

const id='civilian-freedom-station-2258';
const flight=(name,type,count,bayId)=>({id:name,label:name,owner_id:'p1',carrierId:'old',status:'aboard',flightType:type,fighters:Array.from({length:count},(_,i)=>({slot:i+1,damage:0})),...(bayId?{hangarBayId:bayId}:{})});
const delta='raider-delta-v-v2-2e-rpp',gorith='narn-gorith-v2-2e-sf';
function portable(){
 return {version:1,initial:false,catalogId:id,dataRevision:null,sourceTurn:3,condition:condition(id),inventory:{},advanced:{},jump:null,
 fighterFlights:[flight('external',delta,6),flight('internal',gorith,6)],shuttles:[]};
}
test('legacy station flights without bay IDs are assigned to compatible physical installations',()=>{
 const p=portable(),assignments=reconcileFreedomStationComplement(p);
 assert.equal(assignments.external,'hangar_forward');
 assert.ok(assignments.internal.endsWith('_2'));
 assert.equal(p.fighterFlights[0].hangarBayId,undefined,'validation does not mutate saved snapshot');
});
test('legacy overcapacity, wrong installation and destroyed rail cannot manufacture capacity',()=>{
 const p=portable();p.fighterFlights=[flight('wrong',gorith,6,'hangar_forward')];
 assert.throws(()=>reconcileFreedomStationComplement(p),/Incompatible legacy Freedom Station complement/);
 const q=portable();q.fighterFlights=[flight('over',delta,7,'hangar_forward')];
 assert.throws(()=>reconcileFreedomStationComplement(q),/Incompatible legacy Freedom Station complement/);
 const r=portable();r.condition.effects.hangarBays={hangar_forward:{slow:0,collapse:0,railDestroyed:true}};
 r.condition.damage.tracks.hangar_forward.marked=6;
 r.fighterFlights=[flight('destroyed',delta,6,'hangar_forward')];
 assert.throws(()=>reconcileFreedomStationComplement(r),/Incompatible legacy Freedom Station complement/);
});
test('saved damage, destroyed rails, finite fighters and ammunition remain untouched by reconciliation',()=>{
 const p=portable();p.fighterFlights[0].fighters[0].destroyed=true;p.fighterFlights[0].fighters[0].damage=8;
 p.fighterFlights[0].fighters[1].ammunition={primary:0};
 p.condition.damage.tracks.forward_structure.marked=3;
 p.condition.effects.hangarBays={hangar_port:{slow:0,collapse:0,railDestroyed:true}};
 p.condition.damage.tracks.hangar_port.marked=6;
 const original=JSON.stringify(p);
 const assigned=reconcileFreedomStationComplement(p);
 assert.equal(assigned.external,'hangar_forward');
 assert.equal(JSON.stringify(p),original);
 const saved=JSON.parse(JSON.stringify(p));
 assert.deepEqual(reconcileFreedomStationComplement(saved),assigned);
 assert.equal(saved.fighterFlights[0].fighters[1].ammunition.primary,0);
 assert.equal(hangarBayStates(hullProfile(id),{condition:saved.condition}).find(x=>x.systemId==='hangar_port').fighters,0);
});
