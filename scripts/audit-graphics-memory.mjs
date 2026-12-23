import {readdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';
export function imageDimensions(b){
 if(b.length>=24&&b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return {width:b.readUInt32BE(16),height:b.readUInt32BE(20),format:'png'};
 if(b.length>=48&&b.subarray(0,12).equals(Buffer.from([171,75,84,88,32,50,48,187,13,10,26,10])))return {width:b.readUInt32LE(20),height:b.readUInt32LE(24),format:'ktx2'};
 if(b[0]===255&&b[1]===216){let p=2;while(p+4<=b.length){if(b[p++]!==255)break;while(b[p]===255)p++;const m=b[p++];if(m===217||m===218)break;const n=b.readUInt16BE(p);if(n<2||p+n>b.length)break;if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(m)&&n>=7)return {width:b.readUInt16BE(p+5),height:b.readUInt16BE(p+3),format:'jpeg'};p+=n;}}
 return null;
}
export function rgbaMipBytes(w,h){let n=0;while(w>0&&h>0){n+=w*h*4;if(w===1&&h===1)break;w=Math.max(1,Math.floor(w/2));h=Math.max(1,Math.floor(h/2));}return n;}
export function auditGlb(bytes,gzip=false){
 const b=gzip?gunzipSync(bytes):bytes;const len=b.readUInt32LE(12),g=JSON.parse(b.toString('utf8',20,20+len).trim()),bin=28+len;
 let triangles=0;for(const mesh of g.meshes??[])for(const p of mesh.primitives??[]){const n=g.accessors?.[p.indices??p.attributes?.POSITION]?.count??0;triangles+=(p.mode??4)===4?Math.floor(n/3):[5,6].includes(p.mode)?Math.max(0,n-2):0;}
 const images=(g.images??[]).map((i,index)=>{const v=g.bufferViews?.[i.bufferView],d=v&&v.buffer===0?imageDimensions(b.subarray(bin+(v.byteOffset??0),bin+(v.byteOffset??0)+v.byteLength)):null;return {index,storedBytes:v?.byteLength??null,...d,rgbaMipEstimate:d?rgbaMipBytes(d.width,d.height):null};});
 return {storedBytes:bytes.length,decodedContainerBytes:b.length,triangles,images,unknownImages:images.filter(i=>i.rgbaMipEstimate===null).length,rgbaMipEstimate:images.reduce((n,i)=>n+(i.rgbaMipEstimate??0),0)};
}
async function walk(dir){const out=[];for(const e of await readdir(dir,{withFileTypes:true})){const p=join(dir,e.name);if(e.isDirectory())out.push(...await walk(p));else if(/\.glb(?:\.gz)?$/.test(p))out.push(p);}return out;}
if(process.argv[1]?.endsWith('audit-graphics-memory.mjs')){const rows=[];for(const path of await walk('public/models')){try{rows.push({path,...auditGlb(await readFile(path),path.endsWith('.gz'))});}catch(e){rows.push({path,error:String(e)});}}rows.sort((a,b)=>(b.rgbaMipEstimate??0)-(a.rgbaMipEstimate??0));await writeFile('graphics-memory-audit.json',JSON.stringify(rows,null,2));console.table(rows.slice(0,30).map(({images,...r})=>r));if(rows.some(r=>r.error))process.exitCode=1;}
