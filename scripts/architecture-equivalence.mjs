// Compare the same pinned command driver against the two engines. No remote storage.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,unlinkSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {spawnSync} from 'node:child_process';
const [baselineDir,candidateDir]=process.argv.slice(2).map(x=>resolve(x));
assert.ok(baselineDir&&candidateDir&&baselineDir!==candidateDir,'Supply distinct baseline and candidate worktrees');
const original=readFileSync(join(baselineDir,'scripts/battle-scenarios.mjs'),'utf8');
function replaceOnce(source,from,to){
 assert.equal(source.split(from).length,2,'Unexpected pinned scenario driver shape: '+from);
 return source.replace(from,to);
}
let driver=replaceOnce(original,'const trace=[];','const trace=[]; const snapshots=[];');
driver=replaceOnce(driver,"{combatFlow:'automatic'}","{combatFlow:'automatic',initialDie:()=>1}");
driver=replaceOnce(driver,'entry.after={turn:s.turn,phase:s.phase};','entry.after={turn:s.turn,phase:s.phase};snapshots.push(structuredClone(s));');
driver=replaceOnce(driver,'return {id,trace,turn:s.turn,phase:s.phase,journal:s.journal};','return {id,trace,turn:s.turn,phase:s.phase,journal:s.journal,snapshots,finalState:s};');
driver+='\nconsole.log(JSON.stringify(SCENARIOS.map(runScenario)));\n';
function run(dir){
 const path=join(dir,'scripts/.architecture-parity-'+process.pid+'.mjs');
 writeFileSync(path,driver,{flag:'wx'});
 try{
  const r=spawnSync(process.execPath,[path],{cwd:dir,encoding:'utf8',maxBuffer:64*1024*1024});
  assert.equal(r.status,0,r.stderr||String(r.error||'Scenario subprocess failed'));
  return JSON.parse(r.stdout);
 }finally{unlinkSync(path);}
}
const baseline=run(baselineDir),candidate=run(candidateDir);
assert.equal(candidate.length,baseline.length);
for(let i=0;i<baseline.length;i++){
 assert.deepEqual(candidate[i],baseline[i],'Behaviour or state differs in '+baseline[i].id);
 console.log('Equivalent: '+baseline[i].id);
}
console.log('Pinned command traces, dice, event journals and state snapshots agree.');
