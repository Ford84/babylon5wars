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
 const h=v2('centurion'),registered=[{id:'different-id',modelUrl:h.modelUrl,modelFormat:h.modelFormat}];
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
