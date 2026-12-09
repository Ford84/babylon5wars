import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
export const reviewPath=id=>'docs/historical-scs/typography/'+id+'.json';
let archives;
function archiveRecords(){
 if(!archives){
  archives=new Map();
  for(const dir of readdirSync('ship-imports',{withFileTypes:true})){
   const path='ship-imports/'+dir.name+'/ship.json';
   if(!dir.isDirectory()||!existsSync(path))continue;
   const h=JSON.parse(readFileSync(path,'utf8'));
   if(typeof h.id!=='string')continue;
   if(!archives.has(h.id)||dir.name===h.id)archives.set(h.id,{path,h});
  }
 }
 return archives;
}
export function historicalArchive(id){
 const record=archiveRecords().get(id);
 assert.ok(record,id+' archive not found by canonical hull ID');
 return record.h;
}
export function typographyReview(id){
 assert.match(id,/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
 const hull=historicalArchive(id);
 const review=JSON.parse(readFileSync(reviewPath(id),'utf8'));
 assert.match(review.sourceSha256,/^[a-f0-9]{64}$/);
 assert.equal(review.sourceSha256,hull.source.sha256,id+' typography source mismatch');
 assert.ok(typeof review.sourceReview==='string'&&review.sourceReview.trim(),id+' source font review required');
 assert.ok(Array.isArray(review.requiredFonts)&&review.requiredFonts.length>0,id+' required source fonts missing');
 const seen=new Set();
 for(const f of review.requiredFonts){
  assert.ok(typeof f.family==='string'&&f.family.trim()&&!seen.has(f.family),id+' duplicate or missing font');
  seen.add(f.family);
  assert.ok(typeof f.role==='string'&&f.role.trim());
  assert.ok(Array.isArray(f.samples)&&f.samples.length&&f.samples.every(s=>typeof s==='string'&&s.trim()),id+' font samples required');
 }
 return review;
}
export function changedHistoricalSheets(paths){
 const changed=new Set(paths),candidates=new Set();
 for(const [id,{h}] of archiveRecords()){
  if(!(h.historicalRefitOf||h.servicePeriod||existsSync(reviewPath(id))))continue;
  const staticPath='public'+h.scsImage;
  const livePath=staticPath.replace(/-v\d+-schematic\.svg$/,'-live.svg');
  if(changed.has(staticPath)||changed.has(livePath)||changed.has(reviewPath(id)))candidates.add(id);
 }
 return [...candidates].sort();
}
if(process.argv[2]==='--changed'){
 const base=process.argv[3];assert.match(base??'',/^[a-f0-9]{40}$/);
 const paths=execFileSync('git',['diff','--no-renames','--name-only','-z',base,'HEAD'],{encoding:'utf8'}).split('\0').filter(Boolean);
 const ids=changedHistoricalSheets(paths);
 for(const id of ids)typographyReview(id);
 console.log(ids.join(' '));
}
