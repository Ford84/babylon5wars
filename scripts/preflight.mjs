// Validate the exact staged tree in an isolated detached worktree, before the
// real commit. No branch updates, production access or existing local DB use.
import {execFileSync,spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {withStagedWorktree} from './preflight-worktree.mjs';
import {planPaths,FOCUSED_TESTS} from './ci-plan.mjs';
const argv=process.argv.slice(2);
if(argv.some(x=>!['--quick','--plan'].includes(x)))throw Error('Use --quick (no browser) or --plan');
const root=execFileSync('git',['rev-parse','--show-toplevel'],{encoding:'utf8'}).trim();
const git=(args,cwd=root)=>execFileSync('git',args,{cwd,encoding:'utf8',maxBuffer:64*1024*1024}).trimEnd();
const run=(cmd,args,cwd=root,env=process.env)=>{const p=spawnSync(cmd,args,{cwd,env,stdio:'inherit'});if(p.error)throw p.error;if(p.status!==0)throw Error(cmd+' '+args.join(' ')+' failed: '+(p.signal??p.status));};
const paths=git(['diff','--cached','--no-renames','--name-only','-z']).split('\0').filter(Boolean);
if(!paths.length){console.log('No staged changes. Stage the intended files first.');process.exit(0);}
const plan=planPaths(paths);
console.log('Staged preflight: '+JSON.stringify(plan,null,2));
if(argv.includes('--plan'))process.exit(0);
run('git',['diff','--cached','--check']);
withStagedWorktree(({cwd,env})=>{
 for(const p of paths)if(/\.(?:mjs|js|cjs)$/.test(p)&&existsSync(resolve(cwd,p)))run(process.execPath,['--check',p],cwd,env);
 if(plan.mode==='fast'){console.log('Fast change: syntax and staged diff validated; use the integrated fast gate for source/registration, model receipts and targeted checks.');return;}
 run('npm',['ci','--no-audit','--no-fund'],cwd,env);
 run('npm',['run','audit:assets'],cwd,env);
 run('npm',['run','verify:ship-activation'],cwd,env);
 if(plan.mode==='full'){
  run('npm',['run','audit:ship-bundles'],cwd,env);
  run('npm',['run','test:game'],cwd,env);
 }else run(process.execPath,['--test',...FOCUSED_TESTS],cwd,env);
 run('npm',['run','build'],cwd,env);
 if(!argv.includes('--quick')){
  if(plan.converter)run('python',['scripts/test-import-scs.py'],cwd,env);
  if(plan.groups.length){
   run('npm',['install','--no-save','--package-lock=false','--no-audit','--no-fund','playwright@1.51.1'],cwd,env);
   run('npx',['playwright','install','chromium'],cwd,env);
   for(const group of plan.groups)run(process.execPath,['scripts/run-ci-browser.mjs',group],cwd,env);
  }
 }else console.log('Quick preflight: converter/browser checks deliberately omitted; not full acceptance.');
 console.log('PASS staged preflight. Authenticated promotion proof and integrated PR/release CI remain mandatory.');
},{cwd:root});
