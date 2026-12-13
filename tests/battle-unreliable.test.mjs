import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
// Narrow test-only lookup seam: apply the printed traits to a reviewed
// conventional hull with known geometry. No production catalogue promotion.
const real=new URL('../shared/hull-registry.mjs',import.meta.url).href;
const parent=new URL('../shared/battle-unreliable.mjs',import.meta.url).href;
const shim='data:text/javascript,'+encodeURIComponent('export * from '+JSON.stringify(real)+';import {hullProfile as normal} from '+JSON.stringify(real)+';export const hullProfile=id=>({...normal(id),traits:["vulnerable-to-criticals","communications-problems","sensor-fluctuations"]});');
const hook=registerHooks({resolve(specifier,context,next){if(context.parentURL===parent&&specifier==='./hull-registry.mjs')return {url:shim,shortCircuit:true};return next(specifier,context);}});
let api;try{api=await import('../shared/automated-battle.mjs');}finally{hook.deregister();}
const {createBattle,executeBattle,requiredActors,battleView}=api;
const clone=x=>JSON.parse(JSON.stringify(x));
test('battle setup and next turn use owned replayable fluctuations before power, without permanent damage',()=>{
 const rows=[{id:'a',owner_id:'p1',label:'Alpha',q:3,r:10,facing:0},{id:'b',owner_id:'p2',label:'Beta',q:6,r:7,facing:3}].map(x=>({...x,private_state:{trial:newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing)}}));
 let initial=0,s=createBattle(rows,[{user_id:'p1'},{user_id:'p2'}],'standard',{interactiveDice:true,initialDie:(n,ctx)=>{assert.equal(n,20);assert.ok(['p1','p2'].includes(ctx.actorId));initial++;return 10;}});
 assert.equal(initial,4);assert.equal(s.phase,'power');assert.equal(s.turn,1);
 assert.equal(s.journal.filter(x=>x.type==='unreliable_systems_checked').length,2);
 for(const ship of s.ships){const t=ship.private_state.trial;assert.equal(t.unreliableTurn.turn,1);assert.equal(t.condition.effects.fireControlLoss,0);assert.equal(battleView(s,ship.owner_id).ships.find(x=>x.id===ship.id).public_state.condition.fireModifier,-1);}
 // Noninteractive ordinary phases; re-enable checkpointed dice immediately
 // before the final declaration, which completes the turn without attacks.
 s.interactiveDice=false;
 for(const p of ['p1','p2'])s=executeBattle(s,p,{type:'power'});
 for(const p of ['p1','p2'])s=executeBattle(s,p,{type:'initiative'},()=>p==='p1'?8:12);
 s=executeBattle(s,'p1',{type:'ew',offensive:{b:2},defensive:1});s=executeBattle(s,'p2',{type:'ew',defensive:2});
 for(const p of s.moveOrder)s=executeBattle(s,p,{type:'movement-done'});
 s=executeBattle(s,'p1',{type:'fire',fire:{shots:[]}});
 s.interactiveDice=true;s=executeBattle(s,'p2',{type:'fire',fire:{shots:[]}});
 let count=0;const owners=[];
 while(s.diceRequest&&count<8){
  const request=s.diceRequest;assert.equal(request.label,'Unreliable Systems');assert.equal(request.sides,20);owners.push(request.actorId);
  assert.throws(()=>executeBattle(s,request.actorId==='p1'?'p2':'p1',{type:'dice-roll',requestId:request.id}),/current dice owner/);
  s=executeBattle(clone(s),request.actorId,{type:'dice-roll',requestId:request.id},()=>{count++;return 1;});
  s=executeBattle(clone(s),request.actorId,{type:'dice-ok',requestId:request.id},()=>{throw Error('Replay rerolled');});
 }
 assert.equal(count,4);assert.deepEqual(owners,['p1','p1','p2','p2']);assert.equal(s.turn,2);assert.equal(s.phase,'power');assert.equal(s.diceRequest,null);
 for(const ship of s.ships){const t=ship.private_state.trial;assert.equal(t.unreliableTurn.turn,2);assert.equal(t.condition.effects.fireControlLoss,0);assert.equal(t.condition.effects.sensorLoss,0);assert.deepEqual(t.unreliableTurn.ewLock.offensive,ship.id==='a'?{b:2}:{});}
 assert.equal(initial,4);
});
