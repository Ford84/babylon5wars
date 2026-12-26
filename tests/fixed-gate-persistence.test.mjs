import test from 'node:test';
import assert from 'node:assert/strict';
import {tirrithGatePoint} from '../shared/tirrith-system.mjs';
import {commitFixedGateDamage,neutralFixedGateTargets} from '../shared/fixed-gate-targets.mjs';
test('gate damage persists across serialization and destruction cannot be reversed',()=>{
 const p=tirrithGatePoint('tirrith_system'),s={turn:2,jumpPoints:[p],journal:[],ships:[]};
 const d=structuredClone(p.condition.damage);d.tracks.reactor.marked=15;
 commitFixedGateDamage(s,{[p.id]:d});
 const restored=JSON.parse(JSON.stringify(s));
 assert.equal(neutralFixedGateTargets(restored)[0].private_state.trial.condition.damage.tracks.reactor.marked,15);
 const dead=structuredClone(d);dead.tracks.reactor.marked=50;
 commitFixedGateDamage(restored,{[p.id]:dead});
 commitFixedGateDamage(restored,{[p.id]:d});
 assert.equal(restored.jumpPoints[0].destroyed,true);
 assert.equal(restored.jumpPoints[0].status,'closed');
 assert.equal(restored.jumpPoints[0].condition.damage.tracks.reactor.marked,50);
 assert.equal(neutralFixedGateTargets(restored).length,0);
 assert.equal(restored.ships.length,0);
});
