import test from 'node:test';
import assert from 'node:assert/strict';
import {PLAY_PHASES} from '../shared/battle-phase-data.mjs';
import {PHASE_REGISTRY,phaseRule,createPhaseRegistry} from '../shared/battle-phase-registry.mjs';
import {requiredActors} from '../shared/automated-battle.mjs';
test('phase registry keeps the exact public phase order and maps handlers to known phases',()=>{
 assert.deepEqual(PHASE_REGISTRY.ids,PLAY_PHASES.map(p=>p.id));
 for(const p of PLAY_PHASES){const r=phaseRule(p.id);assert.equal(r.label,p.label);assert.equal(r.group,p.group);}
 assert.equal(phaseRule('unknown'),null);
 assert.throws(()=>createPhaseRegistry(PLAY_PHASES,{actors:{typo:()=>[]}}),/Unknown phase/);
 assert.throws(()=>createPhaseRegistry([...PLAY_PHASES,PLAY_PHASES[0]]),/Duplicate/);
 for(const id of ['boarding_approach','marine_attack','combat_pivot','fighter_orders','fighter_damage','adjust'])assert.equal(typeof phaseRule(id).command,'function');
 assert.equal(phaseRule('movement').shipCommands.length,2);
 assert.equal(typeof phaseRule('fire_resolution').automatic,'function');
});
test('pending requests retain precedence over all phase actors; finished games require none',()=>{
 const s={status:'active',phase:'fighter_ship_damage',diceRequest:{actorId:'dice'},carrierEscape:{actorId:'escape'},ballisticPending:{actorId:'ballistic'},podPending:{actorId:'pod'},grapplePending:{actorId:'grapple'},fighterShipPending:{actorId:'fighter'}};
 for(const [key,id] of [['diceRequest','dice'],['carrierEscape','escape'],['ballisticPending','ballistic'],['podPending','pod'],['grapplePending','grapple']]){assert.deepEqual(requiredActors(s),[id]);delete s[key];}
 assert.deepEqual(requiredActors(s),['fighter']);assert.deepEqual(requiredActors({...s,status:'finished'}),[]);
});
