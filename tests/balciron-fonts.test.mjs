import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BALCIRON_OUTLINE_FONTS,outlinedBalcironGlyphs,restoreBalcironFonts} from '../scripts/restore-balciron-fonts.mjs';
test('Balciron glyph conversion preserves each source position, font and fill',()=>{
 const sample='<use data-text="A" xlink:href="#font_3_1" transform="matrix(28,0,0,-28,218.625,59.649904)" fill="#ffffff"/>';
 const result=restoreBalcironFonts(sample).svg;
 assert.match(result,/font-family="Badloc ICG"/);
 assert.match(result,/font-size="28"/);
 assert.match(result,/fill="#ffffff"/);
 assert.match(result,/<tspan x="218.625" y="59.649904">A<\/tspan>/);
});
for(const suffix of ['','-1985','-2005'])test('Balciron'+suffix+' uses the four original fonts at their original positions',()=>{
 const id='centauri-balciron-v3-2e-wcr'+suffix;
 const staticSvg=readFileSync(new URL('../public/images/'+id+'-v1-schematic.svg',import.meta.url),'utf8');
 const live=readFileSync(new URL('../public/images/'+id+'-live.svg',import.meta.url),'utf8');
 const expected=outlinedBalcironGlyphs(staticSvg);
 const actual=[...live.matchAll(/<text data-scs-restored-font="true" font-family="([^"]+)" font-weight="400" font-size="([^"]+)" fill="([^"]+)"(?: stroke="none")? xml:space="preserve"><tspan x="([^"]+)" y="([^"]+)">([^<]*)<\/tspan><\/text>/g)];
 assert.equal(outlinedBalcironGlyphs(live).length,0);
 assert.equal(actual.length,expected.length);
 for(const [i,g] of expected.entries()){
  const [,font,size,fill,x,y,value]=actual[i];
  assert.equal(font,g.font);assert.equal(+size,g.size);assert.equal(+x,g.x);assert.equal(+y,g.y);
  assert.equal(fill,/^(?:\s|&#(?:x20|32);|\uFFFD)$/.test(g.value)?'none':g.fill);
  assert.equal(value,g.value.replace(/\uFFFD/g,' '));
 }
 for(const font of Object.values(BALCIRON_OUTLINE_FONTS))assert.ok(actual.some(x=>x[1]===font));
 for(const label of ['Centauri Balciron Destroyer','FORWARD','PRIMARY','AFT','Speed','Turn Cost','Turn Delay'])assert.ok(actual.map(x=>x[6]).join('').includes(label),label);
});
