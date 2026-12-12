// Rebuild from the exact source vector sheet with the repository's pinned fonts.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {FONT_SPECS,restoreArtwork} from './restore-shadow-patrol-artwork.mjs';
const id='shadow-medium-fighter-v2-2e-sf',dir='fighter-imports/'+id,out='browser-screens/shadow-fighter-artwork';
const expected={'City':166,'Engravers Gothic BT':4,'Badloc ICG':1};
const sha=b=>createHash('sha256').update(b).digest('hex'),git=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const source=readFileSync(dir+'/source-artwork.svg');
if(git(source)!=='71957ddca3148aaa596200a48d2d05f3cad29812')throw Error('Source artwork fingerprint changed');
const fonts=Object.fromEntries(FONT_SPECS.filter(([family])=>family in expected).map(([family,name,hash])=>{const b=readFileSync('public/fonts/'+name);if(git(b)!==hash)throw Error('Font fingerprint changed: '+family);return [family,b];}));
const r=restoreArtwork(source.toString('utf8'),fonts,{expected,transforms:['matrix(1 0 -0 1 0 793)','matrix(0 -1 1 0 0 793)']});
if(Object.values(r.report.characterCounts).reduce((a,b)=>a+b,0)!==1845)throw Error('Source glyph count mismatch');
mkdirSync(out,{recursive:true});
for(const [name,data] of [['shadow-medium-fighter-v2-live.svg',r.live],['shadow-medium-fighter-v2-schematic.svg',r.schematic]]){
 const b=Buffer.from(data),publicPath='public/images/'+name;
 if(existsSync(publicPath)){if(!readFileSync(publicPath).equals(b))throw Error('Committed artwork mismatch '+name);}else writeFileSync(publicPath,b);
 writeFileSync(out+'/'+name,b);
 r.report[name]=sha(b);
}
writeFileSync(out+'/typography-report.json',JSON.stringify(r.report,null,2)+'\n');
console.log(JSON.stringify(r.report));
