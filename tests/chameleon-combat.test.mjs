import test from 'node:test';
import assert from 'node:assert/strict';
import {VORCHAN_LIBRARY_RECORD as LIB} from '../shared/vorchan-trial-library.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';
import {newCondition} from '../shared/ship-condition.mjs';
import {initialWeaponHistory,resolveVorchanShipFire} from '../shared/weapon-resolution.mjs';
import {adjudicateVorchanShipTier} from '../shared/vorchan-tier-adjudicator.mjs';
import {initialiseChameleon} from '../shared/chameleon-sensors.mjs';
import {compareCSSAttack,queueCSSStandardHidden,feedCSSPublicDice,finishCSSStandardHidden,chameleonCombatTarget} from '../shared/chameleon-combat.mjs';
import {newSentriFlight,resolveFlightAttack} from '../shared/centauri-combat-data.mjs';
import {compareFighterShipCSS,replayFighterShipCSS} from '../shared/fighter-ship-combat.mjs';
import {compareBallisticShipCSS,replayBallisticShipCSS} from '../shared/ballistic-ship-impact.mjs';
import {commitBallisticLaunch,newBallisticLauncher,saturationHits} from '../shared/ballistic-weapons.mjs';
import {ballisticSalvoProfile} from '../shared/ballistic-profiles.mjs';
const real=hullProfile('centauri-centurion-v2-2e-sf');
const make=(id,owner,q,facing,hull)=>({id,owner_id:owner,q,r:0,facing,speed:0,public_state:{libraryId:hull.id},private_state:{trial:{libraryId:hull.id,condition:newCondition(hull.id),weaponReadiness:initialWeaponHistory(1,hull.id),powerAllocation:{turn:1,deactivated:[]},ewAllocation:{turn:1,offensive:{},defensive:0}}}});
function setup(){
 const source=make('a','p1',0,1,LIB),target=make('b','p2',4,4,real),t=target.private_state.trial;
 const sensor=real.scs.systems.find(s=>s.kind==='sensor');
 t.chameleon=initialiseChameleon({...real,elint:true,chameleonSensors:{sensorSystemId:sensor.id}},LIB,newCondition(LIB.id).damage);
 source.private_state.trial.ewAllocation.offensive.b=2;
 return {source,target,ships:[source,target]};
}
const id='a:twin_nose_port:1';
const shot={id,shipId:'a',targetId:'b',mountId:'twin_nose_port',gun:1,mode:'Standard',order:1,roll:7,blockers:[]};
const rolls={attackId:id,roll:7,locationRoll:12,primaryRoll:1,damageDice:[9]};
const pair=(actual,apparent)=>compareCSSAttack({...shot,targetNumber:actual,hit:7<=actual},{...shot,targetNumber:apparent,hit:7<=apparent});
const marked=d=>Object.values(d.tracks).reduce((n,t)=>n+t.marked,0);
test('ordinary ship targeting calculates both thresholds from the canonical profiles using one roll',()=>{
 const {ships,target}=setup();
 const args={turn:1,ships,declarations:[{playerId:'p1',fire:{shots:[{...shot,role:'offensive'}]}}],defences:[],rolls:[{attackId:id,roll:7}],terrainVerified:true};
 assert.equal(resolveVorchanShipFire(args).complete,false);
 const result=resolveVorchanShipFire({...args,compareChameleon:true});
 assert.equal(result.complete,true,result.results[0].blockers.join('; '));
 const p=result.results[0].cssComparison;
 assert.equal(p.actual.roll,p.apparent.roll);
 assert.equal(p.actual.breakdown.baseDefence,15);assert.equal(p.apparent.breakdown.baseDefence,12);
 assert.equal(p.actual.targetNumber-p.apparent.targetNumber,3);
 assert.equal(chameleonCombatTarget(target).private_state.trial.libraryId,LIB.id);
 assert.equal(target.public_state.libraryId,real.id);
});
test('simultaneous ship-tier replay uses both canonical SCS charts and does not mutate the snapshot',()=>{
 for(const [a,b] of [[9,9],[6,9],[9,6],[6,6]]){
  const {ships,target}=setup(),before=JSON.stringify(ships),comparison=pair(a,b);
  const args={ships,attacks:[{...comparison.actual,cssComparison:comparison}],rollJournal:[rolls],cssDamageJournal:{[id]:rolls}};
  const result=adjudicateVorchanShipTier(args);
  assert.equal(result.complete,true,JSON.stringify(result.pending));
  assert.equal(marked(result.states.b)>0,a>=7);
  assert.equal(marked(result.cssStates.b?.apparentDamage??target.private_state.trial.chameleon.apparentDamage)>0,b>=7);
  assert.equal(JSON.stringify(ships),before);
 }
});
test('hidden-only standard hits wait for separate recorded dice and reuse later public rolls',()=>{
 const {ships,target}=setup(),comparison=pair(9,6);
 const args={ships,attacks:[{...comparison.actual,cssComparison:comparison}],rollJournal:[{attackId:id,roll:7}]};
 const waiting=adjudicateVorchanShipTier(args);
 assert.equal(waiting.complete,false);assert.equal(waiting.pending[0].privateCSS,true);
 assert.equal(marked(waiting.states.b),0);
 const mount=LIB.weaponMounts.find(m=>m.id===shot.mountId),weapon=LIB.weapons.find(w=>w.id===mount.weaponId);
 let css=queueCSSStandardHidden(target.private_state.trial.chameleon,comparison,weapon,1);
 css=feedCSSPublicDice(css,[{turn:1,sides:20,value:12},{turn:1,sides:20,value:1},{turn:1,sides:10,value:9}]);
 const done=finishCSSStandardHidden(css,id);
 assert.deepEqual(done.journal,{attackId:id,locationRoll:12,primaryRoll:1,damageDice:[9]});
 const result=adjudicateVorchanShipTier({...args,cssDamageJournal:{[id]:done.journal}});
 assert.equal(result.complete,true);assert.ok(marked(result.states.b)>0);assert.equal(marked(result.cssStates.b.apparentDamage),0);
});
test('grouped fighter attacks calculate two hit counts and replay linked damage separately',()=>{
 const {target}=setup();
 const flight={...newSentriFlight(),id:'flight',owner_id:'p1',kind:'fighter-flight',status:'deployed',q:0,r:0,facing:1};
 const options={turn:1};const p=compareFighterShipCSS(flight,target,options,10);
 assert.equal(p.actual.hits,resolveFlightAttack(flight,p.actualPreview.chanceToHit,10,p.actualPreview.weapon).hits);
 assert.equal(p.apparent.hits,resolveFlightAttack(flight,p.apparentPreview.chanceToHit,10,p.apparentPreview.weapon).hits);
 const groups=(preview,hits)=>Array.from({length:hits},()=>({volleys:Array.from({length:preview.weapon.guns},()=>({damage:9,locationRoll:12,primaryRoll:1}))}));
 const state=target.private_state.trial.condition.damage;
 const result=replayFighterShipCSS({ship:target,comparison:p,realDamage:state,publicGroups:groups(p.apparentPreview,p.apparent.hits),privateGroups:groups(p.actualPreview,p.actual.hits)});
 assert.equal(result.complete,true,JSON.stringify(result));assert.equal(marked(result.realDamage)>0,p.actual.hits>0);assert.equal(marked(result.css.apparentDamage)>0,p.apparent.hits>0);
});
test('ballistic saturation uses the same roll and separate impact journals',()=>{
 const {source,target,ships}=setup();
 const launch=commitBallisticLaunch({state:newBallisticLauncher(),turn:1,source,mountId:'fixture',targets:[target],orders:[{targetId:target.id,count:2,mode:'saturation'}],geometry:()=>({arcAllowed:true,losClear:true,jammed:false})});
 const salvo=launch.salvos[0],p=compareBallisticShipCSS({salvo,source,target,units:ships,turn:1},10);
 for(const x of [p.actual,p.apparent])assert.equal(x.result.hits,saturationHits({count:salvo.count,targetNumber:x.preview.targetNumber,roll:10,step:ballisticSalvoProfile(salvo).saturationStep}));
 const volleys=x=>Array.from({length:x.result.hits},(_,i)=>({hitIndex:i+1,damage:12,locationRoll:12,primaryRoll:1}));
 const r=replayBallisticShipCSS({target,comparison:p,realDamage:target.private_state.trial.condition.damage,publicVolleys:volleys(p.apparent),privateVolleys:volleys(p.actual),turn:1});
 assert.equal(r.complete,true,JSON.stringify(r));assert.equal(marked(r.realDamage)>0,p.actual.result.hits>0);assert.equal(marked(r.css.apparentDamage)>0,p.apparent.result.hits>0);
});
