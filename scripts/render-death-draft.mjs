import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import h from '../shared/ships/death/death-four-horsemen-draft.mjs';
const dir=fileURLToPath(new URL('../public/images/',import.meta.url));
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const color={weapon:'#bf7635',structure:'#8b9caa',thruster:'#709db4',hangar:'#88a887',reactor:'#c28486'};
const rect=(r,attrs)=>'<rect x="'+r[0]+'" y="'+r[1]+'" width="'+(r[2]-r[0])+'" height="'+(r[3]-r[1])+'" '+attrs+'/>';
const label=(x,y,s,size=10,attrs='')=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" '+attrs+'>'+esc(s)+'</text>';
let cells='';
for(const s of h.scs.systems){
 cells+='<g id="system-'+esc(s.id)+'" data-system-ref="'+esc(s.id)+'"><title>'+esc(s.id+' · '+s.boxes+' boxes · armour '+s.armour)+'</title>';
 for(const b of s.damageBoxes)cells+=rect(b.rect,'data-cell-id="'+esc(b.id)+'" fill="'+(color[s.kind]??'#b8a5c8')+'" stroke="#263746" stroke-width=".45"');
 cells+='</g>';
}
for(const track of h.smallCraftDamageTracks.ordinaryShuttles)for(const b of track)
 cells+=rect(b.rect,'data-cell-id="'+esc(b.id)+'" fill="#a4b9c4" stroke="#263746" stroke-width=".45"');
const start='<svg xmlns="http://www.w3.org/2000/svg" width="612" height="792" viewBox="0 0 612 792">';
const top='<g font-family="Arial,sans-serif" fill="#203446">'+label(25,32,'DEATH',24,'font-weight="bold"')+
 label(25,50,'Four Horsemen · modified Battlewagon',12)+label(25,68,'PROVISIONAL CONVERSION  /  2258',10,'fill="#895022"')+
 label(200,28,'540 hull boxes  ·  30 shuttle boxes',11)+label(200,45,'18 Delta-V2  ·  3 light shuttles',11)+
 label(200,62,'Elite crew  ·  geometry and routing unverified',10)+'</g>';
const legend='<g font-family="Arial,sans-serif" fill="#203446">'+label(20,140,'Damage tracks',12,'font-weight="bold"')+
 Object.entries(color).map(([k,c],i)=>rect([20,151+i*17,30,161+i*17],'fill="'+c+'" stroke="#263746" stroke-width=".5"')+label(36,160+i*17,k,10)).join('')+
 label(20,255,'Weapon mounts',11,'font-weight="bold"')+
 ['Fore  8','Port  3','Starboard  3','Aft  6'].map((s,i)=>label(20,273+i*15,s,10)).join('')+'</g>';
const footer='<g font-family="Arial,sans-serif" fill="#895022">'+label(20,784,'DRAFT · Cell positions and armour are proposed. Source does not specify B5 Wars geometry.',9)+'</g>';
const svg=start+'<rect width="612" height="792" fill="#f5f4ef"/>'+top+legend+cells+footer+'</svg>';
writeFileSync(dir+'death-four-horsemen-v2-schematic.svg',svg);
writeFileSync(dir+'death-four-horsemen-v2-live.svg',svg);
writeFileSync(dir+'death-four-horsemen-v2-damage-overlay.svg',start+'<desc>Provisional Death damage cells</desc>'+cells+'</svg>');
