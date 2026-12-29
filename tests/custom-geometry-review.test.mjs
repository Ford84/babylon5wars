import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateShipSchema} from '../scripts/ship-import-schema.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {systemGeometryDigest,routingGeometryDigest,diagramGeometryDigest} from '../scripts/custom-geometry-digest.mjs';

const parent=JSON.parse(readFileSync(new URL('../ship-imports/raider-battlewagon-v3-2e-sf/ship.json',import.meta.url)));
function draft(){
 const h=structuredClone(parent);
 h.id='custom-geometry-test';h.selectable=false;h.automaticCombatReady=false;
 h.damageDiagram.verifiedIndividualBoxes=false;h.damageDiagram.verifiedArmour=false;
 for(const s of h.scs.systems)s.verified=false;
 h.geometryProvenance={
  mode:'custom-conversion',reviewStatus:'draft',parentId:parent.id,
  sourceReference:'Synthetic test derived from the parent record',
  systemDigests:Object.fromEntries(h.scs.systems.map(s=>[s.id,systemGeometryDigest(s)])),
  routingDigest:routingGeometryDigest(h),diagramDigest:diagramGeometryDigest(h)
 };
 return h;
}
const invalid=h=>assert.equal(validateShipSchema(h).valid,false);
test('published parent remains valid under the import schema',()=>assert.equal(validateShipSchema(parent).valid,true));
test('disabled custom draft passes schema without published verification',()=>{
 const h=draft();assert.equal(validateShipSchema(h).valid,true);
 assert(h.scs.systems.every(s=>s.verified===false));
});
test('runtime structural validation adds no issues to the parent baseline',()=>{
 const baseline=validateShipRecord(parent),result=validateShipRecord(draft());
 assert.deepEqual(result.issues,baseline.issues);
});
test('unverified systems require provenance',()=>{
 const h=draft();delete h.geometryProvenance;invalid(h);
 assert(validateShipRecord(h).issues.some(i=>i.message==='System not verified'));
});
test('system content changes invalidate the digest',()=>{
 const h=draft();h.scs.systems[0].armour++;invalid(h);
});
test('routing changes invalidate the digest',()=>{
 const h=draft();h.hitCharts.primary[0][2]+=' changed';invalid(h);
});
test('shuttle or diagram changes invalidate the digest',()=>{
 const h=draft();h.smallCraftDamageTracks.ordinaryShuttles[0][0].rect[0]+=.1;invalid(h);
 const j=draft();j.damageDiagram.totalBoxes++;invalid(j);
});
test('missing and surplus digests are rejected',()=>{
 const h=draft();delete h.geometryProvenance.systemDigests[h.scs.systems[0].id];invalid(h);
 const j=draft();j.geometryProvenance.systemDigests.extra='a'.repeat(64);invalid(j);
});
test('custom geometry cannot be activated',()=>{
 const h=draft();h.selectable=true;invalid(h);
 const j=draft();j.automaticCombatReady=true;invalid(j);
 assert(validateShipRecord(h).issues.some(i=>i.path==='geometryProvenance'));
});
test('custom geometry cannot claim published verification',()=>{
 const h=draft();h.scs.systems[0].verified=true;invalid(h);
 const j=draft();j.damageDiagram.verifiedArmour=true;invalid(j);
});
test('review status requires a reference and reviewer but never enables activation',()=>{
 const h=draft();h.geometryProvenance.reviewStatus='reviewed';invalid(h);
 h.geometryProvenance.reviewReference='Test review receipt';
 h.geometryProvenance.reviewedBy='Test reviewer';
 assert.equal(validateShipSchema(h).valid,true);
 h.selectable=true;invalid(h);
});
test('duplicate system IDs are rejected',()=>{
 const h=draft();h.scs.systems[1].id=h.scs.systems[0].id;invalid(h);
});
test('digest is independent of object key order',()=>{
 assert.equal(systemGeometryDigest({b:2,a:1}),systemGeometryDigest({a:1,b:2}));
});
