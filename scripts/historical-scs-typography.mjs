import {existsSync,readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
export const reviewPath=id=>'docs/historical-scs/typography/'+id+'.json';
// Legacy historical bundles predate canonical directory names. Resolve by the
// recorded hull identity, preferring the canonical archive when present.
const legacyArchiveDirs=Object.freeze({
 'centauri-accelerator-primus-v1-2e-s5':'accelerator-primus',
 'centauri-accelerator-primus-v1-2e-s5-2206':'accelerator-primus-2206',
 'centauri-kendari-upgraded-v2-2e-sf2':'kendari-upgraded',
 'centauri-kendari-upgraded-v2-2e-sf2-2196':'kendari-upgraded-2196'
});
function archivePath(id){
 const canonical='ship-imports/'+id+'/ship.json';
 return existsSync(canonical)?canonical:legacyArchiveDirs[id]?'ship-imports/'+legacyArchiveDirs[id]+'/ship.json':canonical;
}
export function historicalArchive(id){
 const hull=JSON.parse(readFileSync(archivePath(id),'utf8'));
 assert.equal(hull.id,id,id+' historical archive identity mismatch');
 return hull;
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
export const constellationHost='confederation-constellation-v1-2e-st';
export function changedHistoricalSheets(paths){
 const candidates=new Set();
 const changed=new Set(paths);
 // Run the source proof alongside the existing registered sheet, without
 // introducing a playable Federation hull or a second browser workflow.
 if(paths.some(p=>p.startsWith('docs/historical-scs/constellation/')||p.startsWith('scripts/scs-vectors/')))candidates.add(constellationHost);
 for(const id of Object.keys(legacyArchiveDirs)){
  const h=historicalArchive(id),staticPath='public'+h.scsImage,livePath=staticPath.replace(/-v\d+-schematic\.svg$/,'-live.svg');
  if(changed.has(staticPath)||changed.has(livePath)||changed.has(reviewPath(id)))candidates.add(id);
 }
 for(const path of paths){
  const match=path.match(/^public\/images\/([a-z0-9-]+)-live\.svg$/)||path.match(/^docs\/historical-scs\/typography\/([a-z0-9-]+)\.json$/);
  if(match){
   // A live artwork slug may equal a legacy archive directory, not its hull ID.
   // Only canonical IDs enter the identity-checked lookup.
   const id=Object.keys(legacyArchiveDirs).find(key=>legacyArchiveDirs[key]===match[1])??match[1];
   candidates.add(id);
  }
 }
 return [...candidates].filter(id=>{
  const path=archivePath(id);
  if(!existsSync(path))return false;
  const h=historicalArchive(id);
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
