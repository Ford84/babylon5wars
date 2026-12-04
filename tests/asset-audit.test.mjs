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
