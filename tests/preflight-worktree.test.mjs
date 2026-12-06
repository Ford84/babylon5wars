import test from 'node:test';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {mkdtempSync,writeFileSync,readFileSync,existsSync,rmSync} from 'node:fs';import {join} from 'node:path';import {tmpdir} from 'node:os';import {withStagedWorktree} from '../scripts/preflight-worktree.mjs';
test('preflight checks the exact staged tree, strips hook-local Git variables, preserves branch and cleans up even on failure',()=>{
 const root=mkdtempSync(join(tmpdir(),'b5w-preflight-test-')),env={...process.env};
 for(const key of Object.keys(env))if(key.startsWith('GIT_'))delete env[key];
 const git=(args,cwd=root,env0=env)=>execFileSync('git',args,{cwd,env:env0,encoding:'utf8'}).trim();
 let checkout;
 try{
  git(['init','-q']);git(['config','user.name','Fixture']);git(['config','user.email','fixture@example.invalid']);git(['config','commit.gpgSign','false']);
  const file=join(root,'sample.txt');writeFileSync(file,'base');git(['add','.']);git(['commit','-qm','Base']);const head=git(['rev-parse','HEAD']);
  writeFileSync(file,'staged');git(['add','sample.txt']);writeFileSync(file,'unstaged');
  const hookEnv={...env,GIT_DIR:join(root,'.git'),GIT_WORK_TREE:root,GIT_INDEX_FILE:join(root,'.git','index')};
  const stagedTree=git(['write-tree']);
  assert.throws(()=>withStagedWorktree(({cwd,env:e,snapshot,tree})=>{
   checkout=cwd;assert.equal(tree,stagedTree);assert.equal(readFileSync(join(cwd,'sample.txt'),'utf8'),'staged');assert.equal(git(['rev-parse','HEAD'],cwd,e),snapshot);
   assert.equal(e.GIT_DIR,undefined);assert.equal(e.GIT_WORK_TREE,undefined);assert.equal(e.GIT_INDEX_FILE,undefined);
   assert.equal(git(['status','--porcelain'],cwd,e),'');throw Error('simulated test failure');
  },{cwd:root,env:hookEnv}),/simulated test failure/);
  assert.equal(existsSync(checkout),false);assert.equal(git(['rev-parse','HEAD']),head);assert.equal(git(['write-tree']),stagedTree);assert.equal(readFileSync(file,'utf8'),'unstaged');assert.equal(git(['worktree','list','--porcelain']).split('\n').filter(x=>x.startsWith('worktree ')).length,1);
 }finally{rmSync(root,{recursive:true,force:true});}
});
