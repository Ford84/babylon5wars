import test from 'node:test';
import assert from 'node:assert/strict';
import {requiredActors,battleView} from '../shared/automated-battle.mjs';
import {fixture,planned,step} from './fixtures/vorlon-heavy-fighter-guided.mjs';
test('guided carrier launch, independent attacks, return fire, adaptive EW, combined fire across persisted turns',()=>{
 let s=fixture(),n=0,launches=0,attacks=[],allocation=0,shield=0,dropouts=0,acks=0,shipAttacks=0;const events={};
 while(s.status==='active'&&s.turn<=3&&n++<1800){const actor=requiredActors(s)[0];assert.ok(actor,s.phase);const a=planned(s,actor);if(actor==='p1'&&a.type==='fighter-orders')attacks.push([s.turn,a.orders.map(o=>o.weaponId)]);
  if(a.fighterAdaptiveArmour){allocation++;assert.deepEqual(battleView(s,'p2').fighterAdaptiveOptions,[]);}
  if(a.type==='fighter-attack-ok'&&actor==='p1')acks++;
  s=step(s,actor,a);for(const e of s.journal??[]){events[e.type]=(events[e.type]??0)+1;if(e.type==='fighter_flight_launched')launches++;if(e.type==='fighter_exchange_resolved'){shield+=e.damage.flatMap(d=>d.results).filter(x=>x.shieldAbsorbed===1).length;dropouts+=e.checks.filter(x=>x.flightId==='carrier0-flight-1').length;}if(e.type==='fighter_ship_attacks')shipAttacks+=e.attacks.filter(x=>x.attackerId==='carrier0-flight-1').length;}
 }
 const f=s.fighterFlights.find(x=>x.owner_id==='p1');console.log('GUIDED_HEAVY_FIGHTER '+JSON.stringify({turn:s.turn,steps:n,launches,attacks,allocation,shield,dropouts,acks,shipAttacks,damage:f.fighters.map(x=>x.damage),history:f.weaponHistory,events}));
 assert.ok(s.turn>=4);assert.equal(launches,2);assert.deepEqual(attacks,[[2,['primary','secondary']],[3,['combined']]]);assert.equal(allocation,1);assert.ok(shield>0&&dropouts>0&&acks===3&&shipAttacks>0);assert.deepEqual(f.weaponHistory,{primary:2,secondary:2,combined:3});assert.ok(f.fighters.some(x=>x.adaptiveArmour?.allocated.particle===1));
});
