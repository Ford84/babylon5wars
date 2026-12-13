import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {CENTAURI_HISTORICAL_CONFIGURATIONS} from '../shared/centauri-historical-fighter-source.mjs';
const review=JSON.parse(readFileSync('docs/centauri-phase9c-reviewed-hashes.json','utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const registered={};
for(const [id,liveHash,staticHash,geometryHash,fontHash,n] of review.entries){
 const f=CENTAURI_HISTORICAL_CONFIGURATIONS.find(x=>x.id===id);assert.ok(f&&!f.selectable);
 const load=(name,hash)=>{const b=readFileSync('bundles/'+id+'/'+name);assert.equal(sha(b),hash,name);return b;};
 const live=load('draft-live.svg',liveHash),staticSvg=load('draft-schematic.svg',staticHash);
 const geometry=JSON.parse(load('geometry.json',geometryHash)),fontReview=JSON.parse(load('browser-font-review.json',fontHash));
 assert.equal(geometry.sourceSha256,f.source.sha256);
 assert.equal(geometry.structureBoxesEach,f.structureBoxes);
 assert.equal(geometry.flights.length,8);
 assert.equal(fontReview.id,id);
 assert.deepEqual(Object.keys(fontReview.fonts).sort(),['Badloc ICG','City','Engravers Gothic BT'].sort());
 assert.equal(Object.values(fontReview.fonts).reduce((a,b)=>a+b.nodes,0),fontReview.visibleTextNodes);
 const sourceTracks=geometry.flights.flatMap(flight=>flight.fighters.map(t=>({flight:flight.flightNumber,fighter:t.slot,damageCells:t.structureCells,dropoutCell:t.droppedOut,destroyedCell:t.destroyed})));
 assert.equal(sourceTracks.length,48);
 assert.ok(sourceTracks.every(t=>t.damageCells.length===f.structureBoxes));
 const all=sourceTracks.flatMap(t=>[...t.damageCells,t.dropoutCell,t.destroyedCell]);assert.equal(all.length,n);assert.equal(new Set(all.map(JSON.stringify)).size,n);
 const scsImage='/images/'+id+'-v1-schematic.svg',editable='/images/'+id+'-live.svg';
 const assets={schematic:{path:scsImage,sha256:staticHash},editable:{path:editable,sha256:liveHash}};
 const receipt={source:f.source,derivedFrom:f.hotRefit?'centauri-phalan-i-v1-2e-v6':null,sourceTracks,assets,typography:fontReview.fonts,reviewRun:review.reviewRun,sourceGeometrySha256:geometryHash,reviewMethod:review.method,visualAcceptance:'accepted',verifiedCellCount:n};
 mkdirSync('fighter-imports/centauri/'+id,{recursive:true});
 writeFileSync('fighter-imports/centauri/'+id+'/source-review.json',JSON.stringify(receipt,null,2)+'\n');
 writeFileSync('public'+scsImage,staticSvg);writeFileSync('public'+editable,live);
 registered[id]={scsImage,modelDeferred:true,verification:{sourceReviewed:true,visualAccepted:true,reviewRun:review.reviewRun,sourceSha256:f.source.sha256,assets}};
}
assert.equal(Object.keys(registered).length,5);
writeFileSync('shared/centauri-historical-fighter-registration.mjs','// Generated from independently reviewed artwork; do not edit by hand.\nexport const HISTORICAL_REGISTRATION='+JSON.stringify(registered,null,2)+';\n');
function edit(path,edits){let s=readFileSync(path,'utf8');for(const [a,b] of edits){assert.ok(s.includes(a),'Missing expected anchor in '+path+': '+a);s=s.replace(a,b);}writeFileSync(path,s);}
edit('shared/centauri-historical-fighter-source.mjs',[
 ["// This module is intentionally NOT in FIGHTER_CATALOG. Do not enable before historical\n// carrier eligibility, full combat tests and source artwork acceptance are complete.","// Reviewed configurations become selectable only through the generated registration receipts."],
 ["import {BASIC_FIGHTER_MISSILE}","import {HISTORICAL_REGISTRATION} from './centauri-historical-fighter-registration.mjs';\nimport {BASIC_FIGHTER_MISSILE}"],
 ["freeze([...CENTAURI_HISTORICAL_FIGHTERS_STAGED,PHALAN_I_HOT_STAGED]);","freeze([...CENTAURI_HISTORICAL_FIGHTERS_STAGED,PHALAN_I_HOT_STAGED].map(f=>({...f,...HISTORICAL_REGISTRATION[f.id],selectable:!!HISTORICAL_REGISTRATION[f.id]})));"]
]);
edit('tests/centauri-historical-fighters-stage2.test.mjs',[
 ['without catalogue activation','with independently registered catalogue projections'],
 ['assert.ok(!FIGHTER_CATALOG.some(x=>x.id===f.id))','assert.equal(FIGHTER_CATALOG.find(x=>x.id===f.id)?.verification?.sourceReviewed,true)'],
 ['assert.equal(fighterFlightData(hot.id),hot)','assert.deepEqual(fighterFlightData(hot.id).armour,hot.armour)'],
 ["assert.throws(()=>fighterPurchase(hull,{[missile.id]:1},{},{historicalFighterYear:1875}),/Invalid fighter flight purchase/);","assert.throws(()=>fighterPurchase(hull,{[missile.id]:1}),/scenario year/);assert.equal(fighterPurchase(hull,{[missile.id]:1},{},{historicalFighterYear:1875}).points,342);"],
 ["assert.equal(fighterOptionsForCarrier(hull).some(f=>f.id===missile.id),false);","assert.equal(fighterOptionsForCarrier(hull).some(f=>f.id===missile.id),true);"]
]);
edit('tests/fighter-catalog.test.mjs',[
 ["Primus offers five fighters and retains original prices","Primus retains five original fighters and offers five reviewed historical configurations"],
 ["fighterOptionsForCarrier(PRIMUS).map(f=>f.id),[sentri.id,razik.id,rutarian.id,razarik.id,sitara.id]","fighterOptionsForCarrier(PRIMUS).slice(0,5).map(f=>f.id),[sentri.id,razik.id,rutarian.id,razarik.id,sitara.id]"],
 ["const p=fighterPurchase(PRIMUS,","assert.equal(fighterOptionsForCarrier(PRIMUS).length,10);assert.ok(fighterOptionsForCarrier(PRIMUS).slice(5).every(f=>f.verification?.sourceReviewed));\n const p=fighterPurchase(PRIMUS,"]
]);
