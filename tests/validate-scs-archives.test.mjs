import test from 'node:test';
import assert from 'node:assert/strict';
import {checkInventory,validateArchiveResults} from '../scripts/validate-scs-archives.mjs';
const h=n=>String(n).padStart(64,'0');
const p=(name,n,standard=true,fighterPages=[])=>({file:'one.zip:'+name+'.pdf',sha256:h(n),pages:standard?1:3,standard,fighterPages});
const ship=p('ship',1),registered=p('registered',2),fighter=p('fighter',3,true,[1]),layout=p('layout',4,false,[2]),dup=p('duplicate',1);
const inventory=[{archive:'one.zip',sha256:h(9),pdfs:[ship,registered,fighter,layout,dup]}];
const profiles=[{id:'existing',source:{sha256:h(2)}}],fighterProfiles=[{id:'existing-fighter',source:{sha256:h(3),page:1}}];
const frows=[{...fighter,page:1,registeredIds:['existing-fighter']},{...layout,page:2,registeredIds:[]}];
const prep={status:'drafts-only',registered:[{...registered,ids:['existing']}],drafts:[ship],fighterDrafts:frows,layoutReview:[layout],duplicates:[dup],historicalRefitReview:[registered],errors:[]};
const assembly={status:'review-required',registrationAllowed:false,totals:{registrationAllowed:0},shipCandidates:[{...ship,coverage:{identifiedSystems:4,unresolvedGroups:2,physicalDamageCells:40,assembledMounts:1,linkedCharts:1}}],fighterCandidates:frows,layoutReview:[layout],historicalCandidates:[{...registered,configurations:2}],errors:[],preparationErrors:[]};
test('full archive validation accounts for distinct source routes, embedded fighter pages and duplicates',()=>{
 assert.deepEqual(checkInventory(inventory,[{archive:'one.zip',sha256:h(9),count:5}]),[]);
 const r=validateArchiveResults(inventory,prep,assembly,{profiles,fighterProfiles});
 assert.deepEqual(r.issues,[]);assert.equal(r.status,'validation-complete');assert.equal(r.totals.pdfs,5);assert.equal(r.totals.uniqueSources,4);assert.equal(r.totals.duplicateMembers,1);assert.equal(r.totals.pages,7);
 assert.equal(r.totals.registered,1);assert.equal(r.totals.shipDrafts,1);assert.equal(r.totals.fighterOnlySources,1);assert.equal(r.totals.layoutSources,1);
 assert.equal(r.totals.fighterPages,2);assert.equal(r.totals.fighterCandidates,2);assert.equal(r.totals.historicalConfigurations,2);assert.equal(r.totals.assembledMounts,1);assert.equal(r.registrationAllowed,false);
});
test('missing archive, tampered digest, omitted candidate, wrong registration and activation fail validation',()=>{
 assert.equal(checkInventory(inventory,[{archive:'one.zip',sha256:h(8),count:5}]).length,1);
 const r=validateArchiveResults(inventory,{...prep,registered:[{...registered,ids:['wrong']}],duplicates:[]},{...assembly,registrationAllowed:true,fighterCandidates:[frows[0]]},{profiles,fighterProfiles});
 assert.equal(r.status,'validation-failed');
 for(const expected of ['Assembly registration guard is absent','Missing duplicate member','Missing assembled fighter','Registered source IDs differ'])assert.ok(r.issues.some(i=>i.message===expected),expected);
});
