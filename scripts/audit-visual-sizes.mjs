// Reproducible, read-only visual size report for every registered SCS and unlinked model.
import {pathToFileURL} from 'node:url';
import {HULL_PROFILES,hullProfile} from '../shared/hull-registry.mjs';
import {hullModel,PREPARED_SHIP_MODELS,preparedVisualSizeRecord} from '../shared/ship-assets.mjs';
import {legacyVisualSizeFor,visualSizeDecision,rammingVisualPercent,firstOneVisualRace,shadowVisualRace} from '../shared/visual-size-catalogue.mjs';
const round=n=>Number(n.toFixed(4));
function structurePoints(record){
 const tracks=record.scs?.systems?.filter(s=>s.kind==='structure');
 return tracks?.length&&tracks.every(s=>Number.isSafeInteger(s.boxes)&&s.boxes>=0)?tracks.reduce((sum,s)=>sum+s.boxes,0):null;
}
function row(record,model,assetOnly=false,sizingRecord=record){
 const options={lookup:hullProfile};
 const previous=legacyVisualSizeFor(sizingRecord,options);
 const decision=visualSizeDecision(sizingRecord,options);
 const {size,source,needsReview}=decision;
 const ramPercent=rammingVisualPercent(sizingRecord.rammingFactor),structure=structurePoints(sizingRecord);
 const shadow=shadowVisualRace(sizingRecord);
 const old=previous?.percent??null,next=size?.percent??null;
 const warnings=[];
 if(assetOnly)warnings.push('Unlinked model: no exact registered SCS ID');
 if(assetOnly&&sizingRecord!==record)warnings.push('Explicit prepared model link to registered SCS: '+sizingRecord.id);
 if(shadow)warnings.push('Shadow visual sizes are manually assigned; ramming conversion does not apply');
 if(ramPercent===null)warnings.push('No valid original ramming factor');
 if(structure===null)warnings.push('No verified structure tracks available in this record');
 if(size?.provisional)warnings.push('Installation size remains provisional; existing model dimensions retained');
 if(source==='legacy-fallback'||source==='missing-data'||source==='shadow-manual-review')warnings.push('Manual size review required');
 if(!shadow&&!assetOnly&&ramPercent!==null&&structure!==null&&Math.abs(structure-sizingRecord.rammingFactor)/sizingRecord.rammingFactor>=0.30)warnings.push('Structure and ramming differ by at least 30%; review if physical dimensions are known');
 return {
  id:record.id,name:record.name??record.label??record.id,faction:record.faction??null,assetOnly,
  parentId:record.customRefit?.baseId??record.historicalRefitOf??record.variantOf??null,
  structurePoints:structure,rammingFactor:ramPercent===null?null:sizingRecord.rammingFactor,
  previousCategory:previous?.id??null,previousPercent:old,
  calculatedBasePercent:shadow?null:ramPercent,firstOne:firstOneVisualRace(sizingRecord),
  racialMultiplier:firstOneVisualRace(record)&&!size?.provisional&&!['fighter','superheavyFighter'].includes(size?.id)?1.25:1,
  proposedCategory:size?.id??null,proposedPercent:next,source,
  deltaPercentagePoints:old!==null&&next!==null?round(next-old):null,
  relativeChangePercent:old&&next!==null?round((next/old-1)*100):null,
  mapSize:model?.mapSize??null,viewerSize:model?.previewSize??null,
  needsReview,warnings
 };
}
export function buildVisualSizeAudit(){
 const hulls=HULL_PROFILES.map(h=>row(h,hullModel(h.id)));
 const assets=PREPARED_SHIP_MODELS.filter(m=>!hullProfile(m.id)).map(m=>row(m,m,true,preparedVisualSizeRecord(m)));
 const rows=[...hulls,...assets].sort((a,b)=>(a.faction??'').localeCompare(b.faction??'')||(b.proposedPercent??0)-(a.proposedPercent??0)||a.id.localeCompare(b.id));
 const summary={registeredHulls:hulls.length,unlinkedAssets:assets.length,
  changed:hulls.filter(r=>r.deltaPercentagePoints!==null&&r.deltaPercentagePoints!==0).length,
  unchanged:hulls.filter(r=>r.deltaPercentagePoints===0).length,
  newOrUnclassified:hulls.filter(r=>r.deltaPercentagePoints===null).length,
  manualReview:hulls.filter(r=>r.needsReview).length,
  sources:Object.fromEntries([...new Set(rows.map(r=>r.source))].map(source=>[source,rows.filter(r=>r.source===source).length]))
 };
 return {reference:{hull:'Sharlin',percent:100,mapSize:17.5,viewerSize:35},summary,rows};
}
export function auditCsv(report){
 const keys=Object.keys(report.rows[0]??{});
 const cell=v=>'"'+String(Array.isArray(v)?v.join('; '):v??'').replaceAll('"','""')+'"';
 return [keys.map(cell).join(','),...report.rows.map(r=>keys.map(k=>cell(r[k])).join(','))].join('\n')+'\n';
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const report=buildVisualSizeAudit();
 process.stdout.write(process.argv.includes('--csv')?auditCsv(report):JSON.stringify(report,null,2)+'\n');
}
