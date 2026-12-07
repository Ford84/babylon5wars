import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {positionedTextRuns} from '../src/scs-positioned-text.mjs';
const font=readFileSync(new URL('../public/fonts/city-medium.ttf',import.meta.url));
const checksum=b=>{let s=0;for(let i=0;i<b.length;i+=4)s=(s+(((b[i]??0)<<24)|((b[i+1]??0)<<16)|((b[i+2]??0)<<8)|(b[i+3]??0)))>>>0;return s};
test('City Medium has valid checksums and a blank non-breaking space with original outlines and metrics',()=>{
 assert.equal(checksum(font),0xb1b0afba);
 const tables=new Map();
 for(let i=0;i<font.readUInt16BE(4);i++){
  const p=12+i*16,tag=font.toString('ascii',p,p+4),off=font.readUInt32BE(p+8),len=font.readUInt32BE(p+12),b=Buffer.from(font.subarray(off,off+len));
  assert.equal(off%4,0,tag);
  if(tag==='head')b.writeUInt32BE(0,8);
  assert.equal(checksum(b),font.readUInt32BE(p+4),tag);
  tables.set(tag,b);
 }
 for(const [tag,expected] of Object.entries({glyf:1037059937,loca:4686274,hmtx:2743867664,hhea:122946520,maxp:23658920,'cvt ':1564499868,fpgm:2201207375,prep:1992301912,name:3485315654}))assert.equal(checksum(tables.get(tag)),expected,tag);
 const c=tables.get('cmap');
 for(let j=0;j<c.readUInt16BE(2);j++){
  const p=4+j*8,o=c.readUInt32BE(p+4);if(c.readUInt16BE(o)!==4)continue;
  const n=c.readUInt16BE(o+6)/2,end=o+14,start=end+2*n+2,delta=start+2*n,range=delta+2*n;
  const glyph=cp=>{for(let k=0;k<n;k++){
   if(cp<c.readUInt16BE(start+2*k)||cp>c.readUInt16BE(end+2*k))continue;
   const d=c.readInt16BE(delta+2*k),r=c.readUInt16BE(range+2*k);
   if(!r)return(cp+d)&65535;
   const g=c.readUInt16BE(range+2*k+r+2*(cp-c.readUInt16BE(start+2*k)));return g?(g+d)&65535:0;
  }return 0};
  assert.equal(glyph(32),3);assert.equal(glyph(160),3);
 }
 const loca=tables.get('loca'),wide=tables.get('head').readInt16BE(50)===1;
 assert.equal(wide?loca.readUInt32BE(12):loca.readUInt16BE(6),wide?loca.readUInt32BE(16):loca.readUInt16BE(8),'space outline must be empty');
});
test('Turn Cost and hit ranges retain every source coordinate and character',()=>{
 for(const text of ['Turn Cost:  1 x Speed','Turn Cost:  2/3 Speed',' 11-18:  Forward Struct',' 20: C & C']){
  const x=Array.from(text,(_,i)=>String(i*3.25)).join(' '),runs=positionedTextRuns(text,x,'-100');
  assert.equal(runs.map(r=>r.text).join(''),text);
  assert.equal(runs.map(r=>r.x).join(' '),x);
  assert.ok(runs.every(r=>r.y==='-100'));
  assert.ok(runs.filter(r=>r.blank).every(r=>/^ +$/.test(r.text)));
  assert.ok(runs.filter(r=>!r.blank).every(r=>!/\s/.test(r.text)));
 }
 assert.equal(positionedTextRuns('Turn Delay: 1 x Speed','0','0'),null);
 assert.equal(positionedTextRuns('Turn Cost: 1 x Speed','0','0'),null);
});

test('legacy PDF placeholders are hidden without moving any source glyph',()=>{
 for(const text of ['\uFFFD1-2:\uFFFDRetro Thrust','\uFFFD20:\uFFFD C & C','Turn Cost:\uFFFD 1 x Speed']){
  const x=Array.from(text,(_,i)=>String(i*3.25)).join(' ');
  const y=Array.from(text,(_,i)=>String(-100+i)).join(' ');
  const runs=positionedTextRuns(text,x,y);
  assert.ok(runs);
  assert.equal(runs.map(r=>r.text).join(''),text);
  assert.equal(runs.map(r=>r.x).join(' '),x);
  assert.equal(runs.map(r=>r.y).join(' '),y);
  assert.ok(runs.filter(r=>!r.blank).every(r=>!/[\s\uFFFD]/.test(r.text)));
  assert.equal(runs.filter(r=>r.blank).map(r=>r.text).join('').replace(/\s/g,''),text.replace(/[^\uFFFD]/g,''));
 }
 assert.equal(positionedTextRuns('Unknown\uFFFDlabel','0','0'),null);
});
test('corrected Centauri carrier artwork contains no PDF replacement characters',()=>{
 for(const slug of ['balvarin','balvarix','decurion']){
  const svg=readFileSync(new URL('../public/images/'+slug+'-live.svg',import.meta.url),'utf8');
  assert.ok(!svg.includes('\uFFFD'),slug);
  assert.ok(svg.includes('viewBox="0 0 612 792"'),slug);
  assert.match(svg,/<tspan[^>]*> 1-\d+: /,slug);
 }
});
