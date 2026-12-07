import test from 'node:test';
import assert from 'node:assert/strict';
import {hullProfile} from '../../../shared/hull-registry.mjs';
import {researchReferences,quoteResearchReference,quoteResearchDraft,quoteResearchStudy,researchStudyOptions,extractUniversalFeatures,featureSignature} from '../valuation/universal-research.mjs';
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
 const d=newDraft('centauri-primus-v3-2e-sf'),m=materialiseDraft(d),before=JSON.stringify(quoteDraft(d));const q=quoteResearchDraft(d);
 assert.equal(q.gameplayApproved,false);assert.equal(JSON.stringify(quoteDraft(d)),before);
 const edit={...d,operations:[{type:'edit-system',id:'sensors',field:'iconValue',value:11}]};
 const e=quoteResearchDraft(edit);console.log('PHASE6_SENSOR '+JSON.stringify(e));assert.equal(e.gameplayApproved,false);
 if(q.status==='recorded-reference'){assert.equal(q.combatPoints,830);assert.equal(e.status,'provisional');assert.ok(Math.abs(e.deltaCP-23.818338426272263)<1e-8);}
 const unsupported={...d,operations:[{type:'edit-hull',field:'extraPower',value:1}]};const x=quoteResearchDraft(unsupported);assert.equal(x.status,'unsupported');assert.equal(x.combatPoints,null);
 assert.equal(quoteResearchReference('unpriced-custom').combatPoints,null);
});

// Independently exported Stage 5 Python fit values (not held-out predictions).
const parity={"accelerator-primus":[682.17363484,684.76464568],"altarian-magnus":[559.16855803,551.30651212],"altarian":[528.50362847,537.72114359],"altaron":[541.98460044,556.28825779],"amar":[435.1018332,443.99473879],"balvarin":[546.94832317,555.87697211],"balvarix":[587.74512242,596.2084423],"centurion":[855.69555163,803.36300215],"covran":[752.02812957,684.39542852],"darkner":[495.52490051,532.32527419],"darmoti":[551.17538564,563.48923789],"decurion":[677.2134907,659.34367786],"elutarian":[538.81911111,528.82450079],"emperors-transport":[652.02593415,659.48260518],"haven":[401.41567963,411.00177591],"kendari-upgraded":[653.45126154,630.99355415],"kutai":[501.75969319,539.38809249],"maximus":[432.78836525,461.18661506],"octurion":[1253.30985258,1164.73224435],"primus-maximus":[885.70765876,903.00947869],"secundus":[812.44216567,822.12168549],"sulust":[526.59813724,553.28026041],"vasachi":[512.20037071,538.23653985],"kendari":[511.8254683,526.09436136],"kendari-1966":[558.91522105,551.78418552],"ventrus":[485.21966987,494.83847782],"ventrus-2007":[527.42870204,538.55267529],"demos":[600.43237027,599.60522992],"ashinta":[821.18332109,820.98258466],"esharan":[815.87776746,824.16860548],"grey-sharlin":[2319.75421617,2211.60063875],"leshath":[1401.15688671,1333.60187266],"letann":[919.22051624,933.27332354],"morshin":[644.56047801,684.8262138],"neshatan":[1705.53653084,1515.99779166],"retlata":[693.87742368,584.86583401],"rogata":[598.18370416,689.28902471],"rolatha":[299.96790893,228.12293961],"rolentha":[833.62383701,932.09363071],"shantavi":[857.4028033,890.87091576],"sharaal":[1300.64522065,1206.87251518],"shargoti":[2757.83173502,2668.87115877],"shaveen-police-leader":[595.24388513,595.43054624],"shaveen":[550.23530611,526.38431834],"tigara":[1041.58895638,1022.18877848],"tigarin":[1454.85166741,1479.4819567],"torotha":[562.87564494,570.88877073],"tradana":[598.09401387,643.35372678],"trolata":[1060.4878485,1058.39795004],"troligan":[828.09198141,811.30792798],"sharlin":[1966.71936956,1979.70793935],"tinashi":[890.81336371,914.43405374],"white-star":[821.02880182,743.18018525],"white-star-command":[830.55413159,749.04365899],"white-star-scout":[684.06313604,720.73199052],"primus":[848.14860821,846.63734021],"vorchan":[433.92179283,428.69991849],"vorchar":[494.77727486,485.42825839],"mograth":[434.33801245,448.7883658],"mogratti":[446.98099769,462.39624126],"narn-gkarith":[598.36497048,572.02943711],"narn-glan":[778.43606621,755.45545323],"narn-gquan":[794.15888654,738.4482849],"narn-gquonth":[770.49879178,773.24900418],"narn-gsten":[643.88705713,636.6235425],"narn-gstor":[780.37614956,793.73168706],"narn-gtal":[953.21932127,865.3596387],"narn-heavy-thentus":[480.2615703,482.01178487],"narn-katan":[507.42853326,559.42796705],"narn-katoc":[479.98335536,513.84219021],"narn-rongoth":[501.3973968,535.68858472],"narn-rothan":[462.35677743,447.11955932],"narn-thentus":[442.720988,448.80461743],"narn-tloth":[565.10342491,578.27017957],"narn-tnarr":[539.01181408,533.80685259],"narn-tnorr":[417.67236208,479.71539337],"narn-trakk":[373.94981156,408.15732062],"narn-trann":[598.43671214,609.00257125],"narn-vakar":[662.62311929,659.17077722],"narn-varloth":[577.6306636,564.45674717],"narn-varnic":[626.23323617,642.37446116]};
test('all reconciled model estimates reproduce Stage 5 Python fit',()=>{
 let count=0,blocked=[];
 for(const row of RESEARCH_REFERENCES){
  const a=quoteResearchReference(row.id,'baseline'),b=quoteResearchReference(row.id,'candidate');
  if(a.status!=='provisional'){blocked.push(row.name);assert.equal(a.combatPoints,null);assert.equal(b.combatPoints,null);const h=hullProfile(row.id);if(h)try{console.log('PHASE6_DRIFT '+JSON.stringify({name:row.name,features:extractUniversalFeatures(h)}))}catch(e){console.log('PHASE6_DRIFT '+JSON.stringify({name:row.name,error:e.message}))}continue;}
  assert.equal(b.status,'provisional');assert.ok(Math.abs(a.combatPoints-parity[row.name][0])<1e-6,row.id+' baseline parity');assert.ok(Math.abs(b.combatPoints-parity[row.name][1])<1e-6,row.id+' candidate parity');count+=2;
 }
 console.log('PHASE6_NUMERIC_PARITY '+JSON.stringify({count,blocked}));
 assert.equal(count,162); assert.deepEqual(blocked,[]);
});

test('three-race study reference anchors and sensor upgrades are independent of production hulls',()=>{
 for(const id of ['centauri-primus-v3-2e-sf','minbari-tinashi-v3-2e-sf','narn-gquan-v3-2e-sf']){
  const h=hullProfile(id),before=JSON.stringify(h),o=researchStudyOptions(id),sensor=o.systems.find(s=>s.field==='iconValue'&&h.scs.systems.find(x=>x.id===s.id).kind==='sensor');
  assert.ok(sensor,id);const anchor=quoteResearchStudy(id);assert.equal(anchor.combatPoints,h.combatPoints);assert.equal(anchor.gameplayApproved,false);
  const q=quoteResearchStudy(id,[{type:'edit-system',id:sensor.id,field:sensor.field,value:sensor.value+1}]);
  assert.equal(q.status,'provisional',JSON.stringify(q));assert.ok(q.deltaCP>0);assert.equal(q.gameplayApproved,false);assert.equal(JSON.stringify(h),before);
 }
});
test('structure edits and engine ratings price only represented changes',()=>{
 const id='centauri-primus-v3-2e-sf',h=hullProfile(id),o=researchStudyOptions(id);
 const s=o.systems.find(x=>x.field==='boxes'),e=o.systems.find(x=>x.field==='iconValue'&&h.scs.systems.find(y=>y.id===x.id).kind==='engine');
 for(const f of [s,e]){const q=quoteResearchStudy(id,[{type:'edit-system',id:f.id,field:f.field,value:f.value+1}]);assert.equal(q.status,'provisional',JSON.stringify(q));assert.ok(q.changedFeatures.length);}
 const d=newDraft(id),edit={...d,operations:[{type:'edit-system',id:s.id,field:s.field,value:s.value+1}]};assert.equal(quoteResearchDraft(edit).status,'provisional');
});
test('weapon removal and replacement account for power, preserve originals and reject foreign or specialist donors',()=>{
 let removal=0,replacement=0;const counts={C:0,M:0,N:0};
 for(const row of RESEARCH_REFERENCES){
  const id=row.id,h=hullProfile(id),before=JSON.stringify(h),o=researchStudyOptions(id);
  for(const m of o.mounts){
   const old=h.weaponMounts.find(x=>x.id===m.id),card=h.weapons.find(w=>w.id===old.weaponId);
   if(!counts[row.race]){
    const q=quoteResearchStudy(id,[{type:'remove-mount',id:m.id}]);
    if(q.status==='provisional'){assert.equal(q.powerDelta,card.powerRequired);assert.equal(q.nominalSparePower,h.extraPower+card.powerRequired);assert.equal(q.gameplayApproved,false);counts[row.race]++;removal++;}
   }
   if(replacement<3)for(const d of o.replacements[m.id]??[]){
    const q=quoteResearchStudy(id,[{type:'replace-mount',id:m.id,donorId:d.donorId,donorMountId:d.mountId}]);if(q.status==='provisional'){const dh=hullProfile(d.donorId),dm=dh.weaponMounts.find(x=>x.id===d.mountId);assert.equal(q.powerDelta,card.powerRequired-dh.weapons.find(w=>w.id===dm.weaponId).powerRequired);assert.equal(q.gameplayApproved,false);replacement++;break;}
   }
   if(counts[row.race]&&replacement>=3)break;
  }
  assert.equal(JSON.stringify(h),before);if(removal===3&&replacement>=3)break;
 }
 assert.equal(removal,3);assert.ok(replacement>=3);
 const h=hullProfile('narn-gquan-v3-2e-sf'),mine=h.weaponMounts.find(m=>m.weaponId==='energy-mine'),conv=researchStudyOptions(h.id).mounts[0];
 assert.equal(quoteResearchStudy(h.id,[{type:'remove-mount',id:mine.id}]).combatPoints,null);
 assert.equal(quoteResearchStudy(h.id,[{type:'replace-mount',id:conv.id,donorId:'centauri-primus-v3-2e-sf',donorMountId:'laser_1'}]).combatPoints,null);
 console.log('PHASE6_STUDIES '+JSON.stringify({removal,replacement,counts}));
});
test('unsupported, forged, duplicate and out-of-range studies fail closed',()=>{
 const id='centauri-primus-v3-2e-sf',s=researchStudyOptions(id).systems.find(x=>x.id==='sensors');
 for(const ops of [[{type:'edit-hull',field:'extraPower',value:8}],[{type:'edit-system',id:s.id,field:s.field,value:40}],[{type:'edit-system',id:s.id,field:s.field,value:11},{type:'edit-system',id:s.id,field:s.field,value:12}],[{type:'add-mount',id:'fake'}]])assert.equal(quoteResearchStudy(id,ops).combatPoints,null);
 assert.equal(quoteResearchStudy('minbari-not-a-reference',[]).combatPoints,null);
});
