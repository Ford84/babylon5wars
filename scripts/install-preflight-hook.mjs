import {execFileSync} from 'node:child_process';
const git=args=>execFileSync('git',args,{encoding:'utf8'}).trim();
let old='';try{old=git(['config','--get','core.hooksPath']);}catch(e){if(e.status!==1)throw e;}
if(old&&old!=='.githooks')throw Error('Existing hooksPath '+old+'; integrate npm run preflight into existing hooks manually');
git(['config','--local','core.hooksPath','.githooks']);
console.log('Local staged preflight hook enabled. Disable with git config --local --unset core.hooksPath.');
