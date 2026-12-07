// Fixed warhead piercing uses the shared beam-plan and no-overkill adapter.
import {piercingSections,beamPlan,applyBeamPart} from './beam-damage.mjs';
import {hullProfile} from './hull-registry.mjs';
import {defensiveDamage} from './advanced-defences.mjs';
import {vorchanHitToken} from './vorchan-damage.mjs';
import {rollDice} from './dice.mjs';
export function advancePiercingMissile(attack,state,{die,choices={},adaptiveArmour=null}={}){
 const a=structuredClone(attack),s=a.salvo,p=a.preview,trace=[],exposures=[];
 let current=structuredClone(state);
 const result=(pending=null)=>({attack:a,state:current,trace,exposures,complete:!pending,pending});
 if(!a.result.hits||current.shipDestroyed)return result();
 const hull=hullProfile(state.libraryId),incoming=p.direction,side=['port','starboard'].includes(incoming),relative=p.incoming?.relative;
 const ask=(choiceType,choices,hitIndex)=>result({attackId:s.id,hitIndex,actorId:p.defenderId,targetId:s.targetId,choiceType,choices});
 const automaticSide=side&&!['capital','base'].includes(hull.class)&&Number.isFinite(relative)&&Math.abs(relative-90)>1e-8&&Math.abs(relative-270)>1e-8?(relative<90||relative>270?'forward':'aft'):null;
 const sideChoice=automaticSide??choices[-1]?.sideChoice??null;
 const sections=piercingSections(state.libraryId,incoming,sideChoice);
 if(!sections)return ask('hitChart',['forward','aft'],-1);
 // A fixed warhead has no damage dice to reduce on smaller hulls.
 const protection=defensiveDamage({damage:Math.max(0,30-(s.damageLoss??0)),shield:p.shield,adaptiveArmour,weaponCategory:'ballistic'});
 const damage={piercing:true,damage:protection.damage,adaptiveArmour:protection.adaptiveArmour};
 if(!damage.damage)return result();
 const remainder=damage.damage%sections.length,extras=a.piercingExtras??=[];
 if(extras.length<remainder)return ask('piercingRemainder',sections.filter(x=>!extras.includes(x)),extras.length);
 const parts=beamPlan(damage,state.libraryId,incoming,sideChoice,extras);
 const dice=a.piercingRolls??=[];
 const roll=(label,i)=>rollDice(die,20,1,{actorId:s.ownerId,unitId:s.sourceId,targetId:s.targetId,attackId:s.id,label,hitIndex:i+1})[0];
 for(let i=0;i<parts.length&&!current.shipDestroyed;i++){
  const part=parts[i];
  if(!part.damage||part.chart&&current.sectionsLost?.includes(part.chart))continue;
  let v=dice[i];
  if(!v){
   const discarded=[];let locationRoll=roll('Piercing Missile Hit Location',i);
   while(part.chart&&hull.hitCharts[part.chart]?.find(([lo,hi])=>locationRoll>=lo&&locationRoll<=hi)?.[2]==='primary'){
    if(discarded.length>=10000)throw new RangeError('Piercing location reroll limit exceeded');
    discarded.push(locationRoll);locationRoll=roll('Piercing Missile Location Reroll',i);
   }
   v=dice[i]={locationRoll,discarded,primaryRoll:null};
  }
  const chartChoice=sideChoice??choices[i]?.sideChoice??null;
  const hit=vorchanHitToken({incoming,locationRoll:v.locationRoll,primaryRoll:v.primaryRoll,sideChoice:chartChoice,libraryId:state.libraryId,forcedChart:part.chart});
  if(hit.choiceType==='hitChart')return ask('hitChart',hit.choices,i);
  if(hit.choiceType==='primaryRoll'&&v.primaryRoll===null)v.primaryRoll=roll('Piercing Missile Primary Location',i);
  const r=applyBeamPart({state:current,damage,part,incoming,location:{...v,sideChoice:chartChoice,systemChoice:choices[i]?.systemChoice??null}});
  if(r.requiresChoice)return ask(r.choiceType,r.choices,i);
  current=r.state;trace.push(...r.trace.map(t=>({...t,piercingPart:i+1,chart:part.chart,discarded:[...v.discarded]})));
 }
 exposures.push({attackId:s.id,targetId:s.targetId,weaponCategory:'ballistic',damageBeforeArmour:damage.damage});
 return result();
}
