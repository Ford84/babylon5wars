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
 const d=newDraft('centauri-primus-v3-2e-sf'),m=materialiseDraft(d),before=JSON.stringify(quoteDraft(d));const q=quoteResearchDraft(d);
 assert.equal(q.gameplayApproved,false);assert.equal(JSON.stringify(quoteDraft(d)),before);
 const edit={...d,operations:[{type:'edit-system',id:'sensors',field:'iconValue',value:11}]};
 const e=quoteResearchDraft(edit);console.log('PHASE6_SENSOR '+JSON.stringify(e));assert.equal(e.gameplayApproved,false);
 if(q.status==='recorded-reference'){assert.equal(q.combatPoints,830);assert.equal(e.status,'provisional');assert.ok(Math.abs(e.deltaCP-23.887903026009024)<1e-8);}
 const unsupported={...d,operations:[{type:'edit-hull',field:'extraPower',value:1}]};const x=quoteResearchDraft(unsupported);assert.equal(x.status,'unsupported');assert.equal(x.combatPoints,null);
 assert.equal(quoteResearchReference('unpriced-custom').combatPoints,null);
});

// Independently exported Stage 5 Python fit values (not held-out predictions).
const parity={"accelerator-primus":[682.138904283,684.904864363],"altarian":[529.103454173,537.919070801],"altarian-magnus":[559.430130557,551.243623817],"altaron":[542.610590373,556.490498876],"amar":[435.561478944,443.548020791],"ashinta":[822.092743159,821.282468814],"balvarin":[547.083389992,556.113996263],"balvarix":[587.838069842,596.342800714],"centurion":[856.336391038,803.407203609],"covran":[753.625037456,684.45613135],"darkner":[496.037999101,531.815028265],"darmoti":[552.653668883,563.349996917],"decurion":[677.141706896,659.002067541],"demos":[601.732567428,599.411324107],"elutarian":[539.325486034,529.033145842],"emperors-transport":[652.707501309,659.711437533],"esharan":[816.45222176,824.289089674],"grey-sharlin":[2317.725968654,2210.592375275],"haven":[402.041951672,410.702398372],"kendari":[512.204382347,526.370044556],"kendari-1966":[559.412295483,552.090565365],"kendari-upgraded":[654.441335086,631.376903429],"kutai":[503.107870156,539.942570995],"leshath":[1401.61670604,1333.659449811],"letann":[919.869136675,933.079036078],"maximus":[433.534661438,461.078343999],"mograth":[429.120340056,448.495463704],"mogratti":[441.744702631,461.555373211],"morshin":[644.745173993,684.800791954],"narn-gkarith":[598.330824304,572.084491845],"narn-glan":[778.122572114,755.314623623],"narn-gquan":[793.781807581,738.352917355],"narn-gquonth":[770.213151966,773.219072834],"narn-gsten":[643.992331561,636.70219029],"narn-gstor":[780.039548474,793.596668743],"narn-gtal":[953.323465444,865.181639243],"narn-heavy-thentus":[480.03756587,481.243084084],"narn-katan":[508.721719784,559.823488407],"narn-katoc":[481.135171737,514.18376319],"narn-rongoth":[502.325214018,535.766513722],"narn-rothan":[463.102014909,447.191819757],"narn-thentus":[442.496268685,448.062667106],"narn-tloth":[564.696714715,578.301215916],"narn-tnarr":[538.545658362,533.842677615],"narn-tnorr":[418.740111402,480.195280598],"narn-trakk":[374.854023377,408.582753796],"narn-trann":[598.133061816,609.064966527],"narn-vakar":[663.539038218,659.160206598],"narn-varloth":[578.534918816,564.611921009],"narn-varnic":[627.18893263,642.517946162],"neshatan":[1703.35708135,1516.186906452],"octurion":[1253.328869575,1164.889250353],"primus":[848.498706127,846.81315807],"primus-maximus":[886.046183227,903.040231349],"retlata":[693.310609285,584.522272765],"rogata":[598.175748435,689.209506067],"rolatha":[300.794366027,228.301018067],"rolentha":[832.812557797,931.784761845],"secundus":[813.519140829,822.312487583],"shantavi":[858.247454564,891.069895138],"sharaal":[1298.977292912,1207.104912741],"shargoti":[2752.29763178,2667.022824808],"sharlin":[1964.88969722,1979.597888203],"shaveen":[551.028966747,526.340086579],"shaveen-police-leader":[596.175128055,595.267687514],"sulust":[526.213535438,552.894512672],"tigara":[1041.376062301,1022.723755398],"tigarin":[1455.028298481,1480.255596495],"tinashi":[891.547954242,914.606465755],"torotha":[563.170606678,571.161079108],"tradana":[598.454496696,643.647186913],"trolata":[1060.354199545,1059.124780781],"troligan":[827.847766528,811.801697415],"vasachi":[512.081239616,537.878930566],"ventrus":[485.526888929,495.144835795],"ventrus-2007":[527.871004769,538.884442314],"vorchan":[429.853436823,428.452862788],"vorchar":[490.250283604,485.601926969],"white-star":[820.896997841,742.75910991],"white-star-command":[830.283404254,748.489823316],"white-star-scout":[684.049223369,720.228773267]};
test('all reconciled model estimates reproduce Stage 5 Python fit',()=>{
 let count=0,blocked=[];
 for(const row of RESEARCH_REFERENCES){
  const a=quoteResearchReference(row.id,'baseline'),b=quoteResearchReference(row.id,'candidate');
  if(a.status!=='provisional'){blocked.push(row.name);assert.equal(a.combatPoints,null);assert.equal(b.combatPoints,null);const h=hullProfile(row.id);if(h)try{console.log('PHASE6_DRIFT '+JSON.stringify({name:row.name,features:extractUniversalFeatures(h)}))}catch(e){console.log('PHASE6_DRIFT '+JSON.stringify({name:row.name,error:e.message}))}continue;}
  assert.equal(b.status,'provisional');assert.ok(Math.abs(a.combatPoints-parity[row.name][0])<1e-6,row.id+' baseline parity');assert.ok(Math.abs(b.combatPoints-parity[row.name][1])<1e-6,row.id+' candidate parity');count+=2;
 }
 console.log('PHASE6_NUMERIC_PARITY '+JSON.stringify({count,blocked}));
 assert.ok(count>=154);
});
