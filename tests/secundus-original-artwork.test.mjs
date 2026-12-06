import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {rebuildSecundus,originalGeometry} from '../scripts/rebuild-secundus-live.mjs';
import {SECUNDUS} from '../shared/secundus.mjs';
const source=readFileSync(new URL('../public/images/secundus-v2-schematic.svg',import.meta.url),'utf8'),live=readFileSync(new URL('../public/images/secundus-live.svg',import.meta.url),'utf8');
test('Secundus editable sheet is derived exactly from the original source vector',()=>{
 assert.equal(rebuildSecundus(source),live);
 assert.equal(originalGeometry(source),originalGeometry(live));
 const uses=[...source.matchAll(/<use data-text="([^"]*)" xlink:href="#(font_\d+_\d+)" transform="matrix\(([^)]+)\)" fill="([^"]+)"\/>/g)];
 const texts=[...live.matchAll(/<text data-source-glyph="([^"]+)" data-source-matrix="([^"]+)"[^>]*font-size="([^"]+)"[^>]*fill="([^"]+)"[^>]*transform="matrix\(([^)]+)\)">([^<]*)<\/text>/g)];
 assert.equal(uses.length,1903);assert.equal(texts.length,1903);
 for(let i=0;i<uses.length;i++){
  const [,ch,id,m,fill]=uses[i], [,actualId,actualM,size,actualFill,transform,actualCh]=texts[i],blank=[' ','&#xfffd;','&#x9;','&#xa0;'].includes(ch);
  assert.equal(actualId,id);assert.equal(actualM,m);assert.equal(actualCh,blank?' ':ch);assert.equal(actualFill,blank?'none':fill);
  const [a,b,c,d,x,y]=m.split(',').map(Number),[aa,bb,cc,dd,xx,yy]=transform.split(',').map(Number);
  assert.ok([aa*Number(size)-a,bb*Number(size)-b,cc*Number(size)+c,dd*Number(size)+d,xx-x,yy-y].every(v=>Math.abs(v)<1e-9),id+' transform');
 }
 for(const family of ['City','Engravers Gothic BT','Badloc ICG','Omni Black','OCR-A BT'])assert.ok(live.includes('font-family="'+family+'"'));
 const boxes=[...SECUNDUS.scs.systems.flatMap(s=>s.damageBoxes),...Object.values(SECUNDUS.smallCraftDamageTracks).flat(2)];
 assert.equal(boxes.length,627);
 for(const b of boxes)assert.ok(live.includes('<path id="'+b.id+'" transform="matrix(1,0,0,-1,0,793)"'),b.id);
 const joined=texts.map(t=>t[6]).join('');
 for(const line of ['Centauri Secundus Assault Cruiser','Point Value: 975','12 Assault Shuttles','Heavy Array','Twin Array','Tractor Beam','LARISI ASSAULT'])assert.ok(joined.includes(line),line);
});
