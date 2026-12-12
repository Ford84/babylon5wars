// Source-derived draft SCS reconstruction. Does not register or activate.
// WotA pp57–58; retain original non-text vector geometry and unmodified glyph positions.
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {restoreArtwork,FONT_SPECS} from './restore-shadow-patrol-artwork.mjs';
export const IDS=['shadow-patrol-cruiser-v1-2e-wa','shadow-cruiser-v2-2e-sf','shadow-carrier-v2-2e-sf','shadow-dreadnought-v2-2e-sf'];
function metrics(bytes){
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),u16=p=>d.getUint16(p),s16=p=>d.getInt16(p),u32=p=>d.getUint32(p),tables={};
 for(let i=0;i<u16(4);i++){const p=12+16*i;tables[String.fromCharCode(...bytes.slice(p,p+4))]=u32(p+8);}
 const cmap=tables.cmap,formats=[];for(let i=0;i<u16(cmap+2);i++){const p=cmap+4+i*8,off=cmap+u32(p+4),format=u16(off);if([4,12].includes(format))formats.push({platform:u16(p),encoding:u16(p+2),off,format});}
 const chosen=formats.find(t=>t.platform===3&&t.encoding===10&&t.format===12)||formats.find(t=>t.platform===3&&t.encoding===1&&t.format===4)||formats.find(t=>t.platform===0)||formats[0];
 const idx=c=>{let p=chosen.off;if(chosen.format===12){for(let i=0;i<u32(p+12);i++){const k=p+16+i*12;if(c>=u32(k)&&c<=u32(k+4))return u32(k+8)+c-u32(k);}return 0;}let n=u16(p+6)/2,e=p+14,s=e+2*n+2,delta=s+2*n,ro=delta+2*n;for(let i=0;i<n;i++)if(c<=u16(e+2*i)&&c>=u16(s+2*i)){let q=u16(ro+2*i);if(!q)return(c+s16(delta+2*i))&65535;let g=u16(ro+2*i+q+2*(c-u16(s+2*i)));return g?(g+s16(delta+2*i))&65535:0;}return 0;};
 const units=u16(tables.head+18),num=u16(tables.hhea+34);return c=>{const g=idx(c.codePointAt(0));if(!g)throw Error('No glyph '+c);return u16(tables.hmtx+4*Math.min(g,num-1))/units;};
}
export function reconstruct(raw,h,fonts,restore=restoreArtwork){
 const names={'City':'City','City Medium Italic':'City Medium Italic','EngraversGothicBT':'Engravers Gothic BT','Engravers Gothic BT':'Engravers Gothic BT','OmniBlack':'Omni Black','Omni Black':'Omni Black','OCR':'OCR-A BT','OCR-A BT':'OCR-A BT','BadlocICG':'Badloc ICG','Badloc ICG':'Badloc ICG'};
 const italics=new Set(['Special: Fired at jump point','with a base 24 or less to hit.','Scores no damage on ships.','Special: Ignores armor. Can','be divided into multiple','attacks on different targets.','Non-interceptable.','(Special Structure Rules)']);
 const attr=(s,k)=>s.match(new RegExp('(?:^|\\s)'+k+'="([^"]*)"'))?.[1],rep=(s,k,v)=>s.replace(new RegExp(k+'="[^"]*"'),k+'="'+v+'"'),esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'),tag=/<text\b([^>]*)><tspan\b([^>]*)>([^<]*)<\/tspan><\/text>/g;
 const met=Object.fromEntries(Object.entries(fonts).map(([name,bytes])=>[name,metrics(bytes)]));
 const patrol=h.id.includes('patrol'),expected={},changes=[],delta=h.primordialUpgrade.weaponUpgrades.reduce((sum,u)=>sum+(u.from==='light-molecular-slicer-beam'?2:4),0);
 const baseExtra=h.extraPower,extraPower=baseExtra-delta;
 const cardStart=patrol?81:h.id.includes('carrier')?79:h.id.includes('dreadnought')?129:112;
 const cardLines=patrol?[
 ['Molecular',10],['Slicer Beam',10],['Class: Molecular',6.75],['Mode: Raking (15)',6.75],['Dmg, 1 Turn: 8d10+12',6.75],['Dmg, 2 Turns: 12d10+24',6.75],['Dmg, 3 Turns: 16d10+36',6.75],['Range: -1 per 3 hexes',6.75],['Fire Control: +8/+6/+4',6.75],['Intercept Rating: n/a',6.75],['Rate of Fire: 1 per turn',6.75],['Ignores armor. Split fire.',6.75],['Defensive fire permitted.',6.75],['Non-interceptable.',6.75],[' ',6.75]
 ]:[
 ['Heavy Molecular',9],['Slicer Beam',8],['Class: Molecular',6.75],['1T: 8d10+12',6.75],['2T: 16d10+24',6.75],['1-2T: Raking (15) / Piercing',6.75],['3T: 24d10+36',6.75],['3T: Piercing (Standard)',6.75],['FC 1-2T: +8/+6/+4',6.75],['FC 3T: +4/+2/+0',6.75],['Range: -1 per 3 hexes',6.75],['RoF: 1/turn. Split fire.',6.75],['Ignores armor. Defensive fire.',6.75],['Non-interceptable.',6.75]
 ];
 let index=0;
 const modified=raw.replace(tag,(m,a,b,c)=>{
  const i=index++,orig=c.replace(/&#xfffd;/g,' '),old=attr(a,'font-family');let family=names[old];if(!family)throw Error('Unknown original family '+old);
  if(old==='City'&&italics.has(orig))family='City Medium Italic';
  let value=null,size=Number(attr(a,'font-size')),width=1000,x=Number(attr(b,'x').split(/\s+/)[0]),y=Number(attr(b,'y').split(/\s+/)[0]);
  if(family==='Badloc ICG'&&orig.startsWith('Shadow ')&&size===32){value=h.name.replace(' (Primordial)',' Primordial');width=277;}
  else if(orig==='In Service: Ancient'){value='In Service: Primordial';width=81;}
  else if(orig.startsWith('Point Value: ')){value='Point Value: '+h.combatPoints;width=81;}
  else if(orig.startsWith('Extra Power: ')){value=extraPower<0?'Power Shortage: '+(-extraPower):'Extra Power: '+extraPower;width=95;}
  else if(orig.startsWith('Initiative Bonus: ')){value='Initiative Bonus: +'+h.initiativeBonus;width=95;}
  else if(i===cardStart-1){value=patrol?'12':'16';width=12;}
  else if(i>=cardStart&&i<cardStart+cardLines.length){[value,size]=cardLines[i-cardStart];const note=i-cardStart>=(patrol?11:12);family=note?'City Medium Italic':'City';a=a.replace(/\sfont-style="[^"]*"/g,'').replace(/\sfont-weight="[^"]*"/g,'')+' font-style="'+(note?'italic':'normal')+'" font-weight="'+(note?'400':'500')+'"';width=patrol?64:65;}
  else if(orig.includes('Slicer Beam')&&x<106){value=orig.replace('Light Slicer Beam','Slicer Beam');if(!patrol)value=value.replace('Slicer Beam','Heavy Slicer');width=x<30?83:64;}
  a=rep(a,'font-family',family);
  if(value!==null){
   const w=[...value].reduce((s,ch)=>s+met[family](ch),0);size=Math.floor(Math.min(size,width/w)*1000)/1000;if(!Number.isFinite(size)||size<=0)throw Error('bad font size '+value);
   let pos=x;const xs=[];for(const ch of value){xs.push(Number(pos.toFixed(5)));pos+=met[family](ch)*size;}
   a=rep(a,'font-size',size);b=rep(b,'x',xs.join(' '));b=rep(b,'y',String(y));c=esc(value);changes.push({index:i,from:orig,to:value,font:family,size,x,y,width:Number((pos-x).toFixed(3))});
  }else c=orig;
  expected[family]=(expected[family]??0)+1;
  return '<text'+a+'><tspan'+b+'>'+c+'</tspan></text>';
 });
 for(const field of ['In Service:','Point Value:','Extra Power:','Initiative Bonus:'])if(changes.filter(x=>x.from.startsWith(field)).length!==1)throw Error('Datacard changes missing '+field);
 const out=restore(modified,fonts,{expected});if(out.report.sourceTextElements!==index)throw Error('Lost text');
 return {out,changes,baseExtra,delta,extraPower,modified};
}
export function buildDrafts({check=false}={}){
 const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
 const gitHash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
 const fonts=Object.fromEntries(FONT_SPECS.map(([family,name,sha])=>{const bytes=readFileSync(resolve(root,'public/fonts',name));if(gitHash(bytes)!==sha)throw Error('Font changed '+family);return [family,bytes];}));
 for(const base of IDS){const id=base+'-primordial',dir=resolve(root,'ship-imports-pending',id),h=JSON.parse(readFileSync(resolve(dir,'ship-draft.json'),'utf8')),review=JSON.parse(readFileSync(resolve(dir,'primordial-review.json'),'utf8'));h.extraPower=review.power.baseExtraPower;const {out}=reconstruct(readFileSync(resolve(root,'ship-imports-pending',base,'source-artwork.svg'),'utf8'),h,fonts);for(const [name,svg] of [[id+'-live.svg',out.live],[id+'-v1-schematic.svg',out.schematic]]){const file=resolve(dir,name);if(check){if(readFileSync(file,'utf8')!==svg)throw Error('Artwork differs '+id);}else writeFileSync(file,svg);}}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))buildDrafts({check:process.argv.includes('--check')});
