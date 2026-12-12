// Use the original six game font files; never the PDF renderer's substitute fonts.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {FONT_SPECS,restoreArtwork} from './restore-shadow-patrol-artwork.mjs';
const root=dirname(dirname(fileURLToPath(import.meta.url)));
const common={'Badloc ICG':2,'OCR-A BT':3};
export const DESTROYER_ARTWORK=Object.freeze({
 'shadow-destroyer-v2-2e-sf':{blob:'a350354531648748c0d75c029249cc174ea7f797',expected:{...common,City:82,'Engravers Gothic BT':28,'Omni Black':17},positions:1615,boxes:174,title:'Shadow Destroyer'},
 'shadow-scout-v2-2e-sf':{blob:'9426df236bffe6dfc93142b312d40f061feee0d5',expected:{...common,City:74,'Engravers Gothic BT':25,'Omni Black':15},positions:1443,boxes:153,title:'Shadow Scout'},
 'shadow-strike-destroyer-v4-2e-v4':{blob:'80d77f915a7eb1108ec6ecd721e3bd75bf0bfea1',expected:{...common,City:79,'Engravers Gothic BT':25,'Omni Black':15,'City Medium Italic':4},positions:1543,boxes:156,title:'Shadow Strike Destroyer',transforms:['matrix(1 0 -0 1 0 792)','matrix(1 0 -0 1 -.0000067949297 792)']}
});
const gitHash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
export function rebuildDestroyerArtwork({check=false,output=resolve(root,'browser-screens/shadow-destroyer-artwork')}={}){
 const fonts=Object.fromEntries(FONT_SPECS.map(([family,name,sha])=>{const b=readFileSync(resolve(root,'public/fonts',name));if(gitHash(b)!==sha)throw Error('Reviewed font changed: '+family);return [family,b];}));
 for(const [id,config] of Object.entries(DESTROYER_ARTWORK)){
  const pending=resolve(root,'ship-imports-pending',id),source=readFileSync(resolve(pending,'source-artwork.svg'));
  if(gitHash(source)!==config.blob)throw Error('Original source artwork fingerprint mismatch '+id);
  const out=restoreArtwork(source.toString('utf8'),fonts,config),dir=resolve(output,id);
  if(Object.values(out.report.characterCounts).reduce((a,b)=>a+b,0)!==config.positions)throw Error('Source position count mismatch '+id);
  mkdirSync(dir,{recursive:true});
  for(const [name,svg] of [[id+'-live.svg',out.live],[id+'-v1-schematic.svg',out.schematic]]){
   const publicPath=resolve(root,'public/images',name);
   if(check||existsSync(publicPath)){if(readFileSync(publicPath,'utf8')!==svg)throw Error('Registered artwork mismatch '+name);}
   writeFileSync(resolve(dir,name),svg);
   // CI fixture only: temporary public copy for a disabled test-scope hull. Never overwrite a registered asset.
   if(!existsSync(publicPath)){mkdirSync(dirname(publicPath),{recursive:true});writeFileSync(publicPath,svg,{flag:'wx'});}
  }
  const samples={'Badloc ICG':[config.title],'OCR-A BT':['Speed'],'City':['PRIMARY HITS'],'Engravers Gothic BT':['5'],'Omni Black':['PRIMARY'],'City Medium Italic':['Special: Ignores armor. Can']};
  const report={...out.report,id,sourceArtworkBlob:config.blob,requiredFonts:Object.keys(config.expected).map(family=>({family,samples:samples[family]})),sourcePositions:config.positions,damageBoxes:config.boxes};
  writeFileSync(resolve(dir,'typography-report.json'),JSON.stringify(report,null,2)+'\n');
 }
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))rebuildDestroyerArtwork({check:process.argv.includes('--check')});
