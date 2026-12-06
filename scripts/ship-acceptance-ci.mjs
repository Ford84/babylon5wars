// Authenticate structured evidence against actual GitHub Actions results.
const idPattern=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const ACCEPTANCE_WORKFLOW='.github/workflows/ship-revision-acceptance.yml';
export function assertSuccessfulAcceptance(run,job,id,commit,repo){
 if(!idPattern.test(id)||run.head_sha!==commit||run.event!=='workflow_dispatch'||run.status!=='completed'||run.conclusion!=='success'||run.path?.split('@')[0]!==ACCEPTANCE_WORKFLOW||run.repository?.full_name?.toLowerCase()!==repo.toLowerCase()||run.head_repository?.full_name?.toLowerCase()!==repo.toLowerCase())throw Error('Run does not certify this repository, workflow and exact revision');
 if(job.run_id!==run.id||job.head_sha!==commit||job.name!=='accept-'+id||job.status!=='completed'||job.conclusion!=='success')throw Error('No successful dedicated acceptance job for '+id);
 for(const name of ['Candidate regression and battle acceptance','Candidate browser acceptance','Record tested revision'])if(!job.steps?.some(s=>s.name===name&&s.conclusion==='success'))throw Error('Required acceptance step not passed: '+name);
 return true;
}
export async function githubAcceptance({id,runId,commit,jobId},{repo=process.env.GITHUB_REPOSITORY,token=process.env.GH_TOKEN||process.env.GITHUB_TOKEN,request=fetch}={}){
 if(!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo??'')||!token||!Number.isSafeInteger(runId)||runId<1||!idPattern.test(id)||!(/^[a-f0-9]{40}$/.test(commit??'')))throw Error('Set GITHUB_REPOSITORY and GH_TOKEN/GITHUB_TOKEN; provide an exact successful acceptance run');
 const get=async path=>{const res=await request('https://api.github.com/repos/'+repo+'/actions/'+path,{headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'}});if(!res.ok)throw Error('GitHub acceptance verification failed: '+res.status);return res.json();};
 const run=await get('runs/'+runId);const jobs=await get('runs/'+runId+'/jobs?per_page=100&filter=latest');if(jobs.total_count>100)throw Error('Unexpected acceptance job count');const job=jobs.jobs.find(j=>j.name==='accept-'+id&&(!jobId||j.id===jobId));if(!job)throw Error('Missing dedicated acceptance job');assertSuccessfulAcceptance(run,job,id,commit,repo);return {runId:run.id,jobId:job.id};
}
