import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {FONT_SPECS,restoreArtwork} from './restore-shadow-patrol-artwork.mjs';
import {buildBattleCruiserCandidate,BATTLE_CRUISER_SOURCE_ID as id} from '../shared/shadow-battle-cruiser-profile.mjs';
const root=dirname(dirname(fileURLToPath(import.meta.url))),dir=resolve(root,'ship-imports-pending',id),hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const families={'City':'City','EngraversGothicBT':'Engravers Gothic BT','OmniBlack':'Omni Black','OCR':'OCR-A BT','BadlocICG':'Badloc ICG'},italic=new Set([80,81,82,97,118,119,120,121]),expected={'City':94,'City Medium Italic':8,'Engravers Gothic BT':53,'Omni Black':32,'OCR-A BT':3,'Badloc ICG':2};
export function battleCruiserArtwork(){
 const raw=readFileSync(resolve(dir,'source-artwork.svg'));if(hash(raw)!=='0f809663b452a83c5c25fbd84a7e5e7e30b14a9b')throw Error('Original Battle Cruiser SVG digest changed');
 let i=0,blanks=0;
 const normalized=raw.toString('utf8').replace(/<text\b([^>]*)><tspan\b([^>]*)>([^<]*)<\/tspan><\/text>/g,(_,a,b,c)=>{let family=families[a.match(/font-family="([^"]+)"/)?.[1]];if(italic.has(i)){if(family!=='City')throw Error('Italic source mismatch');family='City Medium Italic';}i++;if(!family)throw Error('Unknown source font');if(c.includes('&#xfffd;')){if(!/^&#xfffd;|^Turn Cost:&#xfffd;/.test(c))throw Error('Unexpected replacement glyph');blanks+=(c.match(/&#xfffd;/g)||[]).length;c=c.replace(/&#xfffd;/g,' ');}return '<text'+a.replace(/font-family="[^"]+"/,'font-family="'+family+'"')+'><tspan'+b+'>'+c+'</tspan></text>';});
 if(i!==192||blanks!==23||normalized.includes('&#xfffd;'))throw Error('Source text position mismatch');
 const fonts=Object.fromEntries(FONT_SPECS.map(([family,name,sha])=>{const b=readFileSync(resolve(root,'public/fonts',name));if(hash(b)!==sha)throw Error('Reviewed font changed: '+family);return [family,b];}));
 const out=restoreArtwork(normalized,fonts,{expected});
 if(Object.values(out.report.characterCounts).reduce((a,b)=>a+b,0)!==2088)throw Error('Source glyph positions changed');
 return {...out,normalized};
}
export function writeBattleCruiserBundle(){const out=battleCruiserArtwork();mkdirSync(dir,{recursive:true});writeFileSync(resolve(dir,id+'-live.svg'),out.live);writeFileSync(resolve(dir,id+'-v1-schematic.svg'),out.schematic);writeFileSync(resolve(dir,'ship.json'),JSON.stringify(buildBattleCruiserCandidate(),null,2)+'\n');writeFileSync(resolve(dir,'normalized-source.svg'),out.normalized);writeFileSync(resolve(dir,'typography-report.json'),JSON.stringify(out.report,null,2)+'\n');const screens=resolve(root,'browser-screens/shadow-capital-artwork',id);mkdirSync(screens,{recursive:true});for(const [file,svg] of [[id+'-live.svg',out.live],[id+'-v1-schematic.svg',out.schematic]]){if(readFileSync(resolve(root,'public/images',file),'utf8')!==svg)throw Error('Committed artwork differs '+file);writeFileSync(resolve(screens,file),svg);}writeFileSync(resolve(screens,'typography-report.json'),JSON.stringify({...out.report,sourcePositions:2088,damageBoxes:408},null,2)+'\n');console.log(JSON.stringify(out.report));}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))writeBattleCruiserBundle();
