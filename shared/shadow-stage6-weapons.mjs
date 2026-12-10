// Source: 2E Compendium PDF pp84–86, Wars of the Ancients printed p59 (explicit heavy one-turn Piercing), original Cruiser/Battle Cruiser SCS. The Battle Cruiser card's one-turn mode conflicts; staged profile follows chapter text.
const profiles={"light-molecular-slicer-beam":{"dice":[4,6,8],"constant":[4,6,8],"raking":10,"defensive":false,"modes":[["Raking"],["Raking"],["Raking"]]},"molecular-slicer-beam":{"dice":[8,12,16],"constant":[12,24,36],"raking":15,"defensive":true,"modes":[["Raking"],["Raking"],["Raking"]]},"heavy-molecular-slicer-beam":{"dice":[8,16,24],"constant":[12,24,36],"raking":15,"defensive":true,"modes":[["Raking","Piercing"],["Raking","Piercing"],["Piercing"]]}};
export const isSlicer=w=>Object.hasOwn(profiles,typeof w==='string'?w:w?.id);

export function slicerProfile(w,turns){
 const p=profiles[typeof w==='string'?w:w?.id];if(!p||!Number.isSafeInteger(turns)||turns<1||turns>3)throw new RangeError('Unknown slicer or charge');
 return {dice:p.dice[turns-1],constant:p.constant[turns-1],modes:p.modes[turns-1],raking:p.raking,defensive:p.defensive,piercingStandard:(typeof w==='string'?w:w?.id)==='heavy-molecular-slicer-beam'&&turns===3};
}

export function slicerDefensiveRating(dice,constant=0){
 if(!Number.isSafeInteger(dice)||dice<0||!Number.isSafeInteger(constant)||constant<0||constant%6||dice+constant/6<1)throw new RangeError('Defensive slicer allocation requires dice and/or complete six-point constant groups');
 return -2*(dice+constant/6);
}

export function allocateSlicerPool({weapon,charge,segments}){
 const p=slicerProfile(weapon,charge);
 if(!Array.isArray(segments)||!segments.length||segments.length>p.dice+Math.floor(p.constant/6))throw new RangeError('Invalid beam allocation');
 let dice=0,constant=0,defensiveCount=0;const orders=new Set();
 const sorted=[...segments].sort((a,b)=>Number(b.role==='defensive')-Number(a.role==='defensive')||a.order-b.order);
 return sorted.map((s,i)=>{
  if(!['offensive','defensive'].includes(s.role)||!Number.isSafeInteger(s.order)||s.order<1||orders.has(s.order)||!Number.isSafeInteger(s.dice)||s.dice<0||!Number.isSafeInteger(s.constant)||s.constant<0)throw new RangeError('Invalid or duplicate segment');
  orders.add(s.order);dice+=s.dice;constant+=s.constant;
  if(dice>p.dice||constant>p.constant)throw new RangeError('Slicer charge pool exceeded');
  if(s.role==='defensive'){
   if(!p.defensive)throw new RangeError('Light slicer cannot fire defensively');
   defensiveCount++;return {...s,segment:i+1,intercept:slicerDefensiveRating(s.dice,s.constant)};
  }
  if(!s.dice||!p.modes.includes(s.mode))throw new RangeError('Invalid offensive charge or mode');
  return {...s,segment:i+1,hitModifier: -i,formula:{count:s.dice,sides:10,bonus:s.constant,perHex:0},raking:s.mode==='Raking'?p.raking:null,piercingStandard:s.mode==='Piercing'&&p.piercingStandard};
 });
}

export function vortexAttack({base,range,roll,transits=[],escapeRolls={}}){
 if(![20,24].includes(base)||!Number.isSafeInteger(range)||range<0||!Number.isSafeInteger(roll)||roll<1||roll>20||!Array.isArray(transits))throw new RangeError('Verified vortex profile, distance and d20 required');
 const targetNumber=base-range,hit=roll<=targetNumber,margin=hit?targetNumber-roll:0,seen=new Set();
 if(!hit)return {hit:false,targetNumber,margin,collapsed:false,transits:[]};
 const outcomes=transits.map(t=>{
  if(!t||typeof t.id!=='string'||!t.id||seen.has(t.id)||!Number.isSafeInteger(t.distanceMoved)||t.distanceMoved<0)throw new RangeError('Invalid transit record');
  seen.add(t.id);
  if(t.vorlonEscape!==true)return {id:t.id,destroyed:true,escaped:false};
  const escapeRoll=escapeRolls[t.id],required=margin+t.distanceMoved;
  if(!Number.isSafeInteger(escapeRoll)||escapeRoll<1||escapeRoll>20)throw new RangeError('Vorlon escape roll required');
  return {id:t.id,destroyed:escapeRoll<required,escaped:escapeRoll>=required,escapeRoll,required};
 });
 return {hit,targetNumber,margin,collapsed:true,transits:outcomes};
}

export const isFullSlicer=w=>isSlicer(w)&&(typeof w==='string'?w:w?.id)!=='light-molecular-slicer-beam';
export const isHeavyStandardPiercing=(w,mode,charge)=>((typeof w==='string'?w:w?.id)==='heavy-molecular-slicer-beam'&&mode==='Piercing'&&charge===3);
export function fullSlicerDamageFormula(w,charge,dice,constant){
 const p=slicerProfile(w,charge);
 if(!Number.isSafeInteger(dice)||dice<1||dice>p.dice||!Number.isSafeInteger(constant)||constant<0||constant>p.constant)throw new RangeError('Invalid slicer damage allocation');
 return {count:dice,sides:10,bonus:constant,perHex:0};
}
export function slicerSweepModifier(shot,defences){
 if(!Number.isSafeInteger(shot.slicerOffensiveIndex)||shot.slicerOffensiveIndex<1)throw new RangeError('Missing validated slicer sequence');
 const used=new Set(defences.flatMap(d=>[...(d.defence?.assignments??[]),...(d.ballistic?.assignments??[])])
 .filter(a=>a.shipId===shot.shipId&&a.mountId===shot.mountId&&Number.isSafeInteger(a.slicerSegment)).map(a=>a.slicerSegment));
 return -(shot.slicerOffensiveIndex-1+used.size);
}
