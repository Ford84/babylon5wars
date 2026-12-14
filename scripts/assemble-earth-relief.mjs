import {readFileSync,writeFileSync,renameSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
const base=new URL('../public/models/terrain/earth-materials/',import.meta.url);
const parts=new URL('../assets/earth-relief/',import.meta.url);
const manifest=JSON.parse(readFileSync(new URL('relief-manifest.json',base),'utf8'));
export const earthReliefManifest=manifest;
export function verifyEarthReliefBytes(bytes,expected,name){
 if(bytes.length!==expected.bytes||createHash('sha256').update(bytes).digest('hex')!==expected.sha256)throw Error('Earth relief checksum mismatch: '+name);
 return bytes;
}
// Assemble once on the build host (including Vite development/CI startup).
// Never deliver the source parts to a browser or silently use a partial map.
export function readEarthReliefAsset(name){
 const entry=manifest.textures[name];if(!entry)throw Error('Unknown Earth relief asset: '+name);
 const bytes=entry.parts?Buffer.concat(entry.parts.map(p=>verifyEarthReliefBytes(readFileSync(new URL(p.name,parts)),p,p.name))):readFileSync(new URL(name,base));
 return verifyEarthReliefBytes(bytes,entry,name);
}
export function assembleEarthRelief(){
 const name='normal-8k.webp',url=new URL(name,base),bytes=readEarthReliefAsset(name);
 if(existsSync(url)){const existing=readFileSync(url);if(existing.equals(bytes))return;}
 const temporary=new URL(name+'.tmp-'+process.pid,base);
 writeFileSync(temporary,bytes);renameSync(temporary,url);
}
