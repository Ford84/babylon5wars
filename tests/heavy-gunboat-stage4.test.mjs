import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateImportVersion} from '../scripts/ship-import-schema.mjs';
import {prepareShipData} from '../scripts/import-ship.mjs';
import {shipCapabilityReport} from '../scripts/ship-capability-report.mjs';
import {setClientBattleHulls} from '../shared/hull-registry.mjs';
import {damageSystemCandidates} from '../shared/vorchan-damage.mjs';
import {thrusterGroupsForSystems} from '../shared/manoeuvre-thrusters.mjs';
import {blastMountCapacity} from '../shared/freedom-refit-weapon-rules.mjs';

const candidate=()=>JSON.parse(readFileSync(new URL('../docs/reviews/heavy-gunboat/stage-4-candidate.json',import.meta.url)));

test('disabled gunboat candidate has the reviewed physical tracks and passes structural validation',()=>{
 const h=candidate();
 assert.equal(h.selectable,false);assert.equal(h.automaticCombatReady,false);
 assert.equal(validateImportVersion(h).valid,true);
 const prepared=prepareShipData(h,[]);
 assert.equal(prepared.verification.sourceReviewed,false);assert.equal(prepared.verification.readyForCombat,false);
 assert.equal(prepared.verification.systemCount,24);assert.equal(prepared.verification.damageBoxCount,275);assert.equal(prepared.verification.mountCount,10);
 const cells=h.scs.systems.flatMap(s=>s.damageBoxes);
 const ammo=Object.values(h.scs.ammunitionTracks).flatMap(t=>t.cells);
 const shuttles=h.smallCraftDamageTracks.ordinaryShuttles.flat();
 assert.equal(ammo.length,90);assert.equal(shuttles.length,20);
 assert.equal(new Set([...cells,...ammo,...shuttles].map(c=>c.rect.join(','))).size,385);
 assert.deepEqual(h.weaponMounts.slice(0,4).map(m=>blastMountCapacity(h,m)),[10,20,30,30]);
 assert.deepEqual(thrusterGroupsForSystems(h.scs.systems),{aft:['main_port','main_starboard'],forward:['retro_port','retro_starboard'],port:['port_thruster'],starboard:['starboard_thruster']});
 assert.deepEqual(h.scs.systems.filter(s=>s.kind==='thruster').map(s=>s.thrustSection).sort(),['aft','aft','forward','forward','port','starboard']);
 assert.deepEqual(shipCapabilityReport(h).activation.blockers,[]);
});

test('reviewed mount arcs and proposed chart routing refer to physical systems',()=>{
 const h=candidate(),ids=new Set(h.scs.systems.map(s=>s.id));
 assert.deepEqual(h.weaponMounts.map(m=>[m.arc.start,m.arc.end]),[[300,60],[270,90],[240,60],[300,120],[180,60],[300,180],[120,0],[0,240],[270,90],[90,270]]);
 for(const [section,rows] of Object.entries(h.hitCharts)){
  for(const [, ,token] of rows)if(token!=='primary')for(const id of h.hitLocationOverrides[section][token])assert.ok(ids.has(id));
 }
 const fixture={...prepareShipData(h,[]),id:'custom-test:heavy-gunboat-stage4'};
 setClientBattleHulls([fixture]);
 try{
  assert.deepEqual(damageSystemCandidates('light_blast','primary',fixture.id),['weapon_3','weapon_4']);
  assert.deepEqual(damageSystemCandidates('interceptor','aft',fixture.id),['weapon_10']);
 }finally{setClientBattleHulls([]);}
 // The source's overlapping 18 is deliberately retained in the review record;
 // the candidate's 19–20 redirect is provisional and has no approval receipt.
 assert.deepEqual(h.hitCharts.forward.slice(-2),[[12,18,'forward_structure'],[19,20,'primary']]);
 assert.deepEqual(h.hitCharts.aft.slice(-2),[[12,18,'aft_structure'],[19,20,'primary']]);
});

test('import schema accepts heavy blast tracks and rejects mismatched or non-blast tracks',()=>{
 const h=candidate();
 h.scs.ammunitionTracks.weapon_1.weaponId='medium-blast-cannon';
 assert.equal(validateImportVersion(h).valid,false);
 const other=candidate();
 other.scs.ammunitionTracks.weapon_5={...other.scs.ammunitionTracks.weapon_1,mountId:'weapon_5',weaponId:'standard-particle-beam'};
 assert.equal(validateImportVersion(other).valid,false);
});
