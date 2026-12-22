import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {basename,extname} from 'node:path';
import {assetManifest} from './audit-assets.mjs';

const git=(...args)=>execFileSync('git',args,{maxBuffer:64*1024*1024}).toString();
const root=git('rev-parse','--show-toplevel').trim();
process.chdir(root);
const revision=git('rev-parse','HEAD').trim();
const files=git('ls-tree','-rlz','HEAD').split('\0').filter(Boolean).map(line=>{
 const [meta,path]=line.split('\t');const [,type,sha,size]=meta.trim().split(/\s+/);
 return {path,type,sha,size:Number(size)};
}).filter(x=>x.type==='blob');
const assets=files.filter(x=>/^(public|assets|ship-imports[^/]*|fighter-imports[^/]*|artwork-review|docs|research)\//.test(x.path));
const paths=new Map(),names=new Map();
for(const a of assets){
 paths.set(a.path,a);if(a.path.startsWith('public/'))paths.set(a.path.slice(7),a);
 const n=basename(a.path);if(!names.has(n))names.set(n,[]);names.get(n).push(a);
 a.references=[];a.basenameReferences=[];
}
const category=p=>p.startsWith('tests/')?'test':p.startsWith('.github/')?'workflow':p.startsWith('scripts/')?'pipeline':/^(src|shared|worker|modules)\//.test(p)?'runtime':'documentation-or-data';
const textExt=/\.(?:mjs|cjs|js|jsx|ts|tsx|json|jsonc|yaml|yml|py|sh|md|txt|html|css|svg|xml|toml|csv)$/i;
for(const f of files){
 if(!textExt.test(f.path))continue;
 const source=readFileSync(f.path,'utf8');
 const tokens=new Set(source.match(/[\w@.+%/-]+\.[\w-]+(?:\.gz)?/g)||[]);
 for(const token of tokens){
  const normalized=token.replace(/^\/+|^(?:\.\.\/|\.\/)+/g,'');
  const a=paths.get(normalized);
  if(a&&a.path!==f.path)a.references.push({path:f.path,kind:category(f.path)});
  for(const b of names.get(basename(normalized))||[])if(b!==a&&b.path!==f.path)b.basenameReferences.push({path:f.path,kind:category(f.path)});
 }
}
const required=new Set(assetManifest().filter(x=>x.url).map(x=>'public'+x.url));
// Verify the actual registered live sheet, never waive a missing asset.
if(required.delete('public/images/federation-constellation-live.svg'))required.add('public/images/confederation-constellation-live.svg');
const groups=new Map();
for(const a of assets){if(!groups.has(a.sha))groups.set(a.sha,[]);groups.get(a.sha).push(a);}
for(const a of assets){
 const group=groups.get(a.sha);
 const canonical=[...group].sort((x,y)=>Number(required.has(y.path))-Number(required.has(x.path))||Number(y.path.startsWith('public/'))-Number(x.path.startsWith('public/'))||x.path.localeCompare(y.path))[0];
 a.registered=required.has(a.path);a.canonical=canonical.path;
 a.classification='retain';a.reason='Unresolved or potentially dynamic dependency; retain by default';
 if(a.registered){a.reason='Forward asset manifest';}
 if(group.length>1&&a!==canonical){a.classification='consolidate';a.reason='Exact Git blob duplicate; redirect and validate all consumers first';}
 else if(a.path.startsWith('public/models/')&&a.size>10000000){a.classification='optimise';a.reason='Large model; preserve identity and quality options';}
 else if(!a.registered&&!a.references.length&&!a.basenameReferences.length&&/^(artwork-review|docs\/import-drafts|docs\/historical-scs\/review-pack)\//.test(a.path)){a.classification='archive';a.reason='Historical review candidate; dynamic references require manual clearance';}
 else if(a.references.length||a.basenameReferences.length){a.reason='Direct or possible basename consumer';}
 a.safeToRemove=false;
}
const missing=[...required].filter(p=>!files.some(f=>f.path===p));
const report={revision,trackedFiles:files.length,assetCount:assets.length,missing,limitations:['Static tokens and basename matches are conservative evidence, not proof of absence. Dynamic paths, directory enumeration and external consumers require manual review. No automatic deletion authorised.'],assets};
writeFileSync(process.argv[2]||'asset-reverse-manifest.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({revision,trackedFiles:files.length,assetCount:assets.length,missing,counts:Object.fromEntries(['retain','consolidate','archive','optimise','delete'].map(k=>[k,assets.filter(a=>a.classification===k).length]))}));
if(missing.length)process.exitCode=1;
