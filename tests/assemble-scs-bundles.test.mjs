import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,readFileSync,mkdirSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
import {assembleShip,assembleFighter,assembleRefits,assemblePreparedBundles} from '../scripts/assemble-scs-bundles.mjs';
import {prepareShip,importShipBatch} from '../scripts/import-ship.mjs';
import {fixturePdf,sha} from './ship-import-fixtures.mjs';
const card={registeredId:'test-laser',status:'candidate',differences:[],printed:{name:'Test Laser',fields:{damage:'1d10'}}};
const catalog={'test-laser':{id:'test-laser',powerRequired:0,firingOptions:[{}]}};
const source={sha256:'a'.repeat(64),page:1,archiveMember:'Ships of the Fleet/test.pdf',revision:'Version 1: 2E/SF'};
const e=value=>({value,printed:'Test printed value '+JSON.stringify(value)});
const mkGroup=(n,kind,section,cells,values)=>({candidateId:'grid-'+n,cells,verified:false,componentIdentification:{kind,verified:false,numericEvidence:{values:Object.fromEntries(Object.entries(values).map(([k,v])=>[k,e(v)])),unresolved:[]}},sectionIdentification:{candidateId:'grid-'+n,sectionCandidate:section,verified:false}});
const chart=rows=>({rows,method:'positioned-text'});
const direct=(chart,section,rolls,label,ids)=>({chart,rolls,label,status:'candidate',candidateIds:ids,candidateIdsBySection:{[section]:ids},unresolvedCandidateIds:[]});
function shipDraft(s=source){
 const groups=[mkGroup(1,'weapon','forward',[[100,100,106,106],[106,100,112,106],[100,106,106,112]],{armour:0,powerRequired:0}),mkGroup(2,'sensor','primary',[[200,200,206,206]],{armour:3,iconValue:10,powerRequired:4}),mkGroup(3,'hangar','primary',[[210,200,216,206]],{armour:2,iconValue:1})];
 return {status:'unreviewed-draft',record:{schemaVersion:2,source:s,selectable:false,automaticCombatReady:false,combatPoints:350,extraPower:0,hangar:{fighters:0,shuttles:1}},fieldEvidence:{combatPoints:e(350),extraPower:e(0),'hangar.fighters':e(0),'hangar.shuttles':e(1)},
  positionedText:[{text:'Synthetic Test Cruiser',rect:[220,35,450,60]},{text:'Version 1: 2E/SF',rect:[220,25,300,32]}],systemCandidates:groups,
  weaponMountCandidates:[{componentCandidateId:'grid-1',mountNumber:1,cells:groups[0].cells,sectionCandidate:'forward',weaponCardCandidate:card,arcCandidate:{start:0,end:0,coverageDegrees:360,method:'shaded-seven-hex-vector',verified:false},reviewRequired:[]}],
  printedHitCharts:{forward:chart([[1,10,'Test Laser'],[11,20,'PRIMARY Hit']]),primary:chart([[1,10,'Sensors'],[11,20,'Hangar']])},
  structuralSectionEvidence:{hitLocationCandidates:[direct('forward','forward',[1,10],'Test Laser',['grid-1']),{chart:'forward',rolls:[11,20],label:'PRIMARY Hit',redirectCandidate:'primary',status:'redirect-review'},direct('primary','primary',[1,10],'Sensors',['grid-2']),direct('primary','primary',[11,20],'Hangar',['grid-3'])]},
  smallCraftTrackCandidates:[{kind:'shuttle',cells:[[300,300,306,306],[306,300,312,306]],verified:false}],reviewRequired:['Review the source']};
}
function fighterDraft(s=source){
 const tracks=[];
 for(let flight=1;flight<=2;flight++)for(let fighter=1;fighter<=2;fighter++){const x=30+fighter*40,y=100+flight*40;tracks.push({flight,fighter,damageCells:[[x,y,x+6,y+6]],dropoutCell:[x,y+7,x+6,y+13],destroyedCell:[x,y+14,x+6,y+20],verified:false});}
 return {status:'unreviewed-fighter-draft',source:s,selectable:false,automaticCombatReady:false,layout:{rect:[0,0,612,792],rotation:0},fighterEvidence:{fieldEvidence:{class:e('Medium Fighters'),combatPoints:e(42),freeThrust:e(12),serviceYear:e(2202),'defence.forward':e(7),'defence.aft':e(7)},conflictingFields:{},armourCandidates:[{values:{forward:e(3),aft:e(2),port:e(3),starboard:e(3)}}],fighterTracks:tracks,printedFlights:[{number:1,fighters:[1,2],complete:true},{number:2,fighters:[1,2],complete:true}],trackCoverage:{printedCraftLabels:4,unmatchedDropoutLabels:0,unassignedLabels:[]},weaponCardCandidates:[{name:'Test Fighter Gun',arcDiagramCandidateIndex:0}],fighterArcDiagrams:[{hexes:[{shaded:true}]}],flightLevelCombat:[{relative:'5 or more above',fraction:'0'}],positionedText:[{text:'Synthetic Fighter',rect:[220,35,450,60]},{text:'Version 1: 2E/SF',rect:[220,25,300,32]}]}};
}
test('ship assembly links physical systems, zero armour and power, exact arcs and d20 rows without certifying the source',()=>{
 const a=assembleShip(shipDraft(),{catalog}),r=a.candidate;
 assert.equal(r.name,'Synthetic Test Cruiser');assert.equal(r.combatPoints,350);assert.equal(r.extraPower,0);
 assert.equal(r.sensorStrength,10);assert.equal(r.hangarRate,1);assert.equal(r.shuttles,1);assert.deepEqual(r.fighterComplement,[]);
 assert.equal(r.scs.systems[0].armour,0);assert.deepEqual(r.scs.systems[0].rows,[2,1]);assert.equal(r.scs.systems[0].verified,false);
 assert.equal(r.weaponMounts[0].arc.verified,false);assert.equal(r.weaponMounts[0].arc.coverageDegrees,360);
 assert.deepEqual(r.weapons,[{id:'test-laser',mounts:1}]);assert.equal(r.weaponMounts[0].id,'grid-1');
 assert.deepEqual(r.hitCharts.forward,[[1,10,'candidate_forward_1_10'],[11,20,'primary']]);
 assert.deepEqual(r.hitLocationOverrides.primary.candidate_primary_1_10,['grid-2']);
 assert.equal(r.damageDiagram.totalBoxes,5);assert.equal(r.damageDiagram.verifiedIndividualBoxes,false);
 assert.equal(r.smallCraftDamageTracks.ordinaryShuttles[0].length,2);
 assert.equal(a.registrationAllowed,false);assert.equal(r.selectable,false);assert.equal(r.automaticCombatReady,false);
 assert.equal(a.schemaValidation.valid,false);assert.ok(a.missingRequired.includes('id'));assert.ok(a.missingRequired.includes('turnCost'));assert.ok(!Object.hasOwn(r,'faction'));
 assert.ok(a.blockers.some(b=>b.code==='source-review'));assert.throws(()=>prepareShip(r,[]),/schema/i);
});
test('ambiguous fields, overlapping cells, duplicate mounts and incomplete charts never become resolved candidates',()=>{
 let d=shipDraft();d.record.combatPoints=999;d.systemCandidates.push(mkGroup(4,'reactor','primary',[[100,100,106,106]],{armour:4}));
 let a=assembleShip(d,{catalog});assert.equal(a.candidate.combatPoints,undefined);assert.equal(a.candidate.weaponMounts.length,0);
 assert.ok(a.blockers.some(b=>b.code==='duplicate-cell'));assert.ok(!a.candidate.scs.systems.some(s=>s.id==='grid-1'||s.id==='grid-4'));
 d=shipDraft();d.weaponMountCandidates.push({...d.weaponMountCandidates[0]});
 a=assembleShip(d,{catalog});assert.equal(a.candidate.weaponMounts.length,0);
 d=shipDraft();d.systemCandidates[0].componentIdentification.numericEvidence.values.powerRequired=e(1);
 a=assembleShip(d,{catalog});assert.equal(a.candidate.weaponMounts.length,0);assert.ok(a.blockers.some(b=>b.code==='weapon-power'));
 d=shipDraft();d.structuralSectionEvidence.hitLocationCandidates[0].candidateIdsBySection.forward=['grid-2'];
 a=assembleShip(d,{catalog});assert.equal(a.candidate.hitCharts.forward,undefined);
 d=shipDraft();d.systemCandidates.push({candidateId:'grid-4',cells:[[400,400,406,406]],componentIdentification:null});
 a=assembleShip(d,{catalog});assert.equal(a.candidate.sensorStrength,undefined);assert.equal(a.candidate.hangarRate,undefined);
 assert.deepEqual(a.unresolvedComponentIds,['grid-4']);
});
test('shared side chart retains distinct physical system mappings',()=>{
 const d=shipDraft();
 d.systemCandidates.push(mkGroup(4,'structure','port',[[50,150,56,156]],{armour:2}),mkGroup(5,'structure','starboard',[[450,150,456,156]],{armour:2}));
 d.printedHitCharts.side=chart([[1,20,'Side Structure']]);
 d.structuralSectionEvidence.hitLocationCandidates.push({chart:'side',rolls:[1,20],label:'Side Structure',status:'candidate',candidateIdsBySection:{port:['grid-4'],starboard:['grid-5']},unresolvedCandidateIds:[]});
 const a=assembleShip(d,{catalog});
 assert.deepEqual(a.candidate.hitLocationOverrides.port.candidate_port_1_20,['grid-4']);
 assert.deepEqual(a.candidate.hitLocationOverrides.starboard.candidate_starboard_1_20,['grid-5']);
});
test('fighter assembly derives flight size only from complete and internally consistent tracks',()=>{
 const d=fighterDraft(),a=assembleFighter(d),r=a.candidate;
 assert.equal(r.fighterCount,2);assert.equal(r.flightsPerPrintedSheet,2);assert.equal(r.structureBoxes,1);assert.equal(r.fullFlightCombatPoints,84);
 assert.deepEqual(r.armour,{forward:3,aft:2,port:3,starboard:3});assert.equal(a.coverage.damageCells,4);assert.equal(a.registrationAllowed,false);
 assert.equal(r.source.revision,'Version 1: 2E/SF');
 d.fighterEvidence.printedFlights[0].fighters=[1,3];
 assert.equal(assembleFighter(d).candidate.fighterCount,undefined);
 d.fighterEvidence.fighterTracks[0].destroyedCell=d.fighterEvidence.fighterTracks[0].damageCells[0];
 assert.equal(assembleFighter(d).candidate.structureBoxes,undefined);
});
test('refit assembly retains printed dependencies and distinct year-column evidence without copying base records',()=>{
 const history={reviewRequired:true,baseIsolationComplete:false,panels:[{title:'1985 Refit',year:1985,bounded:true,includesYears:[],pointValue:320},{title:'2005 Refit',year:2005,bounded:false,includesYears:[1985,1995],pointValue:340}],ratingTables:[{years:[1900,1985,2005],rows:[{kind:'armour',label:'Retro Thrust',valuesByYear:{1900:e(3),1985:e(4),2005:e(5)}}]}],conditionalServiceNotes:[{year:2005,relation:'after'}]};
 const r=assembleRefits(history,source,{registeredIds:['existing-hull']});
 assert.equal(r.configurations.length,3);assert.deepEqual(r.configurations[1].dependencyCandidates,[{year:1985,candidateIds:['refit-panel-1']},{year:1995,candidateIds:[]}]);
 assert.equal(r.configurations[1].matchingYearRatingEvidence[0].evidence.value,5);
 assert.ok(r.configurations[1].blockers.some(b=>b.code==='historical-isolation'));assert.ok(r.configurations[1].blockers.some(b=>b.code==='refit-dependency'));
 assert.equal(r.configurations[2].printedYear,1900);assert.equal(r.configurations[2].kind,'historical-rating-column');
 assert.ok(r.configurations.every(c=>c.registrationAllowed===false&&!Object.hasOwn(c,'servicePeriod')&&!Object.hasOwn(c,'candidate')));
});
const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 612 792"><text x="10" y="20">Synthetic</text></svg>';
const json=(p,v)=>writeFileSync(p,JSON.stringify(v));
function prepared(root,{tamper=false}={}){
 const pdf=fixturePdf('assembly-test'),digest=sha(pdf),folder=resolve(root,digest),s={...source,sha256:digest};
 mkdirSync(folder);writeFileSync(resolve(folder,'source.pdf'),tamper?Buffer.concat([pdf,Buffer.from('changed')]):pdf);
 const d=shipDraft(s);d.historicalRefitEvidence={reviewRequired:true,baseIsolationComplete:true,panels:[{title:'2005 Refit',year:2005,bounded:true,pointValue:400}]};
 json(resolve(folder,'ship-draft.json'),d);writeFileSync(resolve(folder,'draft-schematic.svg'),svg);writeFileSync(resolve(folder,'draft-live.svg'),svg);
 const ff=resolve(folder,'fighter-page-2');mkdirSync(ff);json(resolve(ff,'fighter-draft.json'),fighterDraft({...s,page:2}));writeFileSync(resolve(ff,'draft-schematic.svg'),svg);
 json(resolve(folder,'layout-review.json'),{status:'layout-review',sha256:digest,pages:[{},{}],reason:'Nonstandard pages'});
 json(resolve(root,'preparation-report.json'),{status:'drafts-only',drafts:[{sha256:digest,file:'fixture.pdf'}],fighterDrafts:[{sha256:digest,file:'fixture.pdf',page:2}],historicalRefitReview:[{sha256:digest,file:'fixture.pdf',registeredIds:[]}],layoutReview:[{sha256:digest,file:'fixture.pdf'}]});
 return {pdf,digest,folder,ff};
}
test('assembly binds every candidate to the original bytes, preserves artifacts and is not a registration path',async()=>{
 const root=mkdtempSync(resolve(tmpdir(),'b5w-assembly-'));
 try{
  const {folder,ff,pdf,digest}=prepared(root),r=assemblePreparedBundles(root,{catalog});
  assert.deepEqual(r.errors,[]);assert.equal(r.totals.ships,1);assert.equal(r.totals.fighters,1);assert.equal(r.totals.historicalConfigurations,1);assert.equal(r.totals.layoutSources,1);assert.equal(r.totals.registrationAllowed,0);
  const a=JSON.parse(readFileSync(resolve(folder,'bundle-candidate.json'),'utf8'));
  assert.equal(a.artifacts.source.sha256,digest);assert.equal(a.artifacts['draft-live.svg'].sha256,sha(Buffer.from(svg)));
  assert.deepEqual(readFileSync(resolve(folder,'source.pdf')),pdf);
  for(const dir of [folder,ff])for(const name of ['ship.json','source-review.json'])assert.equal(existsSync(resolve(dir,name)),false);
  assert.deepEqual(assemblePreparedBundles(root,{catalog}),r);
  await assert.rejects(importShipBatch(root),/No ship bundles found/);
  const before=readFileSync(resolve(folder,'bundle-candidate.json'));
  const d=shipDraft({...source,sha256:digest});d.record.combatPoints=999;json(resolve(folder,'ship-draft.json'),d);
  assert.throws(()=>assemblePreparedBundles(root,{catalog}),/Refusing to overwrite existing candidate/);
  assert.deepEqual(readFileSync(resolve(folder,'bundle-candidate.json')),before);
 }finally{rmSync(root,{recursive:true,force:true});}
});
test('changed original PDF blocks all candidate types',()=>{
 const root=mkdtempSync(resolve(tmpdir(),'b5w-assembly-tamper-'));
 try{const {folder,ff}=prepared(root,{tamper:true}),r=assemblePreparedBundles(root,{catalog});assert.equal(r.errors.length,4);assert.ok(r.errors.every(e=>/differs from preparation digest/.test(e.reason)));assert.equal(r.totals.ships,0);assert.equal(r.totals.fighters,0);assert.equal(existsSync(resolve(folder,'bundle-candidate.json')),false);assert.equal(existsSync(resolve(ff,'fighter-bundle-candidate.json')),false);}
 finally{rmSync(root,{recursive:true,force:true});}
});
test('already registered source can produce historical review without a new base ship candidate',()=>{
 const root=mkdtempSync(resolve(tmpdir(),'b5w-refit-assembly-'));
 try{const pdf=fixturePdf('existing-refit'),digest=sha(pdf),folder=resolve(root,digest);mkdirSync(folder);writeFileSync(resolve(folder,'source.pdf'),pdf);
  json(resolve(folder,'refit-review.json'),{status:'refit-review',sha256:digest,registeredIds:['existing'],historicalRefitEvidence:{panels:[{title:'2005 Refit',year:2005,bounded:true}]}});
  json(resolve(root,'preparation-report.json'),{status:'drafts-only',registered:[{sha256:digest}],historicalRefitReview:[{sha256:digest,file:'original.pdf',registeredIds:['existing']}]});
  const r=assemblePreparedBundles(root,{catalog});assert.deepEqual(r.errors,[]);assert.equal(r.totals.ships,0);assert.equal(r.totals.historicalConfigurations,1);assert.equal(r.totals.registeredBaseSources,1);
  assert.equal(existsSync(resolve(folder,'bundle-candidate.json')),false);
  const a=JSON.parse(readFileSync(resolve(folder,'refit-bundle-candidates.json'),'utf8'));assert.deepEqual(a.base,{registeredIds:['existing'],baseCandidate:null});assert.equal(a.registrationAllowed,false);
 }finally{rmSync(root,{recursive:true,force:true});}
});
