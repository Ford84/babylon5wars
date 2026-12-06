// Conservative whole-dependency-tree fingerprint. Exclude only availability,
// reviewed evidence and inert Markdown documentation. Git tree entries retain
// paths, modes and blob identities (including large assets), no mtime reliance.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
export const metadataPaths=new Set(['shared/ship-activations.json','shared/ship-acceptance-evidence.json']);
export const documentationPath=p=>p==='AGENTS.md'||p==='README.md'||/^docs\/[a-zA-Z0-9_./-]+\.md$/.test(p);
export const nonDependencyPath=p=>metadataPaths.has(p)||documentationPath(p);
const root=fileURLToPath(new URL('../',import.meta.url));
export function git(args,{cwd=root}={}){return execFileSync('git',args,{cwd,encoding:'utf8',maxBuffer:64*1024*1024,stdio:['ignore','pipe','pipe']});}
const sha=v=>typeof v==='string'&&/^[0-9a-f]{40}$/.test(v);
export function dependencyFingerprint(revision='HEAD',options={}){
 if(revision!=='HEAD'&&!sha(revision))throw Error('Expected full commit SHA');
 const entries=git(['ls-tree','-r','-z',revision],options).split('\0').filter(Boolean).filter(e=>!nonDependencyPath(e.slice(e.indexOf('\t')+1)));
 return createHash('sha256').update(entries.join('\0')+'\0').digest('hex');
}
export function classifyPaths(paths){if(!paths.length||paths.some(p=>!nonDependencyPath(p)))return 'full';return paths.some(p=>metadataPaths.has(p))?'activation':'documentation';}
export function classifyChange(base,head='HEAD',options={}){
 try{if(!sha(base))return 'full';const paths=git(['diff','--no-renames','--name-only','-z',base,head],options).split('\0').filter(Boolean);const mode=classifyPaths(paths);return mode!=='full'&&dependencyFingerprint(base,options)===dependencyFingerprint(head,options)?mode:'full';}catch{return 'full';}
}
// New review declarations are accepted only by the integrated PR gate.
// Compare both metadata files so enabling a previously reviewed hull also
// schedules the relevant candidate browser case.
export function changedMergeGateIds(base,head='HEAD',options={}){
 if(!sha(base))throw Error('Exact PR base required');
 const read=(ref,path)=>JSON.parse(git(['show',ref+':'+path],options));
 const before=read(base,'shared/ship-acceptance-evidence.json').records;
 const after=read(head,'shared/ship-acceptance-evidence.json').records;
 const oldEnabled=new Set(read(base,'shared/ship-activations.json').enabled);
 const enabled=read(head,'shared/ship-activations.json').enabled;
 return enabled.filter(id=>after[id]?.approvalMode==='consolidated-merge-gate'&&(!oldEnabled.has(id)||JSON.stringify(before[id])!==JSON.stringify(after[id])));
}
export function assertCleanDependencies(options={}){const changed=git(['diff','--name-only','-z','HEAD'],options).split('\0').filter(Boolean),untracked=git(['ls-files','--others','--exclude-standard','-z'],options).split('\0').filter(Boolean);if([...changed,...untracked].some(p=>!nonDependencyPath(p)))throw Error('Commit dependency changes before accepting or promoting');}
export function verifyRevisionBinding(binding,{cwd=root,head='HEAD'}={}){
 if(!sha(binding?.testedCommit)||!(/^[a-f0-9]{64}$/.test(binding?.dependencySha256??'')))throw Error('Missing tested commit or dependency fingerprint');
 git(['merge-base','--is-ancestor',binding.testedCommit,head],{cwd});
 if(dependencyFingerprint(binding.testedCommit,{cwd})!==binding.dependencySha256||dependencyFingerprint(head,{cwd})!==binding.dependencySha256)throw Error('Acceptance dependencies changed; run fresh revision acceptance');
 return true;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){const [cmd,base]=process.argv.slice(2);if(cmd==='classify')console.log(classifyChange(base));else if(cmd==='fingerprint')console.log(dependencyFingerprint(base||'HEAD'));else throw Error('Use classify BASE or fingerprint [SHA]');}
