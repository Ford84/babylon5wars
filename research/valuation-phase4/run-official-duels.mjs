// Read-only offline research: no gameplay activation, pricing or deployment.
import {readFile,writeFile,unlink,mkdir} from 'node:fs/promises';
import {hullProfile,HULL_PROFILES} from '../../shared/hull-registry.mjs';
const base=new URL('../../modules/starship-designer/simulation/shipyard-balance.mjs',import.meta.url);
const temp=new URL('./.phase4-local-'+process.pid+'.mjs',base);
const source=await readFile(base,'utf8');
const guard="if(!int(index,0,c.pairs*2-1)||!hull.experimentalTest||hullProfile(hull.id)!==hull||reference.id!==hull.experimentalTest.referenceId||reference.dataRevision!==hull.experimentalTest.referenceRevision)throw new RangeError('Missing scoped approved hull or matching reference');";
const official=h=>h&&!h.experimentalTest&&!h.id.startsWith('custom-test:')&&h.source&&h.selectable&&h.automaticCombatReady&&h.scs?.systems?.length&&['Centauri Republic','Minbari','Narn','Narn Regime'].includes(h.faction);
if(source.split(guard).length!==2)throw Error('Guard changed; stop');
const replacement="if(!int(index,0,c.pairs*2-1)||hull.experimentalTest||reference.experimentalTest||hullProfile(hull.id)!==hull||hullProfile(reference.id)!==reference||!hull.automaticCombatReady||!reference.automaticCombatReady||!hull.selectable||!reference.selectable)throw new RangeError('Not a registered combat-ready official pair');";
const pairs=[
['centauri-primus-v3-2e-sf','minbari-tinashi-v3-2e-sf'],
['centauri-vorchan-v3-2e-sf','narn-trakk-v2-2e-sf'],
['centauri-centurion-v2-2e-sf','narn-gquan-v3-2e-sf'],
['minbari-torotha-v2-2e-sf','narn-thentus-v2-2e-sf'],
['minbari-neshatan-v2-2e-sf','centauri-octurion-v2-2e-sf'],
['minbari-sharlin-v3-2e-sf','minbari-neshatan-v2-2e-sf'],
['narn-gquan-v3-2e-sf','narn-gstor-v2-2e-sf2'],
['centauri-primus-v3-2e-sf','centauri-primus-maximus-v2-2e-sf']
];
const reports=[],blocked=[];
await mkdir('phase4-validation-results',{recursive:true});
await writeFile(temp,source.replace(guard,replacement),{flag:'wx'});
try{
const {balanceConfig,simulateBalanceDuel,summariseBalance}=await import(temp.href);
for(const [a,b] of pairs){
 const left=hullProfile(a),right=hullProfile(b);
 if(!official(left)||!official(right)){blocked.push({a,b,reason:'not registered, selectable or combat-ready',left:left&&{name:left.name,selectable:left.selectable,ready:left.automaticCombatReady},right:right&&{name:right.name,selectable:right.selectable,ready:right.automaticCombatReady}});continue;}
 for(const range of [3,6,12]){
 const config=balanceConfig({seed:7342,pairs:1,turns:3,range});
 const trials=[];
 for(let i=0;i<2;i++)try{trials.push(simulateBalanceDuel(left,right,config,i));}catch(e){trials.push({index:i,error:e.stack??String(e)});}
 const report=summariseBalance(left,right,config,trials);reports.push(report);
 console.log(JSON.stringify({pair:[a,b],range,completed:report.completed,failed:report.failed,custom:report.custom,reference:report.reference,outcomes:report.outcomes,errors:trials.filter(r=>r.error)}));
 }
}
const result={researchOnly:true,method:'authoritative stationary-duel; no manoeuvres, craft, ballistic launches, piercing or sustained fire',plannedPairs:pairs.length,blocked,reports};
await writeFile('phase4-validation-results/official-duels.json',JSON.stringify(result,null,2));
console.log('PHASE4_SUMMARY '+JSON.stringify({planned:pairs.length*6,completed:reports.reduce((s,r)=>s+r.completed,0),failed:reports.reduce((s,r)=>s+r.failed,0),blocked}));
if(!reports.length||reports.some(r=>!r.complete)||blocked.length)process.exitCode=1;
}finally{await unlink(temp);}
