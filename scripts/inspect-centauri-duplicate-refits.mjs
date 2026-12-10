// Read-only source comparison / reconstruction planning. Does not generate or approve artwork.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url);
const read=p=>readFileSync(new URL(p,root));
const json=p=>JSON.parse(read(p));
const manifest=json('docs/historical-scs/centauri-duplicate-source-inventory.json');
const hash=p=>createHash('sha256').update(read(p)).digest('hex');
const readHull=id=>json('ship-imports/'+id+'/ship.json');
const livePath=h=>('public'+h.scsImage).replace(/-v\d+-schematic\.svg$/,'-live.svg');
const staticPath=h=>'public'+h.scsImage;
const canonicalMounts=mounts=>mounts.map(({id,weaponId})=>({id,weaponId})).sort((a,b)=>a.id.localeCompare(b.id));
const tracks=h=>h.scs.systems.map(({id,section,armour,boxes,damageBoxes})=>({id,section,armour,boxes,rects:damageBoxes?.map(b=>b.rect)??[]}));
const sameTrack=(a,b)=>JSON.stringify(a.rects)===JSON.stringify(b.rects);
const output=[];
for(const family of manifest.families){
 const base=readHull(family.baseId);
 let previous=base;
 for(const expected of family.configurations){
  const h=readHull(expected.id);
  assert.equal(h.source.sha256,family.sourceSha256,h.id+' source identity');
  assert.equal(h.source.page,1,h.id+' source page');
  assert.equal(h.servicePeriod?.start??h.serviceYear,expected.year,h.id+' service year');
  assert.equal(h.combatPoints,expected.points,h.id+' points');
  assert.equal(h.sensorStrength,expected.sensorStrength,h.id+' registered sensor rating');
  assert.deepEqual(canonicalMounts(h.weaponMounts),canonicalMounts(expected.mounts),h.id+' active mounts');
  if(h.id===base.id)continue;
  const before=tracks(previous),after=tracks(h),retired=before.filter(a=>!after.some(b=>sameTrack(a,b))),introduced=after.filter(b=>!before.some(a=>sameTrack(a,b)));
  const changedArmour=after.flatMap(b=>{const a=before.find(a=>sameTrack(a,b));return a&&a.armour!==b.armour?[{id:b.id,old:a.armour,new:b.armour,rects:b.rects}]:[]});
  output.push({id:h.id,previous:previous.id,points:h.combatPoints,servicePeriod:h.servicePeriod,sensorStrength:h.sensorStrength,staticPath:staticPath(h),livePath:livePath(h),duplicateStatic:hash(staticPath(h))===hash(staticPath(base)),duplicateLive:hash(livePath(h))===hash(livePath(base)),retired,introduced,changedArmour,activeTracks:after,activeMounts:h.weaponMounts,notes:h.specialNotes??[]});
  previous=h;
 }
}
assert.equal(output.length,14,'Expected 14 registered historical refits in scope');
console.log(JSON.stringify({status:manifest.status,configurations:output},null,2));
