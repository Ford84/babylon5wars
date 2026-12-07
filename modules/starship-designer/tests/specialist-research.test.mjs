import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../../../shared/hull-registry.mjs';
import {RESEARCH_REFERENCES} from '../valuation/universal-research-data.mjs';
import {specialistStudyOptions,quoteSpecialistStudy,researchTechnologyProfile,quoteResearchReference} from '../valuation/universal-research.mjs';
import {getRaceProfile} from '../technology/race-registry.mjs';
test('research racial inventories reconcile all references and do not grant construction or approval',()=>{
 const p=['C','M','N'].map(researchTechnologyProfile);
 assert.deepEqual(p.map(x=>x.referenceCount),[33,27,21]);
 for(const x of p){assert.deepEqual(x.blocked,[]);assert.equal(x.constructionApproved,false);assert.equal(x.gameplayApproved,false);assert.ok(x.weaponIds.length);}
 assert.equal(getRaceProfile('minbari').capabilities.experimentalCombat,'research-pending');
 console.log('SPECIALIST_PROFILES '+JSON.stringify(p.map(({race,referenceCount,classes,weaponIds,specialistCounts})=>({race,referenceCount,classes:classes.length,weaponTypes:weaponIds.length,specialistCounts}))));
});
test('all six specialist domains have source-backed comparisons; no total price or original mutation',()=>{
 const counts={},optionsByRace={C:0,M:0,N:0};let completed=0;
 for(const row of RESEARCH_REFERENCES){
  const h=hullProfile(row.id),before=JSON.stringify(h),o=specialistStudyOptions(row.id);
  assert.ok(!o.error,row.id);assert.match(o.sourceSha256,/^[a-f0-9]{64}$/i);
  optionsByRace[row.race]+=o.options.length;
  // Run one comparison per domain on each hull, rather than every donor permutation.
  for(const domain of new Set(o.options.map(x=>x.domain))){
   const opt=o.options.find(x=>x.domain===domain),q=quoteSpecialistStudy(row.id,opt.key);
   // Some single-weapon hulls cannot form a supported extraction after removal.
   if(q.status==='unsupported'){assert.equal(q.combatPoints,null);continue;}
   assert.equal(q.status,'specialist-sensitivity');assert.equal(q.combatPoints,null);assert.equal(q.gameplayApproved,false);assert.equal(q.constructionApproved,false);
   assert.equal(q.anchorCP,row.cp);assert.equal(q.domain,domain);assert.ok(q.changes.length||q.observedChanges.length,row.id+' '+domain);if(!q.changes.length){assert.equal(q.modelledSubsetDeltaCP,null);assert.ok(q.warnings.some(w=>w.includes('does not establish zero cost')));}assert.ok(q.warnings.length>=2);
   if(opt.donorId){assert.equal(q.donor.id,opt.donorId);assert.match(q.donor.sourceSha256,/^[a-f0-9]{64}$/i);}
   counts[domain]=(counts[domain]??0)+1;completed++;
  }
  assert.equal(JSON.stringify(h),before);
  assert.equal(quoteResearchReference(row.id).status,'provisional');
 }
 for(const d of ['elint','jammer','gravitic','hangar','defence','weapon'])assert.ok(counts[d]>0,d);
 console.log('SPECIALIST_VALIDATION '+JSON.stringify({completed,counts,optionsByRace}));
});
test('gravitic and jammer changes explicitly lack independent support; energy mine cannot be priced as ordinary weapon',()=>{
 const h='minbari-sharlin-v3-2e-sf',o=specialistStudyOptions(h);
 for(const d of ['gravitic','jammer']){const q=quoteSpecialistStudy(h,o.options.find(x=>x.domain===d).key);assert.equal(q.combatPoints,null);assert.ok(q.changes.some(x=>!x.withinFamilyCount));if(d==='gravitic')assert.equal(q.modelledSubsetDeltaCP,null);}
 const n='narn-gquan-v3-2e-sf',m=specialistStudyOptions(n).options.find(x=>x.domain==='weapon'&&/Energy Mine/i.test(x.label));assert.ok(m);
 const q=quoteSpecialistStudy(n,m.key);assert.equal(q.status,'specialist-sensitivity');assert.equal(q.combatPoints,null);assert.ok(q.nominalPowerChange>0);
 assert.equal(quoteSpecialistStudy(n,JSON.stringify(['weapon','withhold-mount','fake',null])).status,'unsupported');
 assert.equal(quoteSpecialistStudy(n,o.options[0].key).combatPoints,null);
});
