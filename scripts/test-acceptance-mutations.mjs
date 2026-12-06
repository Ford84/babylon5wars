// Manual mutation audit. No production files are modified; baseline must pass.
import {cpSync,mkdtempSync,readFileSync,writeFileSync,existsSync,symlinkSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const root=fileURLToPath(new URL('../',import.meta.url));
const mutations=[
 {id:'accept-EW-overspend',file:'shared/ew-combat.mjs',from:'if(spent>available)throw',to:'if(false)throw',pattern:'allocate EW from one pool'},
 {id:'ignore-jammer-lock-on',file:'shared/jammers.mjs',from:"state==='none'&&ordinaryLockOn",to:'ordinaryLockOn',pattern:'jammer denies lock-on'},
 {id:'reverse-initiative-order',file:'shared/preturn.mjs',from:'a.total-b.total||a.bonus-b.bonus',to:'b.total-a.total||a.bonus-b.bonus',pattern:'initiative speed'},
 {id:'fire-before-rearmed',file:'shared/weapon-rate-of-fire.mjs',from:'turn-history.lastFiredTurn>=turns&&turn-history.lastActivatedTurn+1>=turns',to:'true',pattern:'three-turn rearming'},
 {id:'round-flight-hits-down',file:'shared/centauri-combat-data.mjs',from:'Math.floor((activeCount*sixths+3)/6)',to:'Math.floor(activeCount*sixths/6)',pattern:'flight-level hit fractions'}
];
const dir=mkdtempSync(join(tmpdir(),'b5w-mutation-'));
function run(pattern){return spawnSync(process.execPath,['--test','--test-name-pattern='+pattern,'tests/reference-acceptance.test.mjs'],{cwd:dir,encoding:'utf8',timeout:120000,maxBuffer:4*1024*1024});}
const results=[];
try{
 for(const p of ['shared','tests','scripts','src','package.json'])if(existsSync(join(root,p)))cpSync(join(root,p),join(dir,p),{recursive:true});
 if(existsSync(join(root,'node_modules')))symlinkSync(join(root,'node_modules'),join(dir,'node_modules'),'dir');
 for(const m of mutations){
  const file=join(dir,m.file),original=readFileSync(file,'utf8');
  if(original.split(m.from).length!==2){results.push({id:m.id,status:'unverified',reason:'mutation anchor absent or ambiguous'});continue;}
  const baseline=run(m.pattern);
  if(baseline.status!==0||!/pass 1\b/.test(baseline.stdout??'')){results.push({id:m.id,status:'baseline-failed',output:(baseline.stdout??'')+(baseline.stderr??'')});continue;}
  let result;
  try{writeFileSync(file,original.replace(m.from,m.to));result=run(m.pattern);}
  finally{writeFileSync(file,original);}
  const output=(result.stdout??'')+(result.stderr??'');
  const killed=result.status===1&&!result.error&&/not ok/.test(output)&&/ERR_ASSERTION/.test(output);
  results.push({id:m.id,status:killed?'detected':result.status===0?'survived':'inconclusive',output});
 }
}finally{rmSync(dir,{recursive:true,force:true});}
writeFileSync(join(root,'acceptance-mutation-report.json'),JSON.stringify({results,complete:results.every(r=>r.status==='detected')},null,2));
for(const r of results)console.log(r.id+': '+r.status);
if(results.some(r=>r.status!=='detected'))process.exitCode=1;
