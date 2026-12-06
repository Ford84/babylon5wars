import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const font=readFileSync(new URL('../public/fonts/babylon5.ttf',import.meta.url));
const originalAlias=readFileSync(new URL('../public/fonts/B5______.ttf',import.meta.url));
function checksum(bytes){
 let sum=0;
 for(let i=0;i<bytes.length;i+=4)sum=(sum+((bytes[i]<<24)|((bytes[i+1]??0)<<16)|((bytes[i+2]??0)<<8)|(bytes[i+3]??0)))>>>0;
 return sum;
}
test('Babylon5 TrueType files are identical, four-byte aligned and have valid checksums',()=>{
 assert.deepEqual(font,originalAlias);
 assert.equal(font.readUInt32BE(0),0x00010000);
 assert.equal(checksum(font),0xb1b0afba);
 const count=font.readUInt16BE(4),tables=new Map();
 assert.equal(count,14);
 const ranges=[];
 for(let i=0;i<count;i++){
  const p=12+16*i,tag=font.toString('ascii',p,p+4),sum=font.readUInt32BE(p+4),offset=font.readUInt32BE(p+8),length=font.readUInt32BE(p+12);
  assert.equal(offset%4,0,tag);
  assert.ok(offset>=12+16*count&&offset+length<=font.length,tag);
  const payload=Buffer.from(font.subarray(offset,offset+length));
  if(tag==='cmap'){
   assert.equal(payload.readUInt16BE(0),0);
   assert.equal(payload.readUInt16BE(2),2);
   for(let j=0;j<payload.readUInt16BE(2);j++){
    const record=4+j*8,subtable=payload.readUInt32BE(record+4);
    assert.ok(subtable+6<=payload.length);
    assert.equal(payload.readUInt16BE(subtable+4),0,'cmap language');
   }
  }
  if(tag==='head')payload.writeUInt32BE(0,8);
  assert.equal(checksum(payload),sum,tag);
  assert.ok(!tables.has(tag),tag);
  tables.set(tag,sum);ranges.push([offset,offset+length]);
 }
 ranges.sort((a,b)=>a[0]-b[0]);
 for(let i=1;i<ranges.length;i++)assert.ok(ranges[i-1][1]<=ranges[i][0]);
 // Corrected cmap checksum; other outline, spacing, hinting and kerning
 // payload checksums are identical to the original before realignment.
 for(const [tag,sum] of Object.entries({cmap:4137486489,glyf:109223924,loca:7382288,hmtx:1136400078,hhea:116786500,kern:143722854,maxp:56688869,'cvt ':3228265308,fpgm:2972910211,prep:3087138693}))assert.equal(tables.get(tag),sum,tag);
});
