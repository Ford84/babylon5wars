import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
// Derive the editable Secundus sheet from the reviewed original PDF vector.
// Never redraw its hull, charts, icons, damage squares or weapon arcs.
const faces={1:['City','500'],2:['Engravers Gothic BT','400'],3:['Badloc ICG','400'],4:['Omni Black','400'],5:['OCR-A BT','400']};
const glyphDef=/<path id="font_\d+_\d+" data-scs-font="[^"]+" transform="[^"]+" d="[^"]*"\/>/g;
const glyphUse=/<use data-text="([^"]*)" xlink:href="#(font_(\d+)_\d+)" transform="matrix\(([^)]+)\)" fill="([^"]+)"\/>/g;
const fmt=n=>String(Number(n.toPrecision(15)));
export function originalGeometry(svg){
 return svg.replace(glyphDef,'').replace(glyphUse,'').replace(/<text\b[^>]*data-source-glyph="[^"]+"[^>]*>[\s\S]*?<\/text>/g,'').replace(/<title>[\s\S]*?<\/title>|<desc>[\s\S]*?<\/desc>/g,'');
}
export function rebuildSecundus(svg){
 if(!svg.includes('viewBox="0 0 612 792"')||!svg.includes('Centauri Secundus Assault Cruiser — Version 2: 2E/SF')||!svg.includes('627 individual damage box paths'))throw Error('Not the reviewed original Secundus vector');
 const defs=[...svg.matchAll(glyphDef)];if(defs.length!==145)throw Error('Unexpected original glyph definitions');
 let count=0;
 const live=svg.replace(glyphDef,'').replace(/<title>[\s\S]*?<\/title>|<desc>[\s\S]*?<\/desc>/g,'').replace(glyphUse,(_all,c,id,f,matrix,fill)=>{
  const face=faces[f],m=matrix.split(',').map(Number);
  if(!face||m.length!==6||!m.every(Number.isFinite))throw Error('Unreviewed glyph '+id);
  const [a,b,x,y,tx,ty]=m,size=Math.hypot(x,y);
  if(size<=0)throw Error('Invalid font scale '+id);
  // SVG text coordinates run downwards, unlike the original outline coordinates.
  // Keep the exact glyph origin and its horizontal compression/rotation.
  const transform=[a/size,b/size,-x/size,-y/size,tx,ty].map(fmt).join(',');
  const blank=c===' '||c==='&#xfffd;'||c==='&#x9;'||c==='&#xa0;';
  count++;
  return '<text data-source-glyph="'+id+'" data-source-matrix="'+matrix+'" xml:space="preserve" font-family="'+face[0]+'" font-weight="'+face[1]+'" font-size="'+fmt(size)+'" font-kerning="none" letter-spacing="0" word-spacing="0" fill="'+(blank?'none':fill)+'" stroke="none" transform="matrix('+transform+')">'+(blank?' ':c)+'</text>';
 });
 if(count!==1903||originalGeometry(svg)!==originalGeometry(live))throw Error('Source geometry or glyph count changed: '+count);
 return live;
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){const original=readFileSync(new URL('../public/images/secundus-v2-schematic.svg',import.meta.url),'utf8');writeFileSync(new URL('../public/images/secundus-live.svg',import.meta.url),rebuildSecundus(original));}
