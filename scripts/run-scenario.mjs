import {SCENARIOS,runScenario} from './battle-scenarios.mjs';
const id=process.argv[2]||'--list';
if(id==='--list')console.log(SCENARIOS.join('\n'));
else for(const name of id==='--all'?SCENARIOS:[id]){try{console.log(JSON.stringify(runScenario(name),null,2));}catch(e){console.error(name,e.stack);process.exitCode=1;}}
