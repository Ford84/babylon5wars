import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {sustainedConfig,initialSustainedState,beginSustainedTurn,resolveSustainedShot,sustainedShot} from '../shared/sustained-fire.mjs';
// Apply the printed Optine trait to one registered test hull, only at
// the offensive misfire port. Production catalogue remains unchanged.
const real=new URL('../shared/unreliable-systems.mjs',import.meta.url).href;
const parents=['weapon-resolution','guided-combat','battle-combat-phase'].map(x=>new URL('../shared/'+x+'.mjs',import.meta.url).href);
const shim='data:text/javascript,'+encodeURIComponent('export * from '+JSON.stringify(real)+';import {offensiveMisfire as roll,weaponMisfireRequired as required} from '+JSON.stringify(real)+';const fixture=(h,s)=>s.shipId==="a"?{...h,traits:["weapon-misfirings"]}:h;export const offensiveMisfire=(h,s,d,c)=>roll(fixture(h,s),s,d,c);export const weaponMisfireRequired=(h,s)=>required(fixture(h,s),s);');
const hook=registerHooks({resolve(specifier,context,next){if(parents.includes(context.parentURL)&&specifier==='./unreliable-systems.mjs')return {url:shim,shortCircuit:true};return next(specifier,context);}});
let api;try{api=await import('../shared/automated-battle.mjs');}finally{hook.deregister();}
const {createBattle,executeBattle}=api;
const clone=x=>JSON.parse(JSON.stringify(x));
function ready(combatFlow='guided',interactiveDice=false){
 let s=createBattle([{id:'a',owner_id:'p1',label:'Alpha',q:3,r:10,facing:0},{id:'b',owner_id:'p2',label:'Beta',q:6,r:7,facing:3}].map(x=>({...x,private_state:{trial:newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing)}})),[{user_id:'p1'},{user_id:'p2'}],'standard',{combatFlow});
 for(const p of ['p1','p2'])s=executeBattle(s,p,{type:'power'});
 s=executeBattle(s,'p1',{type:'initiative'},()=>1);s=executeBattle(s,'p2',{type:'initiative'},()=>20);
 s=executeBattle(s,'p1',{type:'ew',offensive:{b:8}});s=executeBattle(s,'p2',{type:'ew'});
 for(const p of s.moveOrder)s=executeBattle(s,p,{type:'movement-done'});
 s.interactiveDice=interactiveDice;return s;
}
const shot=(gun,order=gun)=>({shipId:'a',targetId:'b',mountId:'twin_nose_port',gun,role:'offensive',order});
function declare(s,shots){s=executeBattle(s,'p1',{type:'fire',fire:{shots}});return executeBattle(s,'p2',{type:'fire',fire:{shots:[]}});}
function step(s,type,die=()=>{throw Error('unexpected roll')}){return executeBattle(s,s.resolution.actorId,{type,stage:s.resolution.stage,attackId:s.resolution.attack.id},die);}
test('guided independent twin guns roll D10; a misfire skips D20 and damage yet expends the gun',()=>{
 let s=declare(ready(),[shot(1),shot(2)]);const before=clone(s.ships[1].private_state.trial.condition.damage);
 s=step(s,'combat-roll',n=>{assert.equal(n,10);return 1;});
 assert.equal(s.resolution.attack.misfired,true);assert.equal(s.resolution.attack.hit,false);assert.equal(s.resolution.attack.roll,null);
 s=step(s,'combat-ok');assert.equal(s.resolution.attack.gun,2);
 const dice=[2,20];s=step(s,'combat-roll',n=>{assert.equal(n,dice.length===2?10:20);return dice.shift();});
 assert.equal(s.resolution.attack.misfired,false);assert.equal(s.resolution.attack.hit,false);
 s=step(s,'combat-ok');assert.equal(s.turn,2);
 const history=s.ships[0].private_state.trial.weaponReadiness.twin_nose_port;
 assert.equal(history[1].lastFiredTurn,1);assert.equal(history[2].lastFiredTurn,1);assert.deepEqual(s.ships[1].private_state.trial.condition.damage.tracks,before.tracks);
});
test('interactive D10 belongs to the firing owner and survives save/replay without fresh dice',()=>{
 let s=declare(ready('guided',true),[shot(1)]);
 s=step(s,'combat-roll');assert.equal(s.diceRequest.label,'Weapon Misfire');assert.equal(s.diceRequest.actorId,'p1');assert.equal(s.diceRequest.sides,10);
 assert.throws(()=>executeBattle(s,'p2',{type:'dice-roll',requestId:s.diceRequest.id}),/current dice owner/);
 s=executeBattle(clone(s),'p1',{type:'dice-roll',requestId:s.diceRequest.id},()=>1);
 s=executeBattle(clone(s),'p1',{type:'dice-ok',requestId:s.diceRequest.id},()=>{throw Error('reroll');});
 assert.equal(s.resolution.attack.misfired,true);assert.equal(s.diceRequest,null);
 s=step(s,'combat-ok');assert.equal(s.turn,2);assert.equal(s.ships[0].private_state.trial.weaponReadiness.twin_nose_port[1].lastFiredTurn,1);
});
test('automatic combat consumes a misfire without location or damage dice',()=>{
 let s=ready('automatic');const before=clone(s.ships[1].private_state.trial.condition.damage.tracks);
 s=executeBattle(s,'p1',{type:'fire',fire:{shots:[shot(1)]}});
 let rolls=0;s=executeBattle(s,'p2',{type:'fire',fire:{shots:[]}},n=>{assert.equal(n,10);rolls++;return 1;});
 assert.equal(rolls,1);assert.equal(s.turn,2);assert.deepEqual(s.ships[1].private_state.trial.condition.damage.tracks,before);
 assert.equal(s.ships[0].private_state.trial.weaponReadiness.twin_nose_port[1].lastFiredTurn,1);
});
test('sustained first misfire preserves a legal second attempt; an automatic continuation can also misfire',()=>{
 const cfg=sustainedConfig({power:2,armingTurns:1}),conditions={targetId:'b',inArc:true,lineOfSight:true,movementQualified:true};
 const first=beginSustainedTurn(cfg,initialSustainedState(),{turn:1,power:4});
 let n=resolveSustainedShot(cfg,first,conditions,false,{misfired:true});assert.equal(n.active.shots,1);assert.equal(n.active.hasHit,false);
 n=beginSustainedTurn(cfg,n,{turn:2,power:4});assert.equal(sustainedShot(cfg,n,conditions).automaticHit,false);assert.equal(sustainedShot(cfg,n,conditions).allowed,true);
 assert.equal(resolveSustainedShot(cfg,n,conditions,true).cooldownTurn,3);
 let hit=resolveSustainedShot(cfg,first,conditions,true);hit=beginSustainedTurn(cfg,hit,{turn:2,power:4});
 assert.equal(sustainedShot(cfg,hit,conditions).automaticHit,true);assert.throws(()=>resolveSustainedShot(cfg,hit,conditions,false),/Invalid hit/);
 const miss=resolveSustainedShot(cfg,hit,conditions,false,{misfired:true});assert.equal(miss.active.shots,2);assert.equal(miss.cooldownTurn,3);
});
