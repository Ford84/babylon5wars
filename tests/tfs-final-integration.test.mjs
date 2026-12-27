import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattle,executeBattle,executeResearchStep,requiredActors} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {calculateReactorBudget} from '../shared/advanced-ship-state.mjs';
import {compulsoryEWForHull} from '../shared/compulsory-defensive-ew.mjs';
import {vorchanHitToken,applyVorchanStandardVolley} from '../shared/vorchan-damage.mjs';
import {newCondition,effectiveCondition,resolveShipCritical} from '../shared/ship-condition.mjs';
import {captureCampaignCondition,restoreCampaignCondition} from '../shared/campaign-condition.mjs';

const runner='tfs-blockade-runner-v1-2e-rpp',monitor='tfs-system-monitor-v2-2e-sf2';
test('TFS source bindings, hit routing and power budgets agree',()=>{
 const r=hullProfile(runner),m=hullProfile(monitor);
 assert.ok(r.selectable&&m.selectable);
 assert.equal(compulsoryEWForHull(r,{condition:newCondition(runner)},{available:8}),4);
 assert.deepEqual(vorchanHitToken({incoming:'port',sideChoice:'port',locationRoll:6,libraryId:runner}).candidates,['w_01','w_02']);
 assert.deepEqual(vorchanHitToken({incoming:'starboard',sideChoice:'starboard',locationRoll:6,libraryId:runner}).candidates,['w_03','w_04']);
 assert.equal(m.extraPower,-4);
 assert.throws(()=>calculateReactorBudget({hull:m}),/shortage/);
 assert.equal(calculateReactorBudget({hull:m,deactivated:['w_11','w_12','w_13','w_14']}).shortage,0);
});
test('TFS opposing hulls share the battle pipeline with human EW and AI fire',()=>{
 const players=[{user_id:'p1'},{user_id:'p2'}];
 const rows=[{id:'a',owner_id:'p1',q:7,r:10,facing:1,libraryId:runner},{id:'b',owner_id:'p2',q:11,r:10,facing:4,libraryId:monitor}].map(x=>({...x,label:x.id,speed:0,private_state:{trial:{...newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing),libraryId:x.libraryId,shipDataRevision:1}}}));
 const die=n=>n===10?7:3;
 let s=createBattle(rows,players,'standard',{combatFlow:'automatic',initialDie:die});
 const send=(p,c)=>{s=executeBattle(s,p,c,die)};
 send('p1',{type:'power'});send('p2',{type:'power',deactivated:['w_11','w_12','w_13','w_14']});
 for(const p of ['p1','p2'])send(p,{type:'initiative'});
 send('p1',{type:'ew',defensive:4,offensive:{b:4}});
 send('p2',{type:'ew',offensive:{a:8}});
 for(const p of s.moveOrder)send(p,{type:'movement-done'});
 assert.equal(s.phase,'fire_commit');
 for(let i=0;s.phase==='fire_commit'&&i<3;i++){
  const p=requiredActors(s)[0];
  if(p==='p2')s=executeResearchStep({...s,opponentBehaviour:'basic'},p,null,die);
  else send(p,{type:'fire',fire:{shots:[]}});
 }
 const declaration=s.declarations.find(d=>d.playerId==='p2');
 assert.ok(declaration?.fire?.shots?.some(x=>x.mountId==='w_06'||x.mountId==='w_01'));
});
test('real TFS hull damage and depleted stores survive campaign restoration',()=>{
 for(const id of [runner,monitor]){
  const condition=newCondition(id);
  condition.damage=applyVorchanStandardVolley({state:condition.damage,damage:6,incoming:'forward',forcedChart:'primary',locationRoll:1,sideChoice:'port'}).state;
  const trial={libraryId:id,shipDataRevision:1,condition,ammunitionReserve:{test:1},marineReserve:0};
  const ship={id:'old',owner_id:'p',private_state:{trial}};
  const saved=captureCampaignCondition({status:'finished',turn:5,ships:[ship],fighterFlights:[],shuttles:[]},ship);
  const next={id:'new',owner_id:'p',private_state:{trial:{libraryId:id,condition:newCondition(id)}}};
  const restored=restoreCampaignCondition({fighterFlights:[],shuttles:[]},next,JSON.parse(JSON.stringify(saved)),{catalogId:id,dataRevision:1});
  assert.deepEqual(restored.condition.damage,condition.damage);
  assert.deepEqual(restored.ammunitionReserve,{test:1});
  assert.equal(restored.marineReserve,0);
  assert.equal(effectiveCondition(restored,1).shipDestroyed,false);
 }
});

test('real Runner sensor criticals reduce compulsory EW and persist independently of temporary losses',()=>{
 const trial={libraryId:runner,shipDataRevision:1,condition:newCondition(runner)};
 const result=resolveShipCritical(trial,1,{systemId:'sensors',kind:'damage'},19);
 assert.equal(result.trial.condition.effects.qualifyingSensorCriticalLoss,2);
 assert.equal(compulsoryEWForHull(hullProfile(runner),result.trial,{available:6}),3);
 const ship={id:'old',owner_id:'p',private_state:{trial:result.trial}};
 const saved=captureCampaignCondition({status:'finished',turn:5,ships:[ship]},ship);
 const next={id:'new',owner_id:'p',private_state:{trial:{libraryId:runner,condition:newCondition(runner)}}};
 const restored=restoreCampaignCondition({},next,JSON.parse(JSON.stringify(saved)),{catalogId:runner,dataRevision:1});
 assert.equal(compulsoryEWForHull(hullProfile(runner),restored,{available:6}),3);
});
