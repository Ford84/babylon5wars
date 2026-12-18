import {surpriseInitiativeGroup} from './campaign-readiness.mjs';
import {isStarbase} from './starbase-rules.mjs';
import {hullProfile} from './hull-registry.mjs';
import {officerState,officerModifiers} from './officer-rules.mjs';
import {scopedDice} from './dice.mjs';
import {activeSmallCraft} from './vorchan-operations.mjs';
import {effectiveCondition} from './ship-condition.mjs';
const trial=x=>x.private_state.trial;
const helmsman=x=>{const h=hullProfile(trial(x).libraryId);return h?Number(officerModifiers(h,officerState(trial(x),h)).helmsman):0;};
const live=(x,t)=>!x.withdrawn&&!effectiveCondition(trial(x),t).shipDestroyed;
const record=(s,type,details)=>{s.journal.push({turn:s.turn,phase:s.phase,type,...details});};
const fail=m=>{throw new RangeError(m)};
export function initiativeOrder(s,die){
 const units=s.operations?[...s.ships.filter(x=>live(x,s.turn)&&!isStarbase(hullProfile(trial(x).libraryId))),...activeSmallCraft(s).map(x=>({...x,private_state:{trial:{initiative:x.initiative}}}))]:s.ships.filter(x=>live(x,s.turn)&&!isStarbase(hullProfile(trial(x).libraryId)));
 const group=x=>surpriseInitiativeGroup(x,s.turn);
 const ordered=units.sort((a,b)=>group(a)-group(b)||trial(a).initiative.total-trial(b).initiative.total||helmsman(a)-helmsman(b));
 if(!s.operations&&ordered.length===2&&trial(ordered[0]).initiative.total===trial(ordered[1]).initiative.total&&helmsman(ordered[0])===helmsman(ordered[1])){
  const rolls=[];let a,b;do{a=scopedDice(die,{actorId:ordered[0].owner_id,unitId:ordered[0].id,label:'Initiative Tie-Break'})(20);b=scopedDice(die,{actorId:ordered[1].owner_id,unitId:ordered[1].id,label:'Initiative Tie-Break'})(20);rolls.push([a,b]);if(rolls.length>200)fail('Initiative roll-off could not resolve');}while(a===b);
  record(s,'initiative_rolloff',{ships:ordered.map(x=>x.id),rolls});if(a>b)ordered.reverse();
 }
 if(s.operations){
  // Resolve every opposing tie using the printed bonus, then server roll-offs.
  ordered.sort((a,b)=>group(a)-group(b)||trial(a).initiative.total-trial(b).initiative.total||helmsman(a)-helmsman(b)||trial(a).initiative.printedBonus-trial(b).initiative.printedBonus);
  for(let i=0;i<ordered.length;i++)for(let j=i+1;j<ordered.length;j++)if(ordered[i].owner_id!==ordered[j].owner_id&&group(ordered[i])===group(ordered[j])&&trial(ordered[i]).initiative.total===trial(ordered[j]).initiative.total&&helmsman(ordered[i])===helmsman(ordered[j])&&trial(ordered[i]).initiative.printedBonus===trial(ordered[j]).initiative.printedBonus){let a,b,n=0;do{a=scopedDice(die,{actorId:ordered[i].owner_id,unitId:ordered[i].id,label:'Initiative Tie-Break'})(20);b=scopedDice(die,{actorId:ordered[j].owner_id,unitId:ordered[j].id,label:'Initiative Tie-Break'})(20);if(++n>200)fail('Initiative roll-off could not resolve');}while(a===b);record(s,'initiative_rolloff',{ships:[ordered[i].id,ordered[j].id],rolls:[[a,b]]});if(a>b)[ordered[i],ordered[j]]=[ordered[j],ordered[i]];}
  s.unitMoveOrder=ordered.map(x=>x.id);s.unitLocks={};
 }
 s.moveOrder=ordered.map(x=>x.owner_id);record(s,'initiative_order',{shipIds:ordered.map(x=>x.id)});
}
