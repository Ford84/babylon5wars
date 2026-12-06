// Rebuild the verified Rolatha reference artwork without changing source positions.
// Source: Minbari/Raiders-2/minbari rolatha freighter.pdf, Version 1: 2E/RP2.
// Original PDF SHA-256: 01442ca6838639753d39a830e8a0c266588e8552a21c037e08f7fdbe4636df33.
// PDF ToUnicode for EngraversGothicBT incorrectly shifts codes by +32;
// the visually printed digits and A/B labels are used, not extracted U/T/etc.
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const groups=[
  [
    "city",
    9.75,
    "FORWAD HITSPMYEN"
  ],
  [
    "city",
    6.75,
    "1-6: RetroThus78FinCa9g2Sc0PIMAYH/bd3Bm45E&lD+ypxf"
  ],
  [
    "engravers",
    11.25,
    "5432"
  ],
  [
    "engravers",
    9,
    "54?82AB"
  ],
  [
    "engravers",
    6,
    "684"
  ],
  [
    "badloc",
    32,
    "Minbar RolthFeg"
  ],
  [
    "city",
    13,
    "MANEUVRIGSPCOBT LH"
  ],
  [
    "city",
    9,
    "Turn Cost:1xSpedDlayAc/3hPiv2+RMmI90V8gF65JNwfb4EBG7W"
  ],
  [
    "badloc",
    12,
    "Name: _Countr"
  ],
  [
    "city",
    4,
    "TMC"
  ],
  [
    "city",
    6,
    " &20WARNEBOS.PMIGTDHCYFLU"
  ],
  [
    "omni",
    11.25,
    "FORWADTPIMY21SB"
  ],
  [
    "city",
    7.5937,
    "ThrusteC &SnoEgiRacHBmF"
  ],
  [
    "city",
    10.125,
    "ICON REGT"
  ],
  [
    "city",
    12.6562,
    "SENOR DAT"
  ],
  [
    "city",
    9.492,
    "Defnsiv EWTargt#123456"
  ],
  [
    "city",
    7,
    "Version1:2E/RP"
  ],
  [
    "engravers",
    6.75,
    "1"
  ],
  [
    "city",
    10,
    "Fusion Ca"
  ],
  [
    "ocr",
    7.8125,
    "Sped 1234567890TurnCostDlay"
  ]
];
const fontPaths={
  "city": "public/fonts/city-medium.ttf",
  "engravers": "public/fonts/EngraversGothic BT Regular.ttf",
  "badloc": "public/fonts/Badloc ICG.ttf",
  "omni": "public/fonts/OmniBlackRegular.ttf",
  "ocr": "public/fonts/OCR-a___.ttf"
};
function fontReader(bytes){
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),u=p=>v.getUint16(p),i=p=>v.getInt16(p),w=p=>v.getUint32(p),tables={};
 for(let j=0;j<u(4);j++){const p=12+16*j;tables[String.fromCharCode(...bytes.slice(p,p+4))]=w(p+8);}
 const c=tables.cmap,ms=[];
 for(let j=0;j<u(c+2);j++){let p=c+4+8*j,o=c+w(p+4);ms.push({platform:u(p),encoding:u(p+2),format:u(o),o});}
 const mapping=ms.find(m=>m.platform===3&&m.encoding===1&&m.format===4)??ms.find(m=>m.platform===0&&m.format===4)??ms.find(m=>m.format===4);
 if(!mapping||tables.glyf===undefined)throw Error('Expected TrueType Unicode outlines');
 const o=mapping.o,n=u(o+6)/2,end=o+14,start=end+2*n+2,delta=start+2*n,ro=delta+2*n;
 function glyph(cp){for(let j=0;j<n;j++)if(cp>=u(start+2*j)&&cp<=u(end+2*j)){const r=u(ro+2*j),d=i(delta+2*j);if(!r)return(cp+d)&65535;const g=u(ro+2*j+r+2*(cp-u(start+2*j)));return g?(g+d)&65535:0;}return 0;}
 const head=tables.head,loc=tables.loca,g=tables.glyf,wide=i(head+50)===1,units=u(head+18);
 function outline(ch){
  const id=glyph(ch.codePointAt(0));
  if(!id)throw Error('Missing source character '+ch);
  let p=g+(wide?w(loc+id*4):u(loc+id*2)*2),q=g+(wide?w(loc+(id+1)*4):u(loc+(id+1)*2)*2);
  if(p===q)return '';
  const contours=i(p);if(contours<0)throw Error('Unexpected composite glyph '+ch);
  const ends=Array.from({length:contours},(_,j)=>u(p+10+2*j));p+=10+contours*2;
  const instructionLength=u(p);p+=2+instructionLength;
  const count=ends.at(-1)+1,flags=[];
  while(flags.length<count){const f=bytes[p++];flags.push(f);if(f&8){const repetitions=bytes[p++];for(let k=0;k<repetitions;k++)flags.push(f);}}
  if(flags.length!==count)throw Error('Malformed glyph flags');
  const pts=flags.map(f=>({on:Boolean(f&1),x:0,y:0}));
  let x=0,y=0;
  for(let j=0;j<count;j++){const f=flags[j];if(f&2)x+=(f&16?1:-1)*bytes[p++];else if(!(f&16)){x+=i(p);p+=2;}pts[j].x=x;}
  for(let j=0;j<count;j++){const f=flags[j];if(f&4)y+=(f&32?1:-1)*bytes[p++];else if(!(f&32)){y+=i(p);p+=2;}pts[j].y=y;}
  if(p>q)throw Error('Glyph read past end');
  const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2,on:true}),xy=p=>p.x+' '+p.y;
  let d='',from=0;
  for(const last of ends){
   const c=pts.slice(from,last+1);from=last+1;if(!c.length)continue;
   let first=c[0],tail=c.at(-1),initial,seq;
   if(first.on){initial=first;seq=c.slice(1);}
   else if(tail.on){initial=tail;seq=c.slice(0,-1);}
   else{initial=mid(tail,first);seq=c;}
   d+='M'+xy(initial);let off=null;
   for(const pt of [...seq,initial]){
    if(pt.on){d+=off?'Q'+xy(off)+' '+xy(pt):'L'+xy(pt);off=null;}
    else{if(off)d+='Q'+xy(off)+' '+xy(mid(off,pt));off=pt;}
   }
   d+='Z';
  }
  return d;
 }
 return {outline,units};
}
function sequenceHash(svg){const uses=[...svg.matchAll(/<use xlink:href="(#glyph-\d+-\d+)" x="([^"]+)" y="([^"]+)"\/>/g)];let h=2166136261;for(const c of uses.map(x=>x.slice(1).join(':')).join('\n'))h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return {count:uses.length,hash:h};}
function repair(svg,fonts,groups){
 const fingerprint=sequenceHash(svg);if(fingerprint.count!==1493||fingerprint.hash!==0x4b397615)throw Error('Unverified Rolatha source positions');
 let changed=0;
 const result=svg.replace(/<g id="glyph-(\d+)-(\d+)"(?:[^>]*)>[\s\S]*?<\/g>/g,(_all,gid,index)=>{
  const g=groups[Number(gid)],ch=g&&Array.from(g[2])[Number(index)];
  if(ch===undefined)throw Error('Unreviewed glyph '+gid+'-'+index);
  const font=fonts[g[0]],d=font.outline(ch),s=Number((g[1]/font.units).toPrecision(14)),escaped=ch.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
  changed++;
  return '<g id="glyph-'+gid+'-'+index+'" data-source-character="'+escaped+'" data-scs-font="'+g[0]+'">'+(d?'<path transform="scale('+s+' '+(-s)+')" d="'+d+'"/>':'')+'</g>';
 });
 if(changed!==336)throw Error('Expected 336 glyph definitions, got '+changed);
 const stripped=s=>s.replace(/<g id="glyph-\d+-\d+"(?:[^>]*)>[\s\S]*?<\/g>/g,'');
 if(stripped(svg)!==stripped(result))throw Error('Non-text geometry changed');
 return result;
}

export function rebuildRolatha(svg){const fonts=Object.fromEntries(Object.entries(fontPaths).map(([k,p])=>[k,fontReader(readFileSync(new URL('../'+p,import.meta.url)))]));return repair(svg,fonts,groups);}
export {sequenceHash};
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){const path=new URL('../public/images/rolatha-reference-schematic.svg',import.meta.url);writeFileSync(path,rebuildRolatha(readFileSync(path,'utf8')));}
