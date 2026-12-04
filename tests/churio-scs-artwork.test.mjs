import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {VARLA_PRIDO,CHURIO_MOGRATH} from '../shared/churio-ships.mjs';

const read=name=>readFileSync(new URL('../public/images/'+name+'.svg',import.meta.url),'utf8');
const overlay=svg=>svg.slice(svg.lastIndexOf('<g id="churio-refit">'));
const rects=svg=>[...svg.matchAll(/<rect x="([^"]+)" y="([^"]+)" width="6\.75" height="6\.75"[^>]*\/>/g)].map(m=>{const x=Number(m[1]),y=Number(m[2]);return [x,y,x+6.75,y+6.75].join(',');}).sort();
const originalPaths=svg=>[...svg.matchAll(/<path\b[^>]*\/>/g)].map(m=>m[0]);
for(const [slug,hull,original,title,added] of [
 ['varla-prido',VARLA_PRIDO,'primus','Varla Prido (Primus Refit)',['twin_13','twin_14','heavy_15']],
 ['mograth-churio',CHURIO_MOGRATH,'mograth','Mograth (Confederation Refit)',['guardian_7','guardian_8','jump_aft_centre']]
]){
 test(slug+' artwork retains the source paths, fonts and actual custom damage coordinates',()=>{
  const live=read(slug+'-live'),custom=overlay(live),base=live.slice(0,live.lastIndexOf('<g id="churio-refit">'));
  assert.equal(live,read(slug+'-v2-schematic'));
  assert.match(live,/viewBox="0 0 612 792"/);
  assert.ok(live.includes('>'+title+'</tspan>'));
  assert.match(base,/font-family="Badloc ICG"/);
  assert.deepEqual(originalPaths(base),originalPaths(read(original+'-live')));
  const expected=hull.scs.systems.filter(s=>added.includes(s.id)).flatMap(s=>s.damageBoxes);
  if(slug==='varla-prido')expected.push(...hull.scs.systems.find(s=>s.id==='hangar').damageBoxes.slice(-3));
  assert.deepEqual(rects(custom),expected.map(b=>b.rect.join(',')).sort());
  assert.match(custom,/font-family="Engravers Gothic BT"/);
  assert.match(custom,/font-family="Omni Black"/);
  assert.match(custom,/font-family="City" font-size="[^"]+" font-weight="500"/);
  assert.doesNotMatch(custom,/font-family="City Medium"/);
  if(slug==='varla-prido'){
   assert.match(custom,/M225 463\.5V486H231\.75/);
   assert.match(custom,/M235\.7498 510\.7501V533\.2501/);
   assert.match(custom,/clip-path="url\(#churio-arc-forward\)"/);
   assert.match(custom,/clip-path="url\(#churio-arc-aft\)"/);
  }else{
   assert.match(custom,/M340\.25 180\.4998V205\.2498/);
   assert.match(custom,/M334\.75 173\.2498 311\.125/);
   assert.match(custom,/M334\.75 130\.4998 311\.125/);
  }
  assert.match(custom,/M352\.125 218\.2498C356\.4741/);
  assert.match(custom,/M351\.2812 231\.1873H/);
 });
}
