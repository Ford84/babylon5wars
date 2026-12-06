import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const git=(args,{cwd,env})=>execFileSync('git',args,{cwd,env,encoding:'utf8',maxBuffer:64*1024*1024}).trimEnd();
export function withStagedWorktree(callback,{cwd=process.cwd(),env=process.env}={}){
 const root=git(['rev-parse','--show-toplevel'],{cwd,env}),source={cwd:root,env};
 const tree=git(['write-tree'],source),head=git(['rev-parse','HEAD'],source);
 const snapshot=git(['-c','commit.gpgSign=false','commit-tree',tree,'-p',head,'-m','Local staged preflight snapshot'],source);
 // Git hooks export repository-local GIT_DIR/GIT_INDEX_FILE and related vars.
 // Never let them point subprocesses in the test worktree back at the source.
 const clean={...env};for(const name of git(['rev-parse','--local-env-vars'],source).split(/\s+/))delete clean[name];
 const temp=mkdtempSync(join(tmpdir(),'b5w-preflight-')),checkout=join(temp,'checkout');
 const isolated={cwd:root,env:clean};let added=false;
 try{
  git(['worktree','add','--detach',checkout,snapshot],isolated);added=true;
  return callback({cwd:checkout,env:{...clean,GITHUB_SHA:snapshot},snapshot,tree});
 }finally{
  try{if(added)git(['worktree','remove','--force',checkout],isolated);}
  finally{rmSync(temp,{recursive:true,force:true});}
 }
}
