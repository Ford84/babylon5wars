// Prepare source evidence and non-executable draft records; normal activation stays separate.
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
import {FIGHTER_CATALOG} from '../shared/fighter-catalog.mjs';
import {WEAPON_CATALOG} from '../shared/weapon-catalog.mjs';
export function runSourcePreparation(args){
 if(!args.length||args.includes('--apply')||!args.includes('--output'))throw Error('Usage: npm run import:ship -- --prepare SOURCE.pdf|ARCHIVE.zip [...] --output NEW_DIRECTORY [--font-map FILE]; drafts only');
 const r=spawnSync(process.env.PYTHON||'python3',[fileURLToPath(new URL('./prepare-scs.py',import.meta.url)),...args],{
 input:JSON.stringify({profiles:HULL_PROFILES,fighters:FIGHTER_CATALOG,weapons:Object.values(WEAPON_CATALOG).filter(w=>w.firingOptions)}),
 encoding:'utf8',maxBuffer:64*1024*1024});
 if(r.error)throw r.error;
 if(r.stderr)process.stderr.write(r.stderr);
 if(r.stdout)process.stdout.write(r.stdout);
 return r.status??1;
}
