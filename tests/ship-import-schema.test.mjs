import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateShipSchema,validateImportVersion} from '../scripts/ship-import-schema.mjs';
import {prepareShip} from '../scripts/import-ship.mjs';
const source=slug=>JSON.parse(readFileSync(new URL('../ship-imports/'+slug+'/ship.json',import.meta.url),'utf8'));
const v2=slug=>({...source(slug),schemaVersion:2});
test('v2 accepts reviewed source shapes and rejects missing fields and misspellings',()=>{
 for(const slug of ['centurion','maximus','white-star','white-star-command','decurion']){
  const h=v2(slug),result=validateShipSchema(h);assert.equal(result.valid,true,slug+': '+JSON.stringify(result.issues));
 }
 const h=v2('centurion');delete h.engineEfficiency;h.sensorrStrength=12;
 const r=validateShipSchema(h);assert.equal(r.valid,false);assert.ok(r.issues.some(i=>i.path==='ship.engineEfficiency'));assert.ok(r.issues.some(i=>i.path==='ship.sensorrStrength'));
 assert.equal(validateShipSchema({...v2('centurion'),selectable:true}).valid,false);
 assert.equal(validateShipSchema({...v2('centurion'),weapons:[{id:'battle-laser',mounts:3,damageDice:'4d10'}]}).valid,false);
});
test('blank template cannot be imported and unversioned archives remain compatible',()=>{
 const template=JSON.parse(readFileSync(new URL('../ship-imports/ship.template.json',import.meta.url),'utf8'));
 assert.equal(validateShipSchema(template).valid,false);
 const original=JSON.parse(readFileSync(new URL('../ship-imports/centurion/ship.source.v1.json',import.meta.url),'utf8'));
 assert.equal(validateImportVersion(original).version,'legacy-unversioned');
 assert.equal(validateImportVersion(source('centurion')).version,2);
 assert.equal(validateImportVersion({...source('centurion'),schemaVersion:999}).valid,false);
});
test('v2 general importer supports explicit reuse and deferred model without activation',()=>{
 const h=v2('centurion'),registered=[{id:'centauri-centurion-v1-2e-sf',faction:h.faction,modelUrl:h.modelUrl,modelFormat:h.modelFormat}];
 assert.throws(()=>prepareShip({...h,reuseModel:true},[]),/registered model/);
 assert.equal(prepareShip({...h,reuseModel:true},registered).selectable,false);
 const {modelUrl,modelFormat,modelConfig,...rest}=h;
 assert.equal(prepareShip({...rest,modelDeferred:true},[]).modelDeferred,true);
 assert.throws(()=>prepareShip({...h,modelDeferred:true},[]),/Deferred model/);
 assert.throws(()=>prepareShip({...h,schemaVersion:999},[]),/schema/);
});

test('crew quality vocabulary matches authoritative crew rules',async()=>{
 const {CREW_QUALITIES}=await import('../shared/crew-rules.mjs');
 for(const crewQuality of CREW_QUALITIES)assert.equal(validateShipSchema({...v2('centurion'),crewQuality}).valid,true);
 assert.equal(validateShipSchema({...v2('centurion'),crewQuality:'legendary'}).valid,false);
});

test('special ship source fields are typed; registered mechanics require independent activation review',async()=>{
 const {shipCapabilityReport}=await import('../scripts/ship-capability-report.mjs');
 for(const slug of ['accelerator-primus','altaron','emperors-transport','kendari-upgraded','primus-maximus']){
  const h=v2(slug),result=validateShipSchema(h);
  assert.equal(result.valid,true,slug+': '+JSON.stringify(result.issues));
  const report=shipCapabilityReport(h);
  if(h.historicalReliability!=null)assert.ok(report.findings.some(f=>f.path==='ship.historicalReliability'&&f.status==='unsupported'),slug+': conditional legacy profile');
  for(const key of ['yachtComplement','fleetInitiativeBonus'])if(h[key]!=null)assert.ok(report.findings.some(f=>f.path===key&&f.status==='supported'),slug+': '+key);
  assert.equal(report.activation.status,'disabled');
 }
 for(const [key,value] of Object.entries({specialNotes:'note',historicalReliability:{afterYear:2195,traits:[]},yachtComplement:{capacity:1},fleetInitiativeBonus:1.5})){
  const result=validateShipSchema({...v2('centurion'),[key]:value});
  assert.equal(result.valid,false,key);
  assert.ok(result.issues.some(i=>i.path.startsWith('ship.'+key)));
 }
 assert.equal(validateShipSchema({...v2('centurion'),specialNote:['typo']}).valid,false);
});

test('v2 prepared model reuse is recognised by importer and capability report',async()=>{
 const {shipCapabilityReport}=await import('../scripts/ship-capability-report.mjs');
 // Synthetic test fixture based on the archived Tinashi data, not a source
 // transcription or registration of the Letann itself.
 const h={...v2('tinashi'),id:'minbari-letann-v2-2e-sf2',modelUrl:'/models/ships/minbari-letann-textured.glb.gz',modelDeferred:false,reuseModel:true};
 assert.equal(validateShipSchema(h).valid,true);
 assert.equal(prepareShip(h,[]).automaticCombatReady,false);
 assert.ok(shipCapabilityReport(h).findings.some(f=>f.path==='reuseModel'&&f.status==='supported'));
 const invalid={...h,id:'minbari-letann-vfake'};
 assert.throws(()=>prepareShip(invalid,[]),/registered model/);
 assert.ok(shipCapabilityReport(invalid).activation.blockers.some(f=>f.path==='reuseModel'));
});

test('v2 recognises a positive native Minbari model scale without allowing invalid values',async()=>{
 const {unknownCapabilityFields}=await import('../scripts/ship-capability-report.mjs');
 const h=v2('tinashi');
 const scaled={...h,modelConfig:{...h.modelConfig,mapScale:0.47268906}};
 assert.equal(validateShipSchema(scaled).valid,true);
 assert.ok(!unknownCapabilityFields(scaled).includes('ship.modelConfig.mapScale'));
 for(const mapScale of [0,-1,'0.5'])assert.equal(validateShipSchema({...scaled,modelConfig:{...scaled.modelConfig,mapScale}}).valid,false);
});

test('import schema admits both source-reviewed Centauri 11-box cargo shuttle installations',async()=>{
 const {cargoCraftProfile}=await import('../shared/cargo-rules.mjs');
 const h=v2('centurion');
 for(const [id,thrust] of [['centauri-cargo-shuttle-11-thrust4',4],['centauri-cargo-shuttle-11-thrust3',3]]){
  const p=cargoCraftProfile(id);assert.equal(p.boxes,11);assert.equal(p.thrust,thrust);
  const input={...h,hangar:{...h.hangar,cargoFlyers:1,cargoFlyerProfile:id,cargoFlyerDamageBoxes:11}};
  assert.equal(validateShipSchema(input).valid,true);
  assert.equal(validateShipSchema({...input,hangar:{...input.hangar,cargoFlyerProfile:'unknown-cargo'}}).valid,false);
  assert.equal(validateShipSchema({...input,hangar:{...input.hangar,cargoFlyerDamageBoxes:12}}).valid,false);
 }
});
