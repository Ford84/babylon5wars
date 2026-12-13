import {EXPECTED_PLAYABLE_IDS} from '../shared/ship-activation-registry.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/index.mjs';
import {listBuiltinShips} from '../shared/ship-catalog.mjs';

const env={DB:{prepare(){throw new Error('Unexpected database access');}},ASSETS:{fetch(){throw new Error('Unexpected asset access');}}};
async function request(path,options={}){
 const response=await worker.fetch(new Request('https://example.test'+path,options),env);
 return {status:response.status,body:await response.json(),headers:response.headers};
}
test('worker serves health, phases and verified catalogue without authentication or database',async()=>{
 const health=await request('/api/health');
 assert.equal(health.status,200);assert.equal(health.body.ok,true);assert.equal(health.body.phaseCount,28);
 const phases=await request('/api/phases');assert.equal(phases.status,200);assert.equal(phases.body.length,28);assert.ok(phases.body.some(p=>p.id==='collision_resolution'));assert.ok(phases.body.some(p=>p.id==='enormous_ew'));assert.ok(phases.body.some(p=>p.id==='marine_attack'));assert.equal(phases.body[2].id,'ballistic_launch');assert.equal(phases.body.at(-1).id,'shadow_fighter_discharge');assert.equal(phases.body.at(-2).id,'adjust');assert.equal(phases.body.at(-3).id,'link_unlink');assert.equal(health.body.phaseCount,phases.body.length);
 const catalogue=await request('/api/ships/catalog');assert.equal(catalogue.status,200);
 assert.deepEqual(catalogue.body.map(x=>x.id),listBuiltinShips().map(x=>x.id));for(const id of ["centauri-amar-v2-2e-sf","centauri-balvarin-v2-2e-sf","centauri-balvarix-v2-2e-sf","centauri-decurion-v2-2e-sf"]){const h=catalogue.body.find(x=>x.id===id);assert.ok(h,id);assert.equal(h.selectable,true,id);assert.equal(h.automaticCombatReady,true,id);}assert.equal(catalogue.body[0].automaticCombatReady,true);assert.deepEqual(catalogue.body.filter(h=>h.selectable===true&&h.automaticCombatReady===true).map(h=>h.id).sort(),EXPECTED_PLAYABLE_IDS);
 for(const id of ["minbari-rolentha-v2-2e-sf2","minbari-tradana-v1-2e-s3","minbari-trolata-v4-2e-v4"]){const h=catalogue.body.find(x=>x.id===id);assert.equal(h?.selectable,true,id);assert.equal(h?.automaticCombatReady,true,id);}
 // Explicitly verify each newly activated hull as well as the earlier batch.
 for(const id of ["minbari-ashinta-v2-2e-sf","minbari-grey-sharlin-v2-2e-sf","minbari-neshatan-v2-2e-sf","minbari-sharaal-v2-2e-sf","minbari-tigarin-v4-2e-v4"]){const h=catalogue.body.find(x=>x.id===id);assert.equal(h?.selectable,true,id);assert.equal(h?.automaticCombatReady,true,id);}
 for(const id of ['minbari-leshath-v2-2e-sf','minbari-letann-v2-2e-sf2','minbari-morshin-v2-2e-sf','minbari-shantavi-v2-2e-sf','minbari-tigara-v2-2e-sf']){const h=catalogue.body.find(x=>x.id===id);assert.ok(h,id);assert.equal(h.selectable,true,id);assert.equal(h.automaticCombatReady,true,id);}
 for(const id of ['centauri-altaron-v2-2e-v4','centauri-accelerator-primus-v1-2e-s5','centauri-accelerator-primus-v1-2e-s5-2206','centauri-kendari-upgraded-v2-2e-sf2','centauri-kendari-upgraded-v2-2e-sf2-2196','centauri-primus-maximus-v2-2e-v4']){const h=catalogue.body.find(x=>x.id===id);assert.equal(h?.selectable,true,id);assert.equal(h?.automaticCombatReady,true,id);}
 const emperor=catalogue.body.find(x=>x.id==='centauri-emperors-transport-v2-2e-sf');assert.equal(emperor?.selectable,true);assert.equal(emperor?.automaticCombatReady,true);assert.equal(emperor?.uniqueVessel,true);assert.equal(emperor?.deployment,'Specialty');assert.equal(emperor?.hangar.yachts,1);
 const flagship=catalogue.body.find(x=>x.id==='centauri-primus-varla-prido');assert.equal(flagship?.fixedFighterComplement?.count,13);assert.equal(flagship?.uniqueVessel,true);assert.equal(catalogue.body.find(x=>x.id==='centauri-mograth-churio')?.weaponMounts.length,8);
 const centurion=catalogue.body.find(x=>x.id==='centauri-centurion-v2-2e-sf');
 assert.equal(centurion?.selectable,true);assert.equal(centurion?.automaticCombatReady,true);
});
test('worker rejects unauthenticated movement and cross-origin state changes',async()=>{
 const movement=await request('/api/games/demo/trial-movement',{method:'POST',headers:{'content-type':'application/json'},body:'{}'});
 assert.equal(movement.status,401);assert.match(movement.body.error,/Sign in/);
 const cross=await request('/api/games/demo/trial-movement',{method:'POST',headers:{origin:'https://attacker.test','content-type':'application/json'},body:'{}'});
 assert.equal(cross.status,403);assert.match(cross.body.error,/Cross-origin/);
});
