// Non-destructive game-configuration annotations for dated shared source sheets.
export function refitOverlay(parent,variant,schematic,original){
 const year=variant.servicePeriod?.start;
 if(variant.historicalRefitOf!==parent.id||variant.source.sha256!==parent.source.sha256||!Number.isInteger(year)||!variant.id.endsWith('-'+year))throw Error('Unverified refit source: '+variant.id);
 if(!/<\/svg>\s*$/.test(original)||original.includes('id="game-refit-configuration"'))throw Error('Unexpected SVG');
 const glyphs=[...schematic.matchAll(/<path id="correct-font-outline-\d+" d="([^"]+)"/g)].map(m=>m[1]);
 const starts={R:'M507 240V94H567V0',e:'M147 200V85H302',f:'M180 612V463H254',i:'M180 464V88H237',t:'M176 606V464H248',':':'M81 407Q81 430',0:'M227 709H322',1:'M347 721V94',2:'M168 192V94H371',5:'M186 612V445',6:'M172 499V398H326',7:'M374 612H164',8:'M482 560V479',9:'M368 207V308'};
 const widths={R:583,e:437,f:271,i:250,t:271,':':229,' ':271};
 const label='Refit: '+year;let x=18;
 const lettering=[...label].map(c=>{const pos=x;x+=(widths[c]??542)*.009;if(c===' ')return '';const d=glyphs.find(p=>p.startsWith(starts[c]));if(!d)throw Error('Missing City glyph '+c+' in '+parent.id);return '<path d="'+d+'" transform="matrix(.009 0 0 -.009 '+pos.toFixed(4)+' 14)" />';}).join('');
 const cells=h=>new Map(h.scs.systems.flatMap(s=>s.damageBoxes.map(b=>[b.rect.map(v=>Math.round(v*50)/50).join(','),b.rect])));
 const a=cells(parent),b=cells(variant);
 const only=(u,v)=>[...u.entries()].filter(([k])=>!v.has(k)).map(([,r])=>r);
 const added=only(b,a),removed=only(a,b);
 const boxes=(rs,color,dash)=>rs.map(([x,y,x2,y2])=>'<rect x="'+x+'" y="'+y+'" width="'+(x2-x).toFixed(4)+'" height="'+(y2-y).toFixed(4)+'" fill="none" stroke="'+color+'" stroke-width=".6"'+(dash?' stroke-dasharray="1.4 1.1"':'')+' />').join('');
 const overlay='\n<g id="game-refit-configuration" data-hull-id="'+variant.id+'" data-refit-year="'+year+'" aria-label="'+label+'"><title>'+label+'; original printed sheet preserved; solid blue marks added active cells, dashed grey marks inactive original cells.</title><g fill="#222">'+lettering+'</g>'+boxes(added,'#244f80',false)+boxes(removed,'#777777',true)+'</g><!-- end game-refit-configuration -->\n';
 return {svg:original.replace(/<\/svg>(\s*)$/,overlay+'</svg>$1'),added:added.length,removed:removed.length};
}
