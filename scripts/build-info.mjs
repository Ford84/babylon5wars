import {execFileSync} from 'node:child_process';
export function buildInfo(version,{env=process.env,now=new Date(),git=()=>execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim()}={}){
 if(!/^\d+\.\d+\.\d+$/.test(version))throw new Error('Invalid release version');
 let commit=env.WORKERS_CI_COMMIT_SHA||env.GITHUB_SHA;
 if(!/^[a-f0-9]{7,64}$/i.test(commit||'')){try{commit=git()}catch{commit='unknown'}}
 return {version,commit:/^[a-f0-9]{7,64}$/i.test(commit||'')?commit.slice(0,7):'unknown',date:now.toISOString().slice(0,10)};
}
