// Rules Compendium PDF pp84–86; Kitchen Sink §§8.5.4, 8.6.8.
// Weapon numbers are supplied by the reviewed individual SCS, not faction.
const check=(ok,m)=>{if(!ok)throw new RangeError(m)};
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const pos=n=>Number.isSafeInteger(n)&&n>0;
export function molecularSlicerCharge({turn,lastFiredTurn=null,profiles}){
 check(pos(turn)&&Array.isArray(profiles)&&profiles.length&&profiles.every((p,i)=>p.turns===i+1&&pos(p.dice)&&nat(p.constant)),'Invalid source slicer profiles');
 check(lastFiredTurn===null||pos(lastFiredTurn)&&lastFiredTurn<=turn,'Invalid slicer firing history');
 if(lastFiredTurn===turn)return null;
 const charge=lastFiredTurn===null?profiles.length:Math.min(profiles.length,turn-lastFiredTurn);
 return {...profiles[charge-1]};
}
export function planMolecularSlicer({turn,lastFiredTurn=null,profiles,light=false,defence=[],offence=[],eligibleTarget=()=>false}){
 const charge=molecularSlicerCharge({turn,lastFiredTurn,profiles});
 check(charge,'Slicer has already fired this turn');
 check(Array.isArray(defence)&&Array.isArray(offence)&&defence.length+offence.length>0&&(!light||!defence.length),'Invalid slicer orders');
 check([...defence,...offence].every(o=>typeof o.targetId==='string'&&nat(o.dice)&&nat(o.constant??0)&&(o.dice+(o.constant??0)>0)&&eligibleTarget(o.targetId,o.fighterSlot??null)===true),'Invalid slicer shot or arc');
 check(defence.every(o=>(o.constant??0)%6===0),'Defensive constant damage must be spent in units of six');
 const all=[...defence,...offence],dice=all.reduce((n,o)=>n+o.dice,0),constant=all.reduce((n,o)=>n+(o.constant??0),0);
 check(dice<=charge.dice&&constant<=charge.constant,'Slicer charge budget exceeded');
 return {lastFiredTurn:turn,charge,unspent:{dice:charge.dice-dice,constant:charge.constant-constant},defence:defence.map(o=>({targetId:o.targetId,intercept:-2*(o.dice+(o.constant??0)/6),noDegradation:true})),offence:offence.map((o,i)=>({...o,constant:o.constant??0,toHitModifier:-(defence.length+i),damageMode:'raking',rakeSize:light?10:15,ignoresOrdinaryArmour:true,adaptiveMolecularArmourApplies:true,interceptable:false}))};
}
export function vortexDisruption({baseToHit,range,rangePenalty=1,roll,pointOpen,inArc,occupants=[]}){
 // Original general rules say base 20. Shadow Cruiser v2 SCS prints 24.
 // The source-review caller must choose the documented per-card base.
 check([20,24].includes(baseToHit)&&nat(range)&&pos(rangePenalty)&&pos(roll)&&roll<=20&&typeof pointOpen==='boolean'&&typeof inArc==='boolean','Invalid vortex disruption attack');
 check(pointOpen&&inArc,'An open jump point in arc is required');
 const threshold=baseToHit-range*rangePenalty,hit=roll<=threshold;
 if(!hit)return {hit:false,threshold,collapse:false,occupants:[]};
 check(Array.isArray(occupants)&&occupants.every(o=>typeof o.id==='string'&&typeof o.advancedEscape==='boolean'&&nat(o.distanceMoved))&&new Set(occupants.map(o=>o.id)).size===occupants.length,'Invalid jump point occupants');
 return {hit:true,threshold,collapse:true,occupants:occupants.map(o=>{
  if(!o.advancedEscape)return {id:o.id,outcome:'destroyed'};
  check(pos(o.escapeRoll)&&o.escapeRoll<=20,'Advanced drive escape roll required');
  const required=threshold-roll+o.distanceMoved;
  return {id:o.id,required,outcome:o.escapeRoll>=required?'escaped':'destroyed'};
 })};
}
