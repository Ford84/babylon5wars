import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {once} from 'node:events';
import {setTimeout as sleep} from 'node:timers/promises';
import {mkdir,rename,access,writeFile} from 'node:fs/promises';
import {changedModelImports} from './model-import-review.mjs';
import {changedMergeGateIds} from './acceptance-revision.mjs';
import {BROWSER_SUITES} from './ci-browser-suites.mjs';
const group=process.argv[2],registered=BROWSER_SUITES[group];
const suite=registered?{...registered,cases:[...registered.cases]}:null;
if(!suite)throw Error('Unknown browser suite: '+group);
if(process.argv[3]==='--campaign'){suite.cases=suite.cases.filter(c=>c.script.startsWith('campaign-'));if(!suite.cases.length)throw Error('No campaign cases in '+group);}
if(group==='ship-scs'&&process.env.CI_PR_BASE){
 const imported=changedModelImports(process.env.CI_PR_BASE);
 if(process.env.CI_ROUTE==='model-import'){if(!imported.length)throw Error('Model-only import route requires changed model receipts');suite.cases=[];}
 if(imported.length)suite.cases.push({id:'model-imports',script:'model-import-browser.mjs',args:[]});
 const existing=new Set(Object.values(BROWSER_SUITES).flatMap(s=>s.cases.map(c=>c.id)));
 for(const id of changedMergeGateIds(process.env.CI_PR_BASE))if(!existing.has(id))suite.cases.push({id,script:'stage2-browser-acceptance.mjs',args:['--ship='+id]});
}
// Refuse to test against an unrelated running local game or existing server.
for(const port of suite.server==='worker'?[5173,5174,5175]:[5173])await new Promise((resolve,reject)=>{const probe=createServer();probe.once('error',()=>reject(Error('Test port '+port+' is already in use; stop the local game first')));probe.listen(port,'0.0.0.0',()=>probe.close(resolve));});
const env={...process.env,PORT:'5173',...(group==='heavy-gunboat-artwork'?{B5W_BROWSER_BASE_URL:'http://127.0.0.1:5173'}:{}),...(['interface','campaign'].includes(group)?{TACTICAL_CAMPAIGN_ENABLED:'1'}:{})};
const run=(file,args=[])=>new Promise((resolve,reject)=>{const p=spawn(process.execPath,[file,...args],{env,stdio:'inherit'});p.on('error',reject);p.on('exit',(code,signal)=>code===0?resolve():reject(Error(file+' exited '+(signal??code))));});
const url='http://127.0.0.1:5173'+(suite.server==='worker'?'/api/health':'/');
const server=spawn(process.execPath,suite.server==='worker'?['scripts/dev.mjs','--port','5173']:['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5173','--strictPort'],{env,stdio:'inherit'});
let serverError;server.on('error',e=>{serverError=e;});
const closed=once(server,'close').catch(()=>{});
const stop=()=>server.kill();
process.on('SIGINT',stop);process.on('SIGTERM',stop);
const root='ci-browser-results/'+group,results=[];
await mkdir(root,{recursive:true});
try{
 let ready=false;
 for(let i=0;i<60;i++){
  if(serverError||server.exitCode!==null)throw serverError??Error('Local test server exited');
  try{const r=await fetch(url,{signal:AbortSignal.timeout(1000)});if(r.ok){ready=true;break;}}catch{}
  await sleep(1000);
 }
 if(!ready)throw Error('Local test server did not become ready: '+url);
 for(const test of suite.cases){
  const dir=root+'/'+test.id;
  await mkdir(dir,{recursive:true});
  let error=null;
  try{await run('scripts/'+test.script,test.args);}catch(e){error=String(e);console.error(error);}
  // The established scripts write to browser-screens/. Move the output per case
  // rather than losing the results.json or screenshots from earlier cases.
  try{await access('browser-screens');await rename('browser-screens',dir+'/browser-screens');}catch(e){if(e.code!=='ENOENT')throw e;}
  results.push({id:test.id,script:test.script,args:test.args,passed:!error,...(error?{error}:{})});
  await writeFile(root+'/results.json',JSON.stringify(results,null,2));
 }
 if(results.length!==suite.cases.length||results.some(x=>!x.passed))throw Error('Browser suite failed: '+group);
 console.log('PASS '+group+' ('+results.length+' distinct browser/performance cases)');
}finally{
 stop();await Promise.race([closed,sleep(5000)]);if(server.exitCode===null&&server.signalCode===null)server.kill('SIGKILL');
 process.off('SIGINT',stop);process.off('SIGTERM',stop);
}
