// Prepare the exact accepted Patrol bundle from a LOCAL original PDF. No source PDF in Git.
import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),id='shadow-patrol-cruiser-v1-2e-wa',pending=resolve(root,'ship-imports-pending',id);
const [source,destination]=process.argv.slice(2);
if(!source||!destination)throw Error('Usage: node scripts/prepare-shadow-patrol-bundle.mjs ORIGINAL.pdf NEW_BUNDLE_DIRECTORY');
const pdf=await readFile(source),draft=JSON.parse(await readFile(resolve(pending,'source-import-draft.json'),'utf8')),review=JSON.parse(await readFile(resolve(pending,'source-review.json'),'utf8'));
if(pdf.subarray(0,5).toString()!=='%PDF-'||createHash('sha256').update(pdf).digest('hex')!==draft.source.sha256||review.sourceSha256!==draft.source.sha256)throw Error('Original source hash mismatch');
const dest=resolve(destination);await mkdir(dest);
await writeFile(resolve(dest,'source.pdf'),pdf,{flag:'wx'});
await writeFile(resolve(dest,'ship.json'),JSON.stringify({...draft,verification:{sourceReviewed:false,readyForCombat:false}},null,2)+'\n',{flag:'wx'});
await copyFile(resolve(pending,'source-review.json'),resolve(dest,'source-review.json'));
for(const name of [id+'-live.svg',id+'-v1-schematic.svg'])await copyFile(resolve(pending,name),resolve(dest,name));
console.log('Bundle prepared; run npm run import:ship -- '+dest+' --apply after read-only preflight.');
