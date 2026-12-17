import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const data=JSON.parse(readFileSync(new URL('../research/confederation/phase10-baseline.json',import.meta.url),'utf8'));
test('reconciled records remain research only',()=>{
 assert.equal(data.status,'research-only');
 for(const [key,count] of Object.entries({weapons:74,components:24,ships:12,fighters:4,roster:103}))assert.equal(data[key].length,count,key);
 for(const record of [...data.weapons,...data.ships,...data.fighters])assert.equal(record.combat_enabled,false,record.id);
 const ids=new Set(data.weapons.map(w=>w.id));
 for(const ship of data.ships)for(const mount of ship.mounts){
  assert.equal(mount.execution_enabled,false,mount.id);
  for(const id of mount.candidate_weapon_ids)assert.ok(ids.has(id),id);
 }
});
test('approved corrections and missing specifications survive transcription',()=>{
 const tri=data.weapons.find(w=>w.id==='W-039');
 assert.deepEqual(tri.approved_power,{per_gun:2,guns:2,per_mount:4,both_modes:true,decision_ref:'B12-09'});
 const sussex=data.ships.find(s=>s.id==='sussex');
 assert.equal(sussex.mounts.filter(m=>m.group==='M-021'&&m.candidate_weapon_ids.includes('W-005')).length,2);
 const swac=data.ships.find(s=>s.id==='swac-1');
 assert.deepEqual(swac.approved_sensor_policy,{ordinary:9,elint_support_only:7,aegis_separate:5,advanced_sensors:false,advanced_elint:false,extra_power_ordinary_only:true});
 assert.ok(data.ships.some(s=>s.points===null));
});
