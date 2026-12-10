// Apply only independently established data corrections to the exact 27 original candidate records.
// This deliberately creates data-only outputs, never registers, approves or modifies artwork.
function correctRecord(record) {
  const r=JSON.parse(JSON.stringify(record));
  if(r.selectable!==false||r.automaticCombatReady!==false)throw Error("Expected disabled candidate "+r.id);
  const changes=[];
  const change=(obj,key,value,path)=>{
    if(JSON.stringify(obj[key])!==JSON.stringify(value)){
      changes.push({path,from:obj[key]??null,to:value});obj[key]=value;
    }
  };
  if(r.id==="centauri-nalor-v3-2e-wcr"){
    if(![null,7,undefined].includes(r.sensorStrength))throw Error("Unexpected Nalor sensor value");
    const sensors=r.scs?.systems?.filter(s=>s.kind==="sensor")??[];
    if(sensors.length!==1)throw Error("Expected exactly one Nalor sensor");
    const sensor=sensors[0];
    for(const key of ["iconValue","sensorStrength"]){
      if(sensor[key]!=null&&sensor[key]!==7)throw Error("Unexpected Nalor sensor system value "+key);
    }
    change(r,"sensorStrength",7,"sensorStrength");
    change(sensor,"iconValue",7,"scs.systems."+sensor.id+".iconValue");
    if(Object.prototype.hasOwnProperty.call(sensor,"sensorStrength"))change(sensor,"sensorStrength",7,"scs.systems."+sensor.id+".sensorStrength");
  }
  const tacit=/^centauri-tacit-v3-2e-wcr(?:-1990)?$/.test(r.id);
  const speed3=/^centauri-(?:optine-v3-2e-wcr(?:-1966|-2005)?|valtor-v3-2e-wcr(?:-1966)?)$/.test(r.id);
  if(tacit||speed3){
    const delay=tacit?[1,2,2,3,4,4,5,6,6,7,8,8]:Array.from({length:12},(_,i)=>i+1);
    const printed=tacit?delay:[1,2,2,4,5,6,7,8,9,10,11,12];
    const corrected=tacit?Array.from({length:12},(_,i)=>Math.ceil((i+1)/2)):delay;
    const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
    if(!eq(r.turnDelay,delay)||(!eq(r.turnCost,printed)&&!eq(r.turnCost,corrected)))throw Error("Unexpected movement table "+r.id);
    const ratio={numerator:1,denominator:tacit?2:1};
    if(r.turnCostRatio&&!eq(r.turnCostRatio,ratio))throw Error("Conflicting cost ratio "+r.id);
    if(r.turnCostDivisor!=null&&r.turnCostDivisor!==ratio.denominator)throw Error("Conflicting cost divisor "+r.id);
    change(r,"turnCost",corrected,"turnCost");
    change(r,"turnCostRatio",ratio,"turnCostRatio");
  }
  if(/^centauri-kasta-v3-2e-wcr(?:-2007)?$/.test(r.id)){
    if(![undefined,null,"Rare","Uncommon","Rare/Uncommon","Uncommon/Rare"].includes(r.deployment))throw Error("Unexpected Kasta deployment");
    change(r,"deployment",r.id.endsWith("-2007")?"Uncommon":"Rare","deployment");
  }
  return {record:r,changes,artworkReviewRequired:tacit||speed3||r.id==="centauri-nalor-v3-2e-wcr"||r.id.startsWith("centauri-kasta-v3-2e-wcr")};
}
function parentPlan(records){
  const byId=new Map(records.map(r=>[r.id,r]));
  if(byId.size!==records.length)throw Error("Duplicate record ID");
  const visited=new Set(),active=new Set(),order=[],external=new Set();
  function visit(id){
    if(visited.has(id))return;
    if(active.has(id))throw Error("Parent cycle at "+id);
    active.add(id);
    const r=byId.get(id);
    for(const parent of [r.variantOf,r.historicalRefitOf].filter(Boolean)){
      if(byId.has(parent))visit(parent);else external.add(parent);
    }
    active.delete(id);visited.add(id);order.push(id);
  }
  for(const r of records)visit(r.id);
  return {order,externalParents:[...external].sort()};
}

import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const sha=b=>createHash('sha256').update(b).digest('hex');
const manifestPath=fileURLToPath(new URL('../docs/centauri-conventional-batch1-transcription.json',import.meta.url));
function walk(dir){
  return fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name)).flatMap(e=>{
    const p=path.join(dir,e.name);
    return e.isDirectory()?walk(p):e.isFile()&&e.name.endsWith('.json')?[p]:[];
  });
}
export function prepare(input,output){
  input=path.resolve(input);output=path.resolve(output);
  if(fs.existsSync(output))throw Error('Output must be a new directory');
  const manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
  if(manifest.configurations.length!==27||manifest.registrationAllowed!==false)throw Error('Unexpected manifest');
  const wanted=new Map(manifest.configurations.map(r=>[r.recordSha256,r]));
  const found=new Map();
  for(const file of walk(input)){
    const bytes=fs.readFileSync(file),digest=sha(bytes),expected=wanted.get(digest);
    if(!expected)continue;
    const record=JSON.parse(bytes);
    if(record.id!==expected.id||record.combatPoints!==expected.combatPoints||record.sensorStrength!==expected.sensorStrength)throw Error('Manifest mismatch '+file);
    if(record.servicePeriod?.start!==undefined&&record.servicePeriod.start!==expected.start)throw Error('Unexpected service period '+file);
    if(record.scs?.systems?.reduce((n,s)=>n+s.boxes,0)!==expected.systemBoxes||record.weaponMounts?.length!==expected.mountCount)throw Error('Geometry count mismatch '+file);
    if(!found.has(expected.id))found.set(expected.id,{record,bytes,digest,file});
  }
  if(found.size!==27)throw Error('Exact original records unavailable: '+manifest.configurations.filter(r=>!found.has(r.id)).map(r=>r.id).join(', '));
  const results=manifest.configurations.map(row=>{
    const original=found.get(row.id),fixed=correctRecord(original.record);
    const bytes=fixed.changes.length?Buffer.from(JSON.stringify(fixed.record,null,2)+'\n'):original.bytes;
    return {...fixed,bytes,originalSha256:original.digest,correctedSha256:sha(bytes),originalFile:path.relative(input,original.file)};
  });
  const plan=parentPlan(results.map(x=>x.record));
  fs.mkdirSync(output,{recursive:true});
  for(const x of results){
    const dir=path.join(output,x.record.id);
    fs.mkdirSync(dir);
    fs.writeFileSync(path.join(dir,'ship.json'),x.bytes);
  }
  const report={status:'corrected-data-only-not-reviewed',registrationAllowed:false,originalManifestArchiveSha256:manifest.archive.sha256,configurationCount:results.length,changedRecordCount:results.filter(x=>x.changes.length).length,soladonDeployment:'unresolved; do not register',...plan,records:results.map(x=>({id:x.record.id,originalSha256:x.originalSha256,correctedSha256:x.correctedSha256,originalFile:x.originalFile,changes:x.changes,artworkReviewRequired:x.artworkReviewRequired}))};
  fs.writeFileSync(path.join(output,'correction-report.json'),JSON.stringify(report,null,2)+'\n');
  return report;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  if(process.argv.length!==4)throw Error('Usage: node scripts/correct-centauri-conventional-batch1.mjs EXTRACTED_ORIGINAL_PACKAGE NEW_OUTPUT_DIRECTORY');
  console.log(JSON.stringify(prepare(process.argv[2],process.argv[3]),null,2));
}

export { correctRecord, parentPlan };
