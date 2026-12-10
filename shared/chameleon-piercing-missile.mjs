// CSS orchestrates journals; the ordinary piercing missile reducer owns all
// damage calculations, armour, section plans, primary redirects and choices.
import {advancePiercingMissile} from './ballistic-piercing.mjs';
import {rollDice} from './dice.mjs';
const fail=m=>{throw new RangeError(m);};
const keys={system:'systemChoice',hitChart:'sideChoice',piercingRemainder:'piercingExtra'};
export function replayCSSPiercingMissile({attack,state,libraryId,turn,adaptiveArmour,journal,draw,choicesByGroup={},preferences=[],interactive=false}){
 const choices=structuredClone(choicesByGroup);
 // Legacy Vorchan damage records omit libraryId. Supply the reviewed target
 // identity to the canonical reducer without changing the stored schema.
 const initial={...state,libraryId:state.libraryId??libraryId};
 for(let attempt=0;attempt<32;attempt++){
  let cursor=0;
  const die=sides=>{
   const old=journal.dice[cursor];
   if(old){if(old.sides!==sides)fail('Incompatible recorded piercing die');cursor++;return old.value;}
   if(!draw)fail('Missing recorded piercing dice');
   const value=rollDice(draw,sides,1)[0];journal.dice.push({sides,value});cursor++;return value;
  };
  const extras=[];
  for(let i=0;Object.hasOwn(choices[i]??{},'piercingExtra');i++)extras.push(choices[i].piercingExtra);
  const result=advancePiercingMissile({...attack,piercingExtras:extras},initial,{die,choices,adaptiveArmour,turn});
  if(result.complete){if(!Object.hasOwn(state,'libraryId'))delete result.state.libraryId;return result;}
  const p=result.pending,key=keys[p.choiceType];
  if(!key||!p.choices?.length)fail('Unsupported piercing missile choice');
  if(interactive)return {pending:{group:p.hitIndex,key,choices:[...p.choices]}};
  const value=preferences.find(x=>p.choices.includes(x))??p.choices[0];
  if(choices[p.hitIndex]?.[key]===value)fail('Repeated piercing missile choice');
  choices[p.hitIndex]={...choices[p.hitIndex],[key]:value};
 }
 fail('Piercing missile choice limit exceeded');
}
