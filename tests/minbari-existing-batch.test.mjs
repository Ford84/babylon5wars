import {DEPLOYMENT_FAMILIES,reviewedVariantFamily} from '../shared/deployment-families.mjs';
import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';import {hullProfile,HULL_PROFILES} from '../shared/hull-registry.mjs';
import {getBuiltinShip} from '../shared/ship-catalog.mjs';import {bundleDifferences} from '../scripts/audit-ship-bundles.mjs';
import {shipCapabilityReport} from '../scripts/ship-capability-report.mjs';
import {damageSystemCandidates} from '../shared/vorchan-damage.mjs';import {hullModel,SHOWCASE_MODELS,fighterModel} from '../shared/ship-assets.mjs';
import {showcaseSheet} from '../shared/showcase-sheets.mjs';import {validateShipRecord} from '../shared/ship-validation.mjs';
import {newFighterFlight} from '../shared/centauri-combat-data.mjs';import {fighterFlightData,fighterOptionsForCarrier} from '../shared/fighter-catalog.mjs';
import {fighterPurchase,fleetDeploymentLimits,validateFleet} from '../shared/fleet-setup.mjs';
const cases=[["minbari-ashinta-v2-2e-sf",28,474,13,32],["minbari-grey-sharlin-v2-2e-sf",43,943,25,64],["minbari-neshatan-v2-2e-sf",31,743,15,32],["minbari-sharaal-v2-2e-sf",38,820,20,64],["minbari-rolentha-v2-2e-sf2",28,440,13,32],["minbari-tradana-v1-2e-s3",20,257,9,32],["minbari-tigarin-v4-2e-v4",35,683,20,32],["minbari-trolata-v4-2e-v4",31,560,16,32]];
const accepted=new Set(["minbari-ashinta-v2-2e-sf","minbari-grey-sharlin-v2-2e-sf","minbari-neshatan-v2-2e-sf","minbari-sharaal-v2-2e-sf","minbari-tigarin-v4-2e-v4","minbari-rolentha-v2-2e-sf2","minbari-tradana-v1-2e-s3","minbari-trolata-v4-2e-v4"]);
for(const [id,systems,boxes,mounts,flyers] of cases)test('Prepared original Minbari data and SCS '+id,()=>{
 const raw=JSON.parse(readFileSync(new URL('../ship-imports/'+id+'/ship.json',import.meta.url),'utf8')),h=hullProfile(id);
 assert.ok(h);assert.equal(getBuiltinShip(id),h);assert.equal(h.selectable,accepted.has(id));assert.equal(h.automaticCombatReady,accepted.has(id));assert.deepEqual(bundleDifferences(raw,h),[]);
 assert.equal(h.scs.systems.length,systems);assert.equal(h.damageDiagram.totalBoxes,boxes);assert.equal(h.weaponMounts.length,mounts);assert.equal(h.damageDiagram.combatFlyerBoxes,flyers);
 assert.equal(validateShipRecord(h).valid,true);const report=shipCapabilityReport(raw,{existing:HULL_PROFILES});assert.equal(report.counts.unsupported,0,JSON.stringify(report.activation.blockers));
 for(const [section,chart] of Object.entries(h.hitCharts))for(const [, ,token] of chart)if(token!=='primary')assert.ok(damageSystemCandidates(token,section,id).length,section+' '+token);
 for(const url of [h.scsImage,h.scsImage.replace(/-v\d+-schematic\.svg$/,'-live.svg')]){assert.ok(existsSync(new URL('../public'+url,import.meta.url)),url);assert.ok(readFileSync(new URL('../public'+url,import.meta.url),'utf8').includes(raw.source.sha256));}
 const asset=({'minbari-ashinta-v2-2e-sf':'tinashi','minbari-grey-sharlin-v2-2e-sf':'sharlin','minbari-sharaal-v2-2e-sf':'sharlin','minbari-neshatan-v2-2e-sf':'neshatan','minbari-rolentha-v2-2e-sf2':'morshin-tall-fins','minbari-tradana-v1-2e-s3':'tradana','minbari-tigarin-v4-2e-v4':'tigara','minbari-trolata-v4-2e-v4':'neshatan'})[id];assert.ok(asset);assert.notEqual(h.modelDeferred,true);assert.equal(hullModel(id).url,'/models/ships/minbari-'+asset+'-textured.glb.gz');assert.equal(hullModel(id).format,'glb-gzip');assert.ok(existsSync(new URL('../public'+hullModel(id).url,import.meta.url)));const model=SHOWCASE_MODELS.find(x=>x.id===id);assert.ok(model);assert.equal(showcaseSheet(model).url,h.scsImage);
});
test('Minbari service changes, shared structure, source variants and printed numbering discrepancy are retained',()=>{
 const tug=hullProfile(cases[4][0]),frigate=hullProfile(cases[5][0]),trolata=hullProfile(cases[7][0]),grey=hullProfile(cases[1][0]);
 assert.equal(tug.combatPoints,800);assert.equal(frigate.combatPoints,575);
 for(const h of [tug,frigate]){assert.equal(h.deployment,'Rare');assert.ok(h.scs.systems.find(s=>s.kind==='jammer'));assert.ok(h.hitCharts.primary.some(r=>r[2]==='jammer'));}
 assert.equal(frigate.atmosphericCapable,true);assert.equal(frigate.scs.systems.filter(s=>s.kind==='structure').length,1);
 assert.equal(grey.uniqueVessel,true);assert.equal(grey.hangar.fighters,24);
 assert.ok(trolata.specialNotes.some(x=>x.includes('duplicate printed mount numbers')));
});
test('Tishat FCS is a separate selectable source-backed fighter record, with existing linked Fusion weapon',()=>{
 const id='minbari-tishat-v2-2e-sf',f=fighterFlightData(id),carrier=hullProfile('minbari-sharlin-v3-2e-sf');
 assert.equal(f.selectable,true);assert.equal(f.modelDeferred,false);assert.equal(f.combatPoints,85);assert.equal(f.fullFlightCombatPoints,510);assert.equal(f.structureBoxes,9);assert.equal(f.weapon.guns,2);assert.equal(f.weapon.damage,'1d6+4');assert.equal(f.weapon.linked,true);assert.deepEqual(f.specialRules,{graviticDrive:true,jammer:true});assert.equal(newFighterFlight(id).fighters.length,6);
 assert.equal(fighterModel(id).url,'/models/fighters/minbari-tishat-textured.glb.gz');assert.equal(showcaseSheet({id,label:f.name}).url,f.scsImage);
 assert.ok(fighterOptionsForCarrier(carrier).some(x=>x.id===id));const p=fighterPurchase(carrier,{[id]:1});assert.equal(p.points,510);assert.equal(p.count,6);assert.equal(p.flights[0].flightType,id);assert.throws(()=>fighterPurchase(carrier,{[id]:5}));assert.throws(()=>fighterPurchase(hullProfile('minbari-ashinta-v2-2e-sf'),{[id]:1}));
});

test('Tigarin aft laser armour matches the original V4 SCS',()=>{const h=hullProfile('minbari-tigarin-v4-2e-v4');for(const n of [5,6]){assert.equal(h.weaponMounts.find(m=>m.id==='nl_'+n).armour,3);assert.equal(h.scs.systems.find(m=>m.id==='nl_'+n).armour,3);}});
test('Neshatan limited deployment applies to the entire fleet',()=>{const members=[{user_id:'p1'}],n='minbari-neshatan-v2-2e-sf',sh='minbari-sharlin-v3-2e-sf',entries=ids=>ids.map(catalogId=>({ownerId:'p1',catalogId}));assert.equal(fleetDeploymentLimits(entries([n,sh,sh]),members),true);assert.throws(()=>fleetDeploymentLimits(entries([n,n,sh]),members),/Limited Deployment/);});

test('All eight accepted Minbari hulls are available in public fleet validation',()=>{const members=[{user_id:'p1'},{user_id:'p2'}],opponent='minbari-sharlin-v3-2e-sf',entries=id=>[{ownerId:'p1',catalogId:id,q:4,r:4,facing:1,speed:0,fighterFlights:{}},{ownerId:'p2',catalogId:opponent,q:7,r:4,facing:4,speed:0,fighterFlights:{}}];for(const [id] of cases){if(accepted.has(id))assert.equal(validateFleet(entries(id),members,'standard','free').length,2);else assert.throws(()=>validateFleet(entries(id),members,'standard','free'),/verified ship/);}});
test('Grey Sharlin is unique across both fleets',()=>{const id='minbari-grey-sharlin-v2-2e-sf',members=[{user_id:'p1'},{user_id:'p2'}],entries=members.map((m,i)=>({ownerId:m.user_id,catalogId:id,q:4+i*3,r:4,facing:1,speed:0,fighterFlights:{}}));assert.throws(()=>validateFleet(entries,members,'standard','free'),/Unique vessel/);});

test('Source-backed deployment families preserve exact reviewed identities before and after parent registration',()=>{for(const f of DEPLOYMENT_FAMILIES){const child=hullProfile(f.child),parent=hullProfile(f.id);if(parent){assert.equal(getBuiltinShip(f.id),parent);assert.equal(parent.id,f.id);assert.equal(parent.faction,f.faction);assert.equal(parent.source.sha256,f.hash);assert.equal(parent.source.archiveMember,f.member);assert.equal(parent.serviceYear,f.serviceYear);assert.equal(parent.combatPoints,f.points);}else assert.equal(getBuiltinShip(f.id),null);assert.equal(reviewedVariantFamily(child),f);assert.equal(reviewedVariantFamily({...child,id:'unreviewed-variant'}),null);assert.equal(reviewedVariantFamily({...child,source:{...child.source,sha256:'0'.repeat(64)}}),null);assert.equal(reviewedVariantFamily({...child,deployment:'Common'}),null);const raw=JSON.parse(readFileSync(new URL('../ship-imports/'+f.child+'/ship.json',import.meta.url),'utf8'));assert.deepEqual(shipCapabilityReport(raw,{existing:HULL_PROFILES}).activation.blockers,[]);const members=[{user_id:'p1'}],entries=n=>Array.from({length:n},()=>({ownerId:'p1',catalogId:f.child}));assert.equal(fleetDeploymentLimits(entries(1),members),true);assert.throws(()=>fleetDeploymentLimits(entries(2),members),/variant deployment limit/i);const familyEntries=(parents,children)=>[...Array.from({length:parents},()=>({ownerId:'p1',catalogId:f.id})),...entries(children)];const lookup=id=>id===f.id?(parent??{id:f.id,name:f.name,faction:f.faction}):getBuiltinShip(id);const n=f.deployment==='Rare'?9:3;assert.equal(fleetDeploymentLimits(familyEntries(n-1,1),members,lookup),true);assert.throws(()=>fleetDeploymentLimits(familyEntries(n-2,2),members,lookup),/variant deployment limit/i);assert.equal(fleetDeploymentLimits(familyEntries(n-1,2),members,lookup),true);}});

test('Original Trolata hangar launches or recovers one craft per turn while storing two flyers',()=>{const h=hullProfile('minbari-trolata-v4-2e-v4');assert.equal(h.hangarRate,1);assert.equal(h.scs.systems.find(x=>x.id==='hangar').iconValue,1);assert.equal(h.hangar.flyers,2);});


test('Rolentha uses the tall-fin alternate, retaining the Morshin carrier and Rolatha freighter models and their own sheets',()=>{
 const tug=hullModel('minbari-rolentha-v2-2e-sf2'),carrier=hullModel('minbari-morshin-v2-2e-sf'),freighter=hullModel('minbari-rolatha-v1-2e-rp2');
 assert.ok(freighter);assert.equal(SHOWCASE_MODELS.filter(m=>m.id===freighter.id).length,1);assert.ok(!SHOWCASE_MODELS.some(m=>m.id==='minbari-rolatha'),'Prepared model-only entry must be superseded by the registered hull');
 assert.equal(tug.url,'/models/ships/minbari-morshin-tall-fins-textured.glb.gz');
 assert.equal(carrier.url,'/models/ships/minbari-morshin-textured.glb.gz');
 assert.equal(freighter.url,'/models/ships/minbari-rolatha-textured.glb.gz');
 assert.equal(new Set([tug.url,carrier.url,freighter.url]).size,3);
 assert.equal(SHOWCASE_MODELS.find(m=>m.id===tug.id).url,tug.url);
 assert.equal(showcaseSheet(tug).url,'/images/rolentha-v2-schematic.svg');
 assert.equal(showcaseSheet(freighter).url,'/images/rolotha-v1-schematic.svg');
 assert.equal(tug.mapSize,5.25);assert.equal(tug.previewSize,10.5);
 assert.deepEqual(tug.mapRotation,[0,0,0]);assert.deepEqual(tug.previewRotation,[0,0,0]);
});
