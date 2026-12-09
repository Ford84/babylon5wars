import {existsSync,readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
export const reviewPath=id=>'docs/historical-scs/typography/'+id+'.json';
export function typographyReview(id){
 assert.match(id,/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
 const hull=JSON.parse(readFileSync('ship-imports/'+id+'/ship.json','utf8'));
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
 const candidates=new Set();
 for(const path of paths){
  const match=path.match(/^public\/images\/([a-z0-9-]+)-live\.svg$/)||path.match(/^docs\/historical-scs\/typography\/([a-z0-9-]+)\.json$/);
  if(match)candidates.add(match[1]);
 }
 return [...candidates].filter(id=>{
  const path='ship-imports/'+id+'/ship.json';
  if(!existsSync(path))return false;
  const h=JSON.parse(readFileSync(path,'utf8'));
  return !!(h.historicalRefitOf||h.servicePeriod||existsSync(reviewPath(id)));
 }).sort();
}
if(process.argv[2]==='--changed'){
 const base=process.argv[3];assert.match(base??'',/^[a-f0-9]{40}$/);
 const paths=execFileSync('git',['diff','--no-renames','--name-only','-z',base,'HEAD'],{encoding:'utf8'}).split('\0').filter(Boolean);
 const ids=changedHistoricalSheets(paths);
 for(const id of ids)typographyReview(id);
 console.log(ids.join(' '));
}
