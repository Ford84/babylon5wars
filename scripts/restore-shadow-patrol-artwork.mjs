// Source-specific, byte-verified Shadow Patrol Cruiser SCS typography reconstruction.
// Original PDF glyph positions and non-text vector/image artwork are retained.
// This reads only the six approved repository TTFs. No fonts are embedded.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
const root=dirname(dirname(fileURLToPath(import.meta.url)));
const DIR="ship-imports-pending/shadow-patrol-cruiser-v1-2e-wa";
const ID="shadow-patrol-cruiser-v1-2e-wa";
const SOURCE_BLOB="af817979a24afe83ba1e164301e97f8716cfdd8f";
export const FONT_SPECS=[
  [
    "City",
    "city-medium.ttf",
    "deb1c0b949303da29b843373c92d3c6f49e54a3c"
  ],
  [
    "City Medium Italic",
    "City MediumItalic.ttf",
    "bec3e32a27b21c6c8df318825f99a31df2bc2f8d"
  ],
  [
    "Badloc ICG",
    "Badloc ICG.ttf",
    "7b60d01a69079cc931e64728ebcdf22af9146e69"
  ],
  [
    "Engravers Gothic BT",
    "EngraversGothic BT Regular.ttf",
    "42cd33f8e3dd93b4e1280d0248c4c649e0e33429"
  ],
  [
    "Omni Black",
    "OmniBlackRegular.ttf",
    "3a1139d60f1b6964967a7e47dffd268d1199e763"
  ],
  [
    "OCR-A BT",
    "OCR-a___.ttf",
    "db55007abff81677a1067ea274d1bc5b1e242a7f"
  ]
];
const EXPECTED={"City":72,"Engravers Gothic BT":26,"Badloc ICG":2,"OCR-A BT":3,"Omni Black":14,"City Medium Italic":4};
function fontInfo(bytes){
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),u16=p=>d.getUint16(p),s16=p=>d.getInt16(p),u32=p=>d.getUint32(p),tables={};
 for(let i=0;i<u16(4);i++){const p=12+16*i;tables[String.fromCharCode(...bytes.slice(p,p+4))]={off:u32(p+8),len:u32(p+12)};}
 for(const k of ['head','maxp','loca','glyf','cmap'])if(!tables[k])throw Error('Missing TTF table '+k);
 const head=tables.head.off,loca=tables.loca.off,glyf=tables.glyf.off,cmap=tables.cmap.off,long=s16(head+50)===1,units=u16(head+18);
 const formats=[];for(let i=0;i<u16(cmap+2);i++){const p=cmap+4+i*8,off=cmap+u32(p+4),format=u16(off);if(format===4||format===12)formats.push({platform:u16(p),encoding:u16(p+2),off,format});}
 const chosen=formats.find(t=>t.platform===3&&t.encoding===10&&t.format===12)||formats.find(t=>t.platform===3&&t.encoding===1&&t.format===4)||formats.find(t=>t.platform===0)||formats[0];if(!chosen)throw Error("No Unicode cmap");
 function glyphIndex(c){let p=chosen.off;if(chosen.format===12){for(let i=0;i<u32(p+12);i++){let k=p+16+i*12;if(c>=u32(k)&&c<=u32(k+4))return u32(k+8)+c-u32(k);}return 0;}
  let n=u16(p+6)/2,e=p+14,start=e+2*n+2,delta=start+2*n,ro=delta+2*n;
  for(let i=0;i<n;i++)if(c<=u16(e+2*i)&&c>=u16(start+2*i)){let q=u16(ro+2*i);if(!q)return (c+s16(delta+2*i))&65535;let g=u16(ro+2*i+q+2*(c-u16(start+2*i)));return g?(g+s16(delta+2*i))&65535:0;}return 0;
 }
 const glyphOffset=g=>glyf+(long?u32(loca+4*g):2*u16(loca+2*g));
 function contours(g,seen=[]){
  if(g<0||g>=u16(tables.maxp.off+4)||seen.includes(g))throw Error("Invalid or recursive glyph "+g);
  let p=glyphOffset(g);if(p===glyphOffset(g+1))return [];const count=s16(p);p+=10;
  if(count>=0){const ends=Array.from({length:count},(_,i)=>u16(p+2*i));p+=count*2;const il=u16(p);p+=2+il;const n=count?ends[count-1]+1:0,flags=[];
   while(flags.length<n){const f=bytes[p++];flags.push(f);if(f&8){const repeat=bytes[p++];for(let i=0;i<repeat;i++)flags.push(f);}}
   if(flags.length!==n)throw Error("Point flags mismatch");
   const xs=[],ys=[];let x=0,y=0;
   for(const f of flags){if(f&2){const a=bytes[p++];x+=f&16?a:-a;}else if(!(f&16)){x+=s16(p);p+=2;}xs.push(x);}
   for(const f of flags){if(f&4){const a=bytes[p++];y+=f&32?a:-a;}else if(!(f&32)){y+=s16(p);p+=2;}ys.push(y);}
   let k=0;return ends.map(end=>{const a=[];for(;k<=end;k++)a.push({x:xs[k],y:ys[k],on:!!(flags[k]&1)});return a;});
  }
  const out=[];let flags;
  do{flags=u16(p);const component=u16(p+2);p+=4;const words=!!(flags&1),xy=!!(flags&2),a=words?(xy?s16(p):u16(p)):(xy?d.getInt8(p):bytes[p]),b=words?(xy?s16(p+2):u16(p+2)):(xy?d.getInt8(p+1):bytes[p+1]);p+=words?4:2;
   let xx=1,yy=1,yx=0,xyM=0;const f2=()=>{const n=s16(p)/16384;p+=2;return n;};
   if(flags&8)xx=yy=f2();else if(flags&64){xx=f2();yy=f2();}else if(flags&128){xx=f2();xyM=f2();yx=f2();yy=f2();}
   const child=contours(component,[...seen,g]).map(row=>row.map(q=>({x:xx*q.x+yx*q.y,y:xyM*q.x+yy*q.y,on:q.on})));
   let dx=a,dy=b;if(!xy){const first=out.flat()[a],second=child.flat()[b];if(!first||!second)throw Error("Composite point reference invalid");dx=first.x-second.x;dy=first.y-second.y;}else if(flags&2048){dx=xx*a+yx*b;dy=xyM*a+yy*b;}
   if(flags&4){dx=Math.round(dx);dy=Math.round(dy);}out.push(...child.map(row=>row.map(q=>({...q,x:q.x+dx,y:q.y+dy}))));
  }while(flags&32);return out;
 }
 function path(g){const fmt=x=>String(Math.round(x*1e6)/1e6),pt=p=>fmt(p.x)+' '+fmt(p.y);return contours(g).map(c=>{if(!c.length)return '';const expanded=[];for(let i=0;i<c.length;i++){const a=c[i],b=c[(i+1)%c.length];expanded.push(a);if(!a.on&&!b.on)expanded.push({x:(a.x+b.x)/2,y:(a.y+b.y)/2,on:true});}const i=expanded.findIndex(p=>p.on);if(i<0)throw Error("No on-curve point");const q=[...expanded.slice(i),...expanded.slice(0,i)],start=q[0],arr=[...q,start];let s='M'+pt(start);for(let j=1;j<arr.length;j++){if(arr[j].on)s+='L'+pt(arr[j]);else{if(!arr[j+1]?.on)throw Error("Unresolved quadratic point");s+='Q'+pt(arr[j])+' '+pt(arr[++j]);}}return s+'Z';}).join('');}
 return {units,glyphIndex,path};
}
function attr(s,k){return s.match(new RegExp('(?:^|\\s)'+k+'="([^"]*)"'))?.[1];}
function decodeXml(s){return s.replace(/&(amp|lt|gt|quot|apos|#x[0-9a-f]+|#[0-9]+);/gi,(_,e)=>e[0]==="#"?String.fromCodePoint(e[1]==="x"?parseInt(e.slice(2),16):Number(e.slice(1))):({amp:"&",lt:"<",gt:">",quot:'"',apos:"'"})[e]);}
function esc(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
function restoreArtwork(src,fontBytes,{expected=EXPECTED,transforms=['matrix(1 0 -0 1 0 793)']}={}){
 if(!src.includes('viewBox="0 0 612 792"'))throw Error("Wrong source coordinates");
 const fonts=Object.fromEntries(Object.entries(fontBytes).map(([k,b])=>[k,fontInfo(b)])),defs=new Map(),counts={},characters={},placements=[];
 const tag=/<text\b([^>]*)><tspan\b([^>]*)>([^<]*)<\/tspan><\/text>/g;
 const matches=[...src.matchAll(tag)],expectedTotal=Object.values(expected).reduce((a,b)=>a+b,0);if(matches.length!==expectedTotal||(src.match(/<text\b/g)||[]).length!==expectedTotal)throw Error("Unexpected source text layout");
 for(const m of matches){
  const [,attrs,span,encoded]=m,family=attr(attrs,'font-family'),font=fonts[family],size=Number(attr(attrs,'font-size')),transform=attr(attrs,'transform'),fill=attr(attrs,'fill'),xs=attr(span,'x')?.split(/\s+/),ys=attr(span,'y')?.split(/\s+/),chars=Array.from(decodeXml(encoded));
  if(!font||!Number.isFinite(size)||size<=0||!transforms.includes(transform)||!fill||!xs||!ys||xs.length!==chars.length||![1,chars.length].includes(ys.length)||[...xs,...ys].some(x=>!Number.isFinite(Number(x))))throw Error("Invalid source glyph placement");
  counts[family]=(counts[family]??0)+1;characters[family]=(characters[family]??0)+chars.length;
  let live='',staticMarkup='';
  for(let i=0;i<chars.length;i++){
   const c=chars[i],x=xs[i],y=ys.length===1?ys[0]:ys[i],blank=/^\s$/.test(c);
   live+='<tspan x="'+x+'" y="'+y+'"'+(blank?' fill="none" stroke="none" data-scs-spacing="true"':'')+'>'+esc(c)+'</tspan>';
   if(blank)continue;
   const code=c.codePointAt(0),gid=font.glyphIndex(code),key=family+'|'+code;
   if(!gid)throw Error("Missing source glyph: "+family+" "+c);
   if(!defs.has(key)){const path=font.path(gid);if(!path)throw Error("Empty visible glyph: "+family+" "+c);defs.set(key,{id:'patrol-glyph-'+defs.size,family,code,path});}
   const s=size/font.units;
   staticMarkup+='<use xlink:href="#'+defs.get(key).id+'" transform="matrix('+s+' 0 0 '+(-s)+' '+x+' '+y+')"/>';
  }
  placements.push({live:'<text'+attrs+' font-kerning="none" font-variant-ligatures="none">'+live+'</text>',schematic:'<g fill="'+fill+'" transform="'+transform+'" data-scs-outlined-text="true">'+staticMarkup+'</g>'});
 }
 for(const [family,count] of Object.entries(expected))if(counts[family]!==count)throw Error("Font count mismatch "+family);
 if(Object.keys(counts).length!==Object.keys(expected).length)throw Error('Unexpected source font family');
 let i=0;const live=src.replace(tag,()=>placements[i++].live);i=0;
 const paths=[...defs.values()].map(g=>'<path id="'+g.id+'" data-font-family="'+esc(g.family)+'" data-codepoint="'+g.code+'" d="'+g.path+'"/>').join('');
 const schematic=src.replace(tag,()=>placements[i++].schematic).replace(/<svg\b[^>]*>/,m=>m+'<defs>'+paths+'</defs>');
 return {live,schematic,report:{fontCounts:counts,characterCounts:characters,sourceTextElements:matches.length,uniqueOutlinedGlyphs:defs.size}};
}
export {restoreArtwork};
export function rebuildPatrolArtwork({check=false}={}){
 const gitHash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
 const file=resolve(root,DIR,'source-artwork.svg'),source=readFileSync(file);
 if(gitHash(source)!==SOURCE_BLOB)throw Error('Original source SVG fingerprint mismatch');
 const fonts=Object.fromEntries(FONT_SPECS.map(([family,name,sha])=>{const b=readFileSync(resolve(root,'public/fonts',name));if(gitHash(b)!==sha)throw Error('Reviewed font changed: '+family);return [family,b];}));
 const out=restoreArtwork(source.toString('utf8'),fonts);
 for(const [name,svg] of [[ID+'-live.svg',out.live],[ID+'-v1-schematic.svg',out.schematic]]){
  const path=resolve(root,DIR,name);if(check){if(readFileSync(path,'utf8')!==svg)throw Error('Artwork mismatch '+name);}else writeFileSync(path,svg);
 }
 return out.report;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(JSON.stringify(rebuildPatrolArtwork({check:process.argv.includes('--check')}),null,2));
