import {rollDice} from './dice.mjs';
import {aiControllerPolicy} from './opponent-behaviour.mjs';
const explicitRolls=new Set(['initiative','combat-roll','critical-roll']);
class AwaitDice extends Error{constructor(request){super('Dice required');this.request=request;}}
// Presentation is public, display-only metadata; older saved checkpoints remain replayable.
const diceIdentity=({presentation,...context}={})=>context;
const event=(s,type,details)=>({turn:s.turn,phase:s.phase,type,...details});
export function diceRequestView(s){
 const r=s.diceRequest;if(!r)return null;
 // Derive display-only table identity without altering the saved dice context.
 const earlier=(s.diceTransaction?.rolls??[]).slice(0,r.values?-1:undefined);
 const ruleTable=r.label==='Hyperspace Current'?(earlier.some(x=>x.context?.label==='Hyperspace Current')?'hyperspace-direction':'hyperspace-current'):null;
 return {...(ruleTable?{ruleTable}:{}),...(r.presentation?{presentation:r.presentation}:{}),id:r.id,actorId:r.actorId,label:r.label,sides:r.sides,count:r.count,unitId:r.unitId,targetId:r.targetId,formula:r.formula,values:r.values??null};
}
// Commands run against an isolated snapshot. A missing die pauses the command;
// replay consumes saved results, never fresh randomness or partial mutations.
export function executeWithDice(state,playerId,command,random,execute){
 if(!state.interactiveDice||state.combatFlow==='automatic'&&state.cssInteractiveResearch!==1)return execute(state,playerId,command,random);
 let tx,serial=state.diceSerial??0;const journal=[];
 if(state.diceRequest){
  const r=state.diceRequest;
  if(playerId!==r.actorId||command.requestId!==r.id)throw new RangeError('Wait for the current dice owner and request');
  tx=structuredClone(state.diceTransaction);
  if(command.type==='dice-roll'&&!r.values){
   const values=rollDice(random,r.sides,r.count);
   const next=structuredClone(state);next.diceRequest.values=values;
   next.diceTransaction.rolls.push({sides:r.sides,count:r.count,context:tx.pendingContext,values});
   next.journal=[event(state,'dice_rolled',{...diceRequestView(next)})];
   return next;
  }
  if(command.type!=='dice-ok'||!r.values)throw new RangeError('Roll or acknowledge the current dice');
 }else{
  if(['dice-roll','dice-ok'].includes(command.type))throw new RangeError('No dice request is pending');
  const base=structuredClone(state);base.journal=[];
  tx={base,playerId,command:structuredClone(command),rolls:[]};
 }
 {
  let cursor=0;
  const die=sides=>die.roll(sides,1,{})[0];die.interactive=true;
  die.roll=(sides,count,context={})=>{
   // Context identity prevents an altered replay from consuming unrelated dice.
   const saved=tx.rolls[cursor++];
   if(saved){
    if(saved.sides!==sides||saved.count!==count||JSON.stringify(diceIdentity(saved.context))!==JSON.stringify(diceIdentity(context)))throw new RangeError('Dice replay mismatch');
    return [...saved.values];
   }
   // A server-authored private umpire roll participates in checkpoint replay
   // but produces no public request, event or serial gap. Never accept this
   // flag from a client command; only trusted rules supply dice context.
   if(context.privateTo){const values=rollDice(random,sides,count);tx.rolls.push({sides,count,context,values});return values;}
   const actorId=context.actorId??tx.playerId;
   const request={...(context.presentation?{presentation:context.presentation}:{}),id:String(serial+1),actorId,label:context.label??tx.command.type.replaceAll('-',' ')+' roll',sides,count,unitId:context.unitId??tx.command.unitId??tx.command.shipId,targetId:context.targetId,formula:context.formula??count+'D'+sides};
   if(aiControllerPolicy(tx.base,actorId)!==null||explicitRolls.has(tx.command.type)&&!context.label){
    serial++;const values=rollDice(random,sides,count);tx.rolls.push({sides,count,context,values});
    journal.push(event(tx.base,'dice_rolled',{...request,values}));return values;
   }
   tx.pendingContext=context;throw new AwaitDice(request);
  };
  try{
   const next=execute(tx.base,tx.playerId,tx.command,die);
   next.diceSerial=serial;next.diceRequest=null;next.diceTransaction=null;
   next.journal=[...journal,...next.journal];return next;
  }catch(e){
   if(!(e instanceof AwaitDice))throw e;
   serial++;const next=structuredClone(tx.base);
   next.diceSerial=serial;next.diceRequest=e.request;next.diceTransaction=tx;
   next.journal=[...journal,event(next,'dice_requested',diceRequestView(next))];return next;
  }
 }
}
