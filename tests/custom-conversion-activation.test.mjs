import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {hasReviewedCustomGeometry,customGeometryDraftIssues} from '../shared/custom-geometry-review.mjs';
import {gateImportedActivation} from '../shared/ship-activation.mjs';
import {validateShipRecord} from '../shared/ship-validation.mjs';
import {systemGeometryDigest,routingGeometryDigest,diagramGeometryDigest,mountGeometryDigest,customGeometryDigestIssues} from '../scripts/custom-geometry-digest.mjs';
const parent=JSON.parse(readFileSync(new URL('../ship-imports/raider-battlewagon-v3-2e-sf/ship.json',import.meta.url)));
function fixture(){
 const h=structuredClone(parent),sha='a'.repeat(64);
 h.id='custom-conversion-test';h.importContractVersion=2;
 h.source={...h.source,classification:'custom',customPointValue:'N/A',sha256:sha};
 h.combatPoints=0;delete h.provisionalCombatPoints;
 h.damageDiagram.verifiedIndividualBoxes=false;h.damageDiagram.verifiedArmour=false;
 for(const s of h.scs.systems)s.verified=false;
 for(const m of h.weaponMounts){m.arc.verified=false;m.arc.source='Custom conversion';}
 h.geometryProvenance={mode:'custom-conversion',reviewStatus:'reviewed',parentId:parent.id,
  sourceReference:'Synthetic custom source',reviewReference:'geometry-provenance-review.json',reviewedBy:'Test fixture',
  systemDigests:Object.fromEntries(h.scs.systems.map(s=>[s.id,systemGeometryDigest(s)])),
  routingDigest:routingGeometryDigest(h),diagramDigest:diagramGeometryDigest(h),mountDigest:mountGeometryDigest(h)};
 h.selectable=true;h.automaticCombatReady=true;
 h.activationEvidence={approvalMode:'source-reviewed',hullId:h.id,dataRevision:h.dataRevision,sourceSha256:sha,
  sourceReview:'Synthetic reviewed conversion',recordSha256:sha,geometryReviewSha256:sha,assets:{schematic:sha,editable:sha}};
 return h;
}
test('reviewed custom conversion can be projected as selectable with explicit N/A valuation',()=>{
 const h=fixture();
 assert.equal(hasReviewedCustomGeometry(h),true);
 assert.deepEqual(customGeometryDigestIssues(h),[]);
 assert.equal(gateImportedActivation(h).selectable,true);
 assert.deepEqual(validateShipRecord(h).issues.filter(i=>!i.path.startsWith('weapons.')),[]);
});
test('custom geometry still requires matching source and review receipt',()=>{
 for(const change of [h=>delete h.activationEvidence,h=>h.activationEvidence.sourceSha256='b'.repeat(64),
  h=>delete h.activationEvidence.geometryReviewSha256,h=>h.geometryProvenance.reviewStatus='draft',
  h=>h.source.classification='official-aog']){
  const h=fixture();change(h);assert.equal(hasReviewedCustomGeometry(h),false);
  assert.equal(gateImportedActivation(h).selectable,false);
  assert(customGeometryDraftIssues(h).length);
 }
});
test('zero points require explicit custom N/A valuation',()=>{
 const h=fixture();delete h.source.customPointValue;
 assert(validateShipRecord(h).issues.some(i=>i.path==='combatPoints'));
});
test('geometry mutations invalidate the import digest',()=>{
 const h=fixture();h.weaponMounts[0].arc.start=30;
 assert(customGeometryDigestIssues(h).some(i=>i.path==='geometryProvenance.mountDigest'));
});

test('custom import binds the source PDF, geometry receipt and both sheets',async()=>{
 const {mkdtemp,writeFile,rm}=await import('node:fs/promises');
 const {tmpdir}=await import('node:os');
 const {join}=await import('node:path');
 const {createHash}=await import('node:crypto');
 const {readReviewedSource}=await import('../scripts/import-ship.mjs');
 const hash=b=>createHash('sha256').update(b).digest('hex');
 const dir=await mkdtemp(join(tmpdir(),'custom-conversion-'));
 try{
  const h=fixture(),pdf=Buffer.from('%PDF-1.4\nsynthetic source'),g=h.geometryProvenance;
  h.source.sha256=hash(pdf);h.scsImage='/images/test-v1-schematic.svg';
  const receipt={hullId:h.id,sourceClassification:'custom',sources:{rpg:{sha256:h.source.sha256}},
   geometryDigests:Object.fromEntries(['parentId','systemDigests','routingDigest','diagramDigest','mountDigest'].map(k=>[k,g[k]]))};
  const save=async()=>{
   const bytes=Buffer.from(JSON.stringify(receipt));
   await writeFile(join(dir,g.reviewReference),bytes);
   await writeFile(join(dir,'source-review.json'),JSON.stringify({sourceSha256:h.source.sha256,geometryReviewSha256:hash(bytes),sourceReview:'Synthetic review'}));
  };
  await writeFile(join(dir,'source.pdf'),pdf);await save();
  const plan=[{dest:'test-v1-schematic.svg',bytes:Buffer.from('schematic')},{dest:'test-live.svg',bytes:Buffer.from('editable')}];
  const evidence=await readReviewedSource(h,dir,plan,{apply:true});
  assert.equal(evidence.geometryReviewSha256,hash(Buffer.from(JSON.stringify(receipt))));
  assert.equal(evidence.assets.editable,hash(Buffer.from('editable')));
  receipt.geometryDigests.routingDigest='b'.repeat(64);await save();
  await assert.rejects(readReviewedSource(h,dir,plan,{apply:true}),/does not match/);
 }finally{await rm(dir,{recursive:true,force:true});}
});
