import {newSentriFlight,fighterFlightStatus,resolveFighterVolleys} from '../shared/centauri-combat-data.mjs';
import {prepareFighterExchange,advanceFighterExchange,fighterExchangePrompt,finishFighterExchange} from '../shared/fighter-combat.mjs';
import assert from 'node:assert/strict';
import {createBattle,executeBattle,battleView} from '../shared/automated-battle.mjs';
import {newVorchanTrialState} from '../shared/vorchan-trial-library.mjs';
import {finishShipTurn} from '../shared/ship-condition.mjs';
export function runScenario(id,{observe=null}={}){
 const trace=[];
 let s=createBattle([{id:'a',owner_id:'p1',label:'Alpha',q:3,r:10,facing:0},{id:'b',owner_id:'p2',label:'Beta',q:6,r:7,facing:3}].map(x=>({...x,private_state:{trial:newVorchanTrialState(x.id,x.owner_id,x.q,x.r,x.facing)}})),[{user_id:'p1'},{user_id:'p2'}],'standard',{combatFlow:'automatic'});
 function send(actor,command,values=[]){
  const dice=[];let i=0;
  const entry={actor,command,turn:s.turn,phase:s.phase,dice};trace.push(entry);
  try{const before=observe?structuredClone(s):null;s=executeBattle(s,actor,command,sides=>{const value=values[i++]??5;if(value<1||value>sides)throw Error('Invalid scripted die');dice.push({sides,value});return value;});entry.after={turn:s.turn,phase:s.phase};if(observe)observe({before,after:s,actor,command,dice,views:['p1','p2'].map(p=>[p,battleView(s,p)])});}catch(e){throw Error(JSON.stringify({id,trace,error:e.message}),{cause:e});}
 }
 const ready=()=>{for(const p of ['p1','p2'])send(p,{type:'power'});send('p1',{type:'initiative'},[2]);send('p2',{type:'initiative'},[7]);for(const p of ['p1','p2'])send(p,{type:'ew',offensive:{[p==='p1'?'b':'a']:8}});for(const p of s.moveOrder)send(p,{type:'movement-done'});assert.equal(s.phase,'fire_commit');};
 const fire=(p,shots,values)=>send(p,{type:'fire',fire:{shots}},values);
 const shot=(shipId,targetId)=>({shipId,targetId,mountId:'plasma_forward',gun:1,role:'offensive',chargeTurns:3,order:1});
 switch(id){
 case 'empty-turn':ready();fire('p1',[]);fire('p2',[]);assert.equal(s.turn,2);assert.equal(s.phase,'power');break;
 case 'mutual-fire':ready();fire('p1',[shot('a','b')]);fire('p2',[shot('b','a')],[1,1,4,1,10,10,10,10,4,1,10,10,10,10]);assert.equal(s.turn,2);for(const x of s.ships)assert.equal(x.private_state.trial.condition.damage.tracks.plasma_forward.marked,10);break;
 case 'interception':ready();fire('p1',[shot('a','b')]);fire('p2',[{shipId:'b',mountId:'twin_nose_port',gun:1,role:'defensive'}]);assert.equal(s.phase,'fire_resolution');send('p2',{type:'defence',assignments:[{shipId:'b',mountId:'twin_nose_port',gun:1,attackId:'a:plasma_forward:1'}]},[20]);assert.equal(s.turn,2);assert.equal(s.journal.find(x=>x.type==='damage_resolved').attacks[0].hit,false);break;
 case 'section-loss':{const t=s.ships[0].private_state.trial;t.condition.damage.tracks.forward_structure.marked=48;t.condition.damage.destroyedSections=['forward'];const r=finishShipTurn(t,1,()=>1);assert.equal(r.trial.condition.damage.tracks.plasma_forward.marked,10);assert.deepEqual(r.trial.condition.damage.sectionsLost,['forward']);s.ships[0].private_state.trial=r.trial;break;}
 case 'fighter-exchange':{
 const flights=['a','b'].map((id,i)=>({...newSentriFlight(),id,owner_id:'p'+(i+1),kind:'fighter-flight',status:'deployed'}));
 const dice=[];const die=n=>{const value=n===20?1:Math.min(6,n);dice.push({sides:n,value});return value;};
 let exchange=prepareFighterExchange(flights,[{attackerId:'a',targetId:'b'},{attackerId:'b',targetId:'a'}],()=>({allowed:true,range:1,direction:'forward'}),die);
 assert.equal(exchange.attacks.length,2);
 assert.ok(exchange.attacks.every(a=>a.result.hits>0));
 for(let i=0;fighterExchangePrompt(exchange);i++){assert.ok(i<12);const p=fighterExchangePrompt(exchange);trace.push({actor:p.actorId,slot:p.slots[0],target:p.targetId});exchange=advanceFighterExchange(exchange,p.actorId,p.slots[0]);}
 const result=finishFighterExchange(exchange,die);
 assert.ok(result.damageLog.length>0);trace.push({dice,checks:result.checks,damage:result.damageLog});break;
 }
 case 'ship-to-fighter-damage':{
 const result=resolveFighterVolleys(newSentriFlight(),{slot:1,direction:'forward',volleys:[20],plasma:true});
 assert.equal(fighterFlightStatus(result.flight).activeCount,5);trace.push({damage:result.results,status:result.status});break;
 }
 default:throw Error('Unknown scenario '+id);
 }
 return {id,trace,turn:s.turn,phase:s.phase,journal:s.journal};
}
export const SCENARIOS=Object.freeze(['empty-turn','mutual-fire','interception','section-loss','fighter-exchange','ship-to-fighter-damage']);
