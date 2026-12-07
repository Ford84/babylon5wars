import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../../../shared/hull-registry.mjs';
import {researchReferences,quoteResearchReference,quoteResearchDraft,extractUniversalFeatures,featureSignature} from '../valuation/universal-research.mjs';
import {RESEARCH_REFERENCES,FEATURE_KEYS,FORMS,WEAPON_EFFECTS} from '../valuation/universal-research-data.mjs';
import {newDraft,materialiseDraft,quoteDraft} from '../design/ship-designer.mjs';
test('frozen corpus has 81 unique configurations and 36 weapons',()=>{
 assert.equal(RESEARCH_REFERENCES.length,81);assert.equal(new Set(RESEARCH_REFERENCES.map(x=>x.id)).size,81);assert.equal(Object.keys(WEAPON_EFFECTS).length,36);
 assert.deepEqual(['C','M','N'].map(r=>researchReferences().filter(x=>x.race===r).length),[33,27,21]);
 for(const form of Object.values(FORMS))assert.equal(form.coefficients.length,FEATURE_KEYS.length);
});
test('registry reconciliation records all 81 without guessing or changing prices',()=>{
 const results=researchReferences().map(r=>{const h=hullProfile(r.id);const a=quoteResearchReference(r.id),b=quoteResearchReference(r.id,'candidate');assert.equal(a.gameplayApproved,false);assert.equal(b.gameplayApproved,false);if(a.status==='provisional'){assert.equal(a.recordedCP,r.recordedCP);assert.equal(h.combatPoints,r.recordedCP);}else assert.equal(a.combatPoints,null);return {id:r.id,race:r.race,baseline:a,candidate:b};});
 console.log('PHASE6_PARITY '+JSON.stringify(results.map(x=>[x.id,x.race,x.baseline.status,x.baseline.combatPoints,x.candidate.combatPoints,x.baseline.reasons??[]])));
 const count=r=>results.filter(x=>x.race===r&&x.baseline.status==='provisional').length;
 console.log('PHASE6_COUNTS '+JSON.stringify(Object.fromEntries(['C','M','N'].map(r=>[r,count(r)]))));
 for(const r of ['C','M','N'])assert.ok(count(r)>0,'No reconciled '+r+' references');
});
test('legacy draft quote stays identical and research quotes never approve gameplay',()=>{
 const d=newDraft('centauri-primus-v3-2e-sf'),m=materialiseDraft(d),before=JSON.stringify(quoteDraft(d));const q=quoteResearchDraft(d,m);
 assert.equal(q.gameplayApproved,false);assert.equal(JSON.stringify(quoteDraft(d)),before);
 const edit={...d,operations:[{type:'edit-system',id:'sensors',field:'iconValue',value:11}]};
 const e=quoteResearchDraft(edit,materialiseDraft(edit));console.log('PHASE6_SENSOR '+JSON.stringify(e));assert.equal(e.gameplayApproved,false);
 if(q.status==='recorded-reference'){assert.equal(q.combatPoints,830);assert.equal(e.status,'provisional');assert.ok(Math.abs(e.deltaCP-23.887903026009024)<1e-8);}
 const unsupported={...d,operations:[{type:'edit-hull',field:'extraPower',value:1}]};const x=quoteResearchDraft(unsupported,materialiseDraft(unsupported));assert.equal(x.status,'unsupported');assert.equal(x.combatPoints,null);
 assert.equal(quoteResearchReference('unpriced-custom').combatPoints,null);
});
