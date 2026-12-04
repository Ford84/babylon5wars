import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/index.mjs';

const env={DB:{prepare(){throw new Error('Unexpected database access');}},ASSETS:{fetch(){throw new Error('Unexpected asset access');}}};
async function request(path,options={}){
 const response=await worker.fetch(new Request('https://example.test'+path,options),env);
 return {status:response.status,body:await response.json(),headers:response.headers};
}
test('worker serves health, phases and verified catalogue without authentication or database',async()=>{
 const health=await request('/api/health');
 assert.equal(health.status,200);assert.equal(health.body.ok,true);assert.equal(health.body.phaseCount,23);
 const phases=await request('/api/phases');assert.equal(phases.status,200);assert.equal(phases.body.length,23);assert.ok(phases.body.some(p=>p.id==='marine_attack'));assert.equal(phases.body[2].id,'ballistic_launch');assert.equal(phases.body.at(-1).id,'adjust');assert.equal(phases.body.at(-2).id,'link_unlink');
 const catalogue=await request('/api/ships/catalog');assert.equal(catalogue.status,200);
 assert.equal(catalogue.body.length,19+Number(catalogue.body.some(x=>x.id==='centauri-maximus-v2-2e-sf'))+10*Number(catalogue.body.some(x=>x.id==='centauri-altarian-v2-2e-sf')));assert.equal(catalogue.body[0].automaticCombatReady,true);assert.equal(catalogue.body.filter(h=>h.selectable===true&&h.automaticCombatReady===true).length,26);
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
