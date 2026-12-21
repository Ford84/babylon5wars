// Rebuild only the artwork layer of the reviewed Confederation layout.
// Keep the text, firing arcs, badges, shield counters and physical IDs intact.
import {placeVector} from './index.mjs';
import ship from '../../shared/ships/confederation/confederation-constellation-v1-2e-st.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const body=(id,dx=0,dy=0)=>placeVector(id,{layers:['body'],dx,dy}).svg;
// Knock out hull edges behind the refit labels without moving their glyphs.
const labelClearance=[[241,550,26],[385,550,26],[181,441.5,22],[450,441.5,22],
 [220,280.5,22],[406,280.5,22],[212,671,22],[255,671,22],[371,671,22],[414,671,22]]
 .map(([x,y,w])=>'<rect x="'+(x-w/2)+'" y="'+(y-6.5)+'" width="'+w+'" height="7.5" fill="white"/>').join('');
const hull='<g data-source-vector="131">'+body('hull.constellation')+labelClearance+'</g>';
const round=n=>+n.toFixed(4);

// Author variants by moving specific seams in PDF space. Keep the registered
// line weights and curves. Only the source body is imported, never its cells.
function variant(id,x,y){
 const paths=body(id).match(/<path [^>]+\/>/g);
 return paths.map((path,index)=>{
  const d=path.match(/ d="([^"]+)"/)[1];
  if(/^M[\d.]+ [\d.]+$/.test(d))return ''; // PDF move without paint
  if(/[^MHVCLZ\d. ]/.test(d))throw Error('Review path commands for '+id);
  let axis=0,cmd;
  const mapped=d.replace(/[MHVCLZ]|[\d.]+/g,t=>{
   if(/[A-Z]/.test(t)){cmd=t;axis=0;return t;}
   const vertical=cmd==='V'||(cmd!=='H'&&axis++%2);
   return round(vertical?y(+t,index):x(+t,index));
  });
  return path.replace(/transform="[^"]+" /,'')
   .replace(' d="'+d+'"',' d="'+mapped+'"');
 }).join('');
}

function assembly(s){
 const [left,top]=s.damageBoxes[0].rect;
 const centre=left+s.rows[0]*3.375;
 const id=s.id;
 const wrap=(source,svg)=>'<g data-source-vector="'+source+'">'+svg+'</g>';
 const adapt=(source,x,y)=>wrap(source,variant(source,x,y));
 switch(id){
  case 'hangar':return wrap('hangar',body('hangar',-79.06,-218.5));
  case 'reactor':return wrap('reactor',body('reactor',2,-17.4092));
  case 'engine':return wrap('engine',body('engine',-3.61,-16.45));
  case 'command':return adapt('command',x=>x-2+(x<313?5:-5),y=>792-y-7+(y>413?5:-5));
  case 'sensors':return adapt('sensor',x=>x+4,y=>792-y-6.67-(y<400?11:0));
  case 'regen_generator':return adapt('shield-generator',(x,i)=>393+(x-393)*(i>=2?1.11:1.13),
   (y,i)=>i>=2?389-(y-390.45)*.79:y>424?350.5:390-(y-389.62));
  case 'jump_aft_centre':return adapt('jump-engine.vorchan',x=>x+2.375+(x<310?-4:4),
   y=>y>162?406-(y-162)*.55:y<126?436+(126-y)*.48:406+(162-y)*30/36);
  case 'tractor':return adapt('tractor',x=>400+(x-236.36)*.66,
   y=>y>309?462-(y-309)*.31:481.5-(y-291.21)*19.5/18);
 }
 if(id.startsWith('warp_')){
  // Widen the shaft for five columns, shorten the straight run for nine rows.
  return adapt('warp-engine.1',x=>centre+(x-205.1)*1.43,
   y=>y>=250?561-(y-250)*.78:y>=151?631-(y-151)*70/99:631+(151-y)*.72);
 }
 if(id.startsWith('aft_thrust_')){
  return adapt('thruster.1',x=>centre+x-272.66,y=>792-y+.7+(y<200?4:0));
 }
 if(id.startsWith('hybrid_')||id.startsWith('regen_')){
  // The two projector types face opposite directions on the reviewed refit.
  const hybrid=id.startsWith('hybrid_');
  return adapt('deflector.1',(x,i)=>centre+(x-191.28)*(i>=2?1.03:1.2),
   y=>hybrid?top+23-(y-466.98)-(y>480?3:0):
    top-4.75+(y<=489.48?(y-466.98)*.88:19.8+(y-489.48)*.48));
 }
 if(id.startsWith('phaser_')){
  const aft=+id.slice(7)>=4;
  return adapt('medium-phaser.1',x=>centre+x-226.37,y=>{
   const offset=y>528?-(y-528)*.79:(528-y)*.82;
   return aft?top+22-offset:top-2+offset;
  });
 }
 if(id.startsWith('photon_')){
  const aft=id==='photon_aft';
  return adapt('photon-torpedo.1',x=>centre+x-300.2041,y=>{
   const offset=y>575?-(y-575)*.82:(575-y)*.88;
   return aft?top+32-offset:top-2+offset;
  });
 }
 // The conversion has its own pulse interceptor symbols. Neither is a Mk I.
 if(s.kind==='structure'||/^(heavy_)?interceptor_/.test(id))return null;
 throw Error('Unreviewed system '+id);
}

// The printed recognition key uses miniatures of the same assembled bodies.
// Source paint keys identify the slots in the existing two editions.
const key={
 904:['aft_thrust_1',279,582,542,.30],
 639:['regen_generator',393,370,647.4,.29],
 860:['hybrid_0',220,298,665,.38],
 493:['regen_0',191,349,683,.38],
 289:['warp_1',201,595,700.85,.19]
};
function legend(svg,systems){
 return svg.replace(/<path data-source-vector="(904|639|860|493|289)" [^>]+\/>|<g data-key-slot="(\d+)"[\s\S]*?<\/g><\/g>/g,
  (_,old,current)=>{
   const slot=old??current;
   const [id,x,y,baseline,scale]=key[slot];
   const art=assembly(systems.get(id)).replaceAll('stroke-width=".75"','stroke-width="'+round(.56/scale)+'"');
   return '<g data-key-slot="'+slot+'" transform="translate(31 '+baseline+') scale('+scale+') translate(-'+x+' -'+y+')">'+art+'</g>';
  }).replace(/<path data-source-vector="291" [^>]+\/>/g,'');
}

// Damage markers consume a prefix of each production track in array order.
// Emit the physical cells in that same order, independent of SVG paint order.
function damageTrack(system){
 const {id,boxes,damageBoxes,rows}=system;
 if(damageBoxes.length!==boxes||rows.reduce((n,r)=>n+r,0)!==boxes)
  throw Error('Incomplete track '+id);
 return damageBoxes.map((box,i)=>{
  const [x,y,r,b]=box.rect;
  if(box.id!==id+':'+(i+1)||r-x!==6.75||b-y!==6.75)
   throw Error('Invalid damage cell '+box.id);
  return '<rect data-damage-box-id="'+box.id+'" x="'+x+'" y="'+y+'" width="6.75" height="6.75" data-system-id="'+id+'" data-box-number="'+(i+1)+'"/>';
 }).join('\n');
}

export function convert(svg){
 const systems=new Map(ship.scs.systems.map(s=>[s.id,s]));
 const start=svg.search(/<(?:path|g) data-source-vector="131"/);
 const end=svg.indexOf('<g data-scs-vector="shield-facing.forward"');
 if(start<0||end<=start)throw Error('Missing Constellation hull');
 svg=svg.slice(0,start)+hull+'\n'+svg.slice(end);
 const last=svg.lastIndexOf('<rect data-damage-box-id=');
 if(last<0)throw Error('Missing damage tracks');
 svg=svg.slice(0,last)+legend(svg.slice(last),systems);
 const stroke=placeVector('damage-box').svg.match(/stroke-width="([^"]+)"/)[1];
 const result=svg.replace(/(<g data-component="([^"]+)">\n)([\s\S]*?)<g stroke="#231f20" stroke-width="[^"]+" fill="white">\s*(?:<rect data-damage-box-id="[^"]+"[^>]*\/>\s*)*<\/g>/g,
  (_,open,id,old)=>{
   const s=systems.get(id);
   if(!s||!systems.delete(id))throw Error('Unexpected track '+id);
   const art=assembly(s);
   return open+(art===null?old:art+'\n')+'<g stroke="#231f20" stroke-width="'+stroke+'" fill="white">\n'+damageTrack(s)+'\n</g>';
  });
 if(systems.size)throw Error('Missing tracks '+[...systems.keys()]);
 return result;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 for(const suffix of ['live','v1-schematic']){
  const file=new URL('../../public/images/confederation-constellation-'+suffix+'.svg',import.meta.url);
  const input=readFileSync(file,'utf8'),output=convert(input);
  if(process.argv.includes('--check')){
   if(output!==input)throw Error('Stale '+suffix);
  }else writeFileSync(file,output);
 }
}
