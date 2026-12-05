export const HISTORICAL_SOURCES=[
  {
    "slug": "accelerator-primus",
    "version": 1,
    "id": "centauri-accelerator-primus-v1-2e-s5",
    "from": 2090,
    "to": 2205,
    "x": 110.25,
    "staticY": 168.5,
    "liveY": -624.5,
    "conditional": "Unreliable (After 2205)",
    "traits": [
      "vulnerable-to-criticals"
    ],
    "lines": [
      "Vulnerable to Criticals"
    ],
    "common": []
  },
  {
    "slug": "kendari-upgraded",
    "version": 2,
    "id": "centauri-kendari-upgraded-v2-2e-sf2",
    "from": 2193,
    "to": 2195,
    "x": 111.2812,
    "staticY": 188.75891,
    "liveY": -603.2411,
    "conditional": "Unreliable (After 2195):",
    "traits": [
      "vulnerable-to-criticals",
      "ablated-armour",
      "sluggish"
    ],
    "lines": [
      "Vulnerable to Criticals",
      "Ablated Armor",
      "Sluggish"
    ],
    "common": [
      "Restricted Deployment (10%)",
      "ELINT Ship"
    ]
  }
];
export function deriveSheets(c,staticSvg,liveSvg,late){
 const label='Service: '+(late?String(c.to+1)+'+':c.from+'-'+c.to);
 const glyphs=[...staticSvg.matchAll(/<use data-text="([^"]*)" xlink:href="#(font_1_[^"]*)" transform="matrix\(([^)]*)\)" fill="#231f20"\/>/g)].map(m=>({raw:m[0],char:m[1],font:m[2],t:m[3].split(',').map(Number),index:m.index}));
 const glyphMap=new Map(),advances=new Map();
 for(let i=0;i<glyphs.length;i++){const a=glyphs[i],b=glyphs[i+1];glyphMap.set(a.char,a.font);if(b&&a.t[0]>0&&a.t[1]===0&&a.t[2]===0&&a.t[0]===b.t[0]&&a.t[5]===b.t[5]&&b.index-a.index-a.raw.length<=2){const width=(b.t[4]-a.t[4])/a.t[0];if(width>0.08&&width<1.2){if(!advances.has(a.char))advances.set(a.char,[]);advances.get(a.char).push(width);}}}
 const at=y=>glyphs.filter(g=>g.t[0]===9&&Math.abs(g.t[5]-y)<0.001&&g.t[4]>=c.x-0.01&&g.t[4]<204);
 const removeRow=(svg,row,expected,replacement='')=>{if(row.map(g=>g.char).join('')!==expected)throw Error('Unexpected glyph row: '+row.map(g=>g.char).join(''));const old=row.map(g=>g.raw).join('\n');if(svg.split(old).length!==2)throw Error('Nonunique source glyph row');return svg.replace(old,replacement);};
 let x=c.x;const xs=[],newGlyphs=[];
 for(const ch of label){const font=glyphMap.get(ch),samples=advances.get(ch)?.sort((a,b)=>a-b);if(!font||!samples?.length)throw Error('Missing source glyph/advance '+ch);const pos=String(Math.round(x*100000)/100000);xs.push(pos);newGlyphs.push('<use data-text="'+ch+'" xlink:href="#'+font+'" transform="matrix(9,0,0,-9,'+pos+','+c.staticY+')" fill="#231f20"/>');x+=9*samples[Math.floor(samples.length/2)];}
 if(x>202)throw Error('Service label exceeds notes panel: '+x);
 let schematic=removeRow(staticSvg,at(c.staticY),c.conditional,newGlyphs.join('\n'));
 const replaceText=(svg,expected,replacer)=>{const found=[...svg.matchAll(/<text\b[^>]*>[\s\S]*?<\/text>/g)].map(m=>m[0]).filter(t=>t.includes('>'+expected+'</tspan>'));if(found.length!==1)throw Error('Expected unique editable line: '+expected+' got '+found.length);return svg.replace(found[0],replacer(found[0]));};
 let live=replaceText(liveSvg,c.conditional,t=>t.replace(/<tspan y="[^"]*" x="[^"]*">[^<]*<\/tspan>/,'<tspan y="'+c.liveY+'" x="'+xs.join(' ')+'">'+label+'</tspan>'));
 if(!late)for(const [i,line] of c.lines.entries()){schematic=removeRow(schematic,at(c.staticY+10*(i+1)),'   '+line);live=replaceText(live,'   '+line,()=> '');}
 return {schematic,live,label};
}
export function deriveRecord(c,raw,late){
 if(raw.id!==c.id||raw.serviceYear!==c.from||raw.historicalReliability?.afterYear!==c.to||JSON.stringify(raw.historicalReliability.traits)!==JSON.stringify(c.traits))throw Error('Historical source mismatch '+c.slug);
 const {historicalReliability,...source}=raw;const start=late?c.to+1:c.from,end=late?null:c.to;const period=late?start+'+':start+'-'+end;
 return {...source,schemaVersion:2,id:late?c.id+'-'+start:c.id,name:raw.name+' ('+period+')',servicePeriod:{start,end},...(late?{historicalRefitOf:c.id}:{}),traits:late?[...c.traits]:[],specialNotes:[...c.common,...(late?c.lines:[])],scsImage:'/images/'+c.slug+'-'+start+'-v'+c.version+'-schematic.svg',reuseModel:true,selectable:false,automaticCombatReady:false,verification:{...raw.verification,sourceReviewed:false,readyForCombat:false,manualAcceptancePending:true,blockers:['Historical service-period derivation; final activation evidence required',...(c.slug==='kendari-upgraded'?['Mixed Kendari family deployment rules require Stage 7 acceptance']:[])]}};
}
