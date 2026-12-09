import test from 'node:test';
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {assetManifest,validateAssetBytes} from '../scripts/audit-assets.mjs';
test('manifest includes required schematics and current Vorchan model, not retired legacy asset',()=>{
 const m=assetManifest();
 assert.equal(new Set(m.map(x=>x.url)).size,m.length);
 assert.ok(m.find(x=>x.url==='/images/primus-v3-schematic.svg').required);
 for(const fighter of ['sentri','razik','rutarian']){
  const asset=m.find(x=>x.url===`/models/fighters/centauri-${fighter}-painted.glb.gz`);
  assert.ok(asset?.required);
  assert.equal(asset.format,'glb-gzip');
 }
 const vorchan=m.find(x=>x.url==='/models/vorchan/centauri-vorchan-textured.glb.gz');
 assert.ok(vorchan?.required);
 assert.equal(vorchan.format,'glb-gzip');
 assert.ok(!m.some(x=>x.url==='/models/vorchan.glb'));
});
test('asset headers and compressed payloads are checked',()=>{
 const glb=Buffer.alloc(24);glb.write('glTF');glb.writeUInt32LE(2,4);glb.writeUInt32LE(24,8);
 validateAssetBytes(glb,'glb');validateAssetBytes(gzipSync(glb),'glb-gzip');
 validateAssetBytes(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>'),'svg');
 const stl=Buffer.alloc(134);stl.writeUInt32LE(1,80);validateAssetBytes(stl,'stl');
 for(const format of ['svg','stl','glb','glb-gzip'])assert.throws(()=>validateAssetBytes(Buffer.from('invalid'),format));
});

test('every registered Centauri hull owns its static and editable SCS',async()=>{
 const {HULL_PROFILES}=await import('../shared/hull-registry.mjs');
 const {hullAssets}=await import('../shared/ship-assets.mjs');
 const {readFile}=await import('node:fs/promises');
 const {createHash}=await import('node:crypto');
 const legacy=new Map([
  ['centauri-vorchan-v3-2e-sf','/images/vorchan-v3-schematic.svg'],
  ['centauri-vorchar-v2-2e-sf','/images/vorchar-v2-schematic.svg']
 ]);
 const hulls=HULL_PROFILES.filter(h=>h.faction==='Centauri Republic');
 assert.ok(hulls.length>0,'Centauri registry must not be empty');
 const paths=new Map(),hashes=new Map(),issues=[];
 for(const h of hulls){
  const expected=h.scsImage??legacy.get(h.id);
  const actual=hullAssets(h.id)?.scsImage;
  if(!expected||actual!==expected||!/^\/images\/[a-z0-9-]+-v\d+-schematic\.svg$/.test(actual)){
   issues.push(h.id+': missing or invalid dedicated SCS association');continue;
  }
  for(const [kind,url] of [['schematic',actual],['live',actual.replace(/-v\d+-schematic\.svg$/,'-live.svg')]]){
   const prior=paths.get(url);
   if(prior)issues.push(h.id+' and '+prior+' share '+url);
   else paths.set(url,h.id);
   try{
    const bytes=await readFile(new URL('../public'+url,import.meta.url));
    validateAssetBytes(bytes,'svg');
    if(kind==='live'&&(!/viewBox=["']0 0 612 792["']/.test(bytes.toString('utf8'))||!/<text(?:\s|>)/.test(bytes.toString('utf8'))))issues.push(h.id+': editable SCS lacks expected viewBox or text');
    const hash=kind+':'+createHash('sha256').update(bytes).digest('hex');
    const owner=hashes.get(hash);
    if(owner&&owner!==h.id)issues.push(h.id+' and '+owner+' have byte-identical '+kind+' artwork');
    else hashes.set(hash,h.id);
   }catch(e){issues.push(h.id+': '+url+': '+e.message);}
  }
 }
 assert.deepEqual(issues,[],'Centauri SCS ownership and editable asset failures');
});
