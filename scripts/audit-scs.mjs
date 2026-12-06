// Use the actual game registry as the comparison subject, not a prepared fixture.
import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {HULL_PROFILES} from '../shared/hull-registry.mjs';
export function runSourceAudit(args,{profiles=HULL_PROFILES}={}){
 if(!args.length||args.some(a=>a==='--apply'))throw Error('Usage: npm run audit:scs -- SOURCE.pdf|ARCHIVE.zip|DIRECTORY [...] [--strict]; read-only');
 const python=process.env.PYTHON||'python3';
 const script=fileURLToPath(new URL('./audit-scs.py',import.meta.url));
 const result=spawnSync(python,[script,...args],{input:JSON.stringify(profiles),encoding:'utf8',maxBuffer:64*1024*1024});
 if(result.error)throw result.error;
 if(result.stderr)process.stderr.write(result.stderr);
 if(result.stdout)process.stdout.write(result.stdout);
 return result.status??1;
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1]))process.exitCode=runSourceAudit(process.argv.slice(2));
