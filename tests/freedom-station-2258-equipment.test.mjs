import test from 'node:test';
import assert from 'node:assert/strict';
import hull from '../shared/ships/civilian/civilian-freedom-station-2258.mjs';
import {validateHangarBays,hangarBayStates,describeHangarBays,planHangarTransaction,bayFits} from '../shared/hangar-bays.mjs';
const trial=()=>({condition:{damage:{tracks:Object.fromEntries(hull.hangar.bays.map(b=>[b.systemId,{marked:0}]))},effects:{}}});
const occupants=()=>hull.hangar.bays.flatMap(b=>[...Array.from({length:6},(_,i)=>({id:b.systemId+':f'+i,bayId:b.systemId,kind:'fighter',flightType:b.fighterInstallation==='external-standard'?'raider-delta-v-v2-2e-rpp':'narn-gorith-v2-2e-sf',fighterClass:b.fighterInstallation==='external-standard'?'light fighter':'medium fighter'})),{id:b.systemId+':s',bayId:b.systemId,kind:'shuttle'}]);
test('all 34 mounts match physical tracks, section arcs and weapon inventory',()=>{
 assert.equal(hull.weaponMounts.length,34);
 assert.equal(new Set(hull.weaponMounts.map(m=>m.id)).size,34);
 assert.equal(hull.weaponMounts.reduce((n,m)=>n+m.powerRequired,0),80);
 for(const w of hull.weapons)assert.equal(hull.weaponMounts.filter(m=>m.weaponId===w.id).length,w.mounts);
 for(const m of hull.weaponMounts){
  const s=hull.scs.systems.find(s=>s.id===m.id);
  assert.ok(s,m.id);assert.equal(s.section,m.section);assert.equal(s.boxes,m.damageBoxes);assert.equal(s.armour,m.armour);
  assert.equal(m.arc.coverageDegrees,m.section==='primary'?360:180);
  assert.equal(m.arc.verified,true);
 }
 const blast=hull.weaponMounts.filter(m=>m.weaponId==='medium-blast-cannon');
 assert.deepEqual(blast.map(m=>[m.id,m.ammunitionCapacity]),[['w_33',20],['w_34',20]]);
});
test('eight independent bays accommodate the complete 56 craft capacity',()=>{
 assert.deepEqual(validateHangarBays(hull),[]);
 const bays=hangarBayStates(hull,trial()),craft=occupants();
 assert.equal(bays.length,8);assert.equal(craft.length,56);
 assert.equal(bays.reduce((n,b)=>n+b.rate,0),48);
 for(const b of bays)assert.ok(bayFits(hull,b,craft.filter(c=>c.bayId===b.systemId)));
});
test('destroyed bay requires local occupant losses without disabling neighbours',()=>{
 const t=trial(),id='hangar_forward',craft=occupants();
 t.condition.damage.tracks[id].marked=7;
 const bays=hangarBayStates(hull,t),rows=describeHangarBays(bays,craft);
 assert.equal(rows.find(b=>b.systemId===id).lossRequired,7);
 assert.ok(rows.filter(b=>b.systemId!==id).every(b=>b.lossRequired===0&&b.rate===6));
 const loss=craft.filter(c=>c.bayId===id).map(c=>c.id);
 assert.throws(()=>planHangarTransaction(hull,bays,craft,{loss:craft.filter(c=>c.bayId==='hangar_forward_2').map(c=>c.id)}));
 const result=planHangarTransaction(hull,bays,craft,{loss});
 assert.equal(result[0].remaining.length,0);
 assert.equal(result[1].remaining.length,7);
});
test('launch rates are local and cannot be pooled across station bays',()=>{
 const bays=hangarBayStates(hull,trial()),craft=occupants();
 const launch=craft.filter(c=>c.bayId==='hangar_forward').map(c=>c.id);
 assert.throws(()=>planHangarTransaction(hull,bays,craft,{launch}),/rate exceeded/);
 assert.equal(planHangarTransaction(hull,bays,craft,{launch:launch.slice(0,6)})[0].used,6);
});
