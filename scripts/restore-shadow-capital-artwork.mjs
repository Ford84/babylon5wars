// Original capital SCS vector and source PDF text-trace font identities.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {FONT_SPECS,restoreArtwork} from './restore-shadow-patrol-artwork.mjs';
const root=dirname(dirname(fileURLToPath(import.meta.url)));
export const CAPITAL_ARTWORK=Object.freeze({
  "cruiser": {
    "blob": "ef905229ae7f2d56a7c41f12e26430609785366f",
    "expected": {
      "City": 81,
      "City Medium Italic": 8,
      "Engravers Gothic BT": 34,
      "Omni Black": 23,
      "OCR-A BT": 3,
      "Badloc ICG": 2
    },
    "positions": 1847,
    "spaces": 25,
    "boxes": 233,
    "title": "Shadow Cruiser"
  },
  "carrier": {
    "blob": "ffe97728ac5c68bd684f7540e1c9cbba42e9123c",
    "expected": {
      "City": 74,
      "City Medium Italic": 5,
      "Engravers Gothic BT": 30,
      "Omni Black": 22,
      "OCR-A BT": 3,
      "Badloc ICG": 2
    },
    "positions": 1591,
    "spaces": 23,
    "boxes": 256,
    "title": "Shadow Carrier"
  },
  "dreadnought": {
    "blob": "2fc1205cfadfb36f813e929d017ab97fabd2a10b",
    "expected": {
      "City": 82,
      "City Medium Italic": 8,
      "Engravers Gothic BT": 40,
      "Omni Black": 25,
      "OCR-A BT": 3,
      "Badloc ICG": 2
    },
    "positions": 1879,
    "spaces": 25,
    "boxes": 343,
    "title": "Shadow Dreadnought"
  }
});
function normalizeCapitalArtwork(src,cfg){
 const names={'City':'City','EngraversGothicBT':'Engravers Gothic BT','OmniBlack':'Omni Black','OCR':'OCR-A BT','BadlocICG':'Badloc ICG'};
 const italics=new Set(['Special: Fired at jump point','with a base 24 or less to hit.','Scores no damage on ships.','Special: Ignores armor. Can','be divided into multiple','attacks on different targets.','Non-interceptable.','(Special Structure Rules)']);
 let blanks=0;
 const out=src.replace(/<text\b([^>]*)><tspan\b([^>]*)>([^<]*)<\/tspan><\/text>/g,(m,a,b,c)=>{
  const old=a.match(/font-family="([^"]+)"/)?.[1];if(!names[old])throw Error('Unknown source font '+old);
  const family=old==='City'&&italics.has(c)?'City Medium Italic':names[old];
  // Original PDF tab placeholders have no painted glyph. Preserve their positions.
  if(c.includes('&#xfffd;')){
   if(old!=='City'||!(/^(?:&#xfffd;[0-9]|&#xfffd;&#xfffd;\(Another|Turn Cost:&#xfffd;)/.test(c)))throw Error('Unexpected replacement character');
   blanks+=(c.match(/&#xfffd;/g)||[]).length;c=c.replace(/&#xfffd;/g,' ');
  }
  return '<text'+a.replace(/font-family="[^"]+"/,'font-family="'+family+'"')+'><tspan'+b+'>'+c+'</tspan></text>';
 });
 if(blanks!==cfg.spaces||out.includes('&#xfffd;'))throw Error('Source spacing mismatch');
 return out;
}
export {normalizeCapitalArtwork};
const gitHash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
export function rebuildCapitalArtwork({check=false}={}){
 const fonts=Object.fromEntries(FONT_SPECS.map(([family,name,sha])=>{const b=readFileSync(resolve(root,'public/fonts',name));if(gitHash(b)!==sha)throw Error('Reviewed font changed '+family);return [family,b];}));
 for(const [name,cfg] of Object.entries(CAPITAL_ARTWORK)){
  const id='shadow-'+name+'-v2-2e-sf',dir=resolve(root,'ship-imports-pending',id),source=readFileSync(resolve(dir,'source-artwork.svg'));
  if(gitHash(source)!==cfg.blob)throw Error('Original source SVG mismatch '+id);
  const normalized=normalizeCapitalArtwork(source.toString('utf8'),cfg),out=restoreArtwork(normalized,fonts,cfg);
  if(Object.values(out.report.characterCounts).reduce((a,b)=>a+b,0)!==cfg.positions)throw Error('Glyph count mismatch '+id);
  const screens=resolve(root,'browser-screens/shadow-capital-artwork',id);mkdirSync(screens,{recursive:true});
  for(const [file,svg] of [[id+'-live.svg',out.live],[id+'-v1-schematic.svg',out.schematic]]){
   const dest=resolve(root,'public/images',file);
   if(check){if(readFileSync(dest,'utf8')!==svg)throw Error('Committed asset differs '+file);}else writeFileSync(dest,svg);
   writeFileSync(resolve(screens,file),svg);
  }
  writeFileSync(resolve(screens,'normalized-source.svg'),normalized);
  const report={...out.report,id,sourceArtworkBlob:cfg.blob,sourcePositions:cfg.positions,damageBoxes:cfg.boxes};
  writeFileSync(resolve(screens,'typography-report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
 }
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))rebuildCapitalArtwork({check:process.argv.includes('--check')});
