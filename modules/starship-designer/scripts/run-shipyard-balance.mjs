// Run an approved balance-input JSON export in the local repository.
import {readFileSync} from 'node:fs';
import {withBattleHulls} from '../../../worker/battle-hull-scope.mjs';
import {getBuiltinShip} from '../../../shared/ship-catalog.mjs';
import {designerBases,newDraft,materialiseDraft} from '../design/ship-designer.mjs';
import {buildShipyardSnapshot} from '../catalogue/shipyard-snapshot.mjs';
import {compileTestHull} from '../catalogue/shipyard-test-hull.mjs';
import {balanceConfig,simulateBalanceDuel,summariseBalance} from '../simulation/shipyard-balance.mjs';
const [file,seed='42',pairs='3',turns='3',range='6']=process.argv.slice(2);
function example(){
 for(const b of designerBases())try{
  const draft=newDraft(b.id),s=materialiseDraft(draft).design.scs.systems.find(s=>s.kind==='weapon');
  draft.name=b.name+' Example Armour Refit';draft.operations=[{type:'edit-system',id:s.id,field:'armour',value:s.armour+1}];
  const h=compileTestHull(buildShipyardSnapshot(draft),{designId:'example-only',revision:1,combatPoints:b.cp+20,reviewNote:'Illustrative test fixture, not an approved player design.',confirmed:true});
  return {hull:h,referenceId:b.id,referenceRevision:h.experimentalTest.referenceRevision};
 }catch{}
 throw Error('No eligible example hull');
}
try{
 if(!file)throw Error('Usage: node scripts/run-shipyard-balance.mjs INPUT.json|--example [seed] [pairs] [turns] [range]');
 const input=file==='--example'?example():JSON.parse(readFileSync(file,'utf8')),h=input.hull,ref=getBuiltinShip(input.referenceId);
 if(!ref||ref.dataRevision!==input.referenceRevision)throw Error('Reference revision mismatch');
 const config=balanceConfig({seed:Number(seed),pairs:Number(pairs),turns:Number(turns),range:Number(range)});
 const results=withBattleHulls([h],()=>Array.from({length:config.pairs*2},(_,i)=>{try{return simulateBalanceDuel(h,ref,config,i)}catch(e){return {index:i,error:e.message}}}));
 const report=summariseBalance(h,ref,config,results);console.log(JSON.stringify(report,null,2));if(!report.complete)process.exitCode=1;
}catch(e){console.error(e.message);process.exitCode=1}
