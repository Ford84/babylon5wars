import {weaponDamageRangeModifier} from './weapon-damage-range.mjs';
// Present saved server results without recalculating hit or damage outcomes.
const signed=n=>n<0?'−'+Math.abs(n):'+'+n;
const term=n=>(n<0?'− ':'+ ')+Math.abs(n);
export function attackCalculation(attack){
 const b=attack.breakdown;if(!b||!Number.isFinite(b.baseDefence))return [];
 let total=b.baseDefence;
 const steps=[`Defence (${total})`];
 const add=(label,value)=>{total+=value;steps.push(`${label} (${total})`);};
 const rangeLabel=b.antimatterRangeExtra?'Antimatter Range + '+b.antimatterRangeExtra+' (Critical) · '+signed(b.rangePenalty):b.rangeStepHexes>1?`${signed(b.rangeStepPenalty)} Per ${b.rangeStepHexes} Hexes × ${Math.ceil(b.distance/b.rangeStepHexes)}${b.lockedOn===false?' · No Lock-On':''}`:Number.isFinite(b.rangePerHex)?`${signed(b.rangePerHex)} Per Hex × ${b.distance}${b.lockedOn===false?' · No Lock-On':''}`:`Range ${signed(b.rangePenalty)}`;
 add(rangeLabel+(b.jammer&&b.jammer!=='none'?' · Jammer '+b.jammer:''),b.rangePenalty);
 add(`OEW ${signed(b.offensiveEW)}${b.disruptedEW?` · ${b.disruptedEW} Disrupted`:``}`,b.offensiveEW);
 if(b.elintOffensive)add(`ELINT OEW ${signed(b.elintOffensive)}`,b.elintOffensive);
 add(`DEW ${signed(b.defensiveEW)}`,b.defensiveEW);
 if(b.elintDefensive)add(`ELINT DEW ${signed(-b.elintDefensive)}`,-b.elintDefensive);
 add(`Fire Control ${signed(b.fireControl)}`,b.fireControl);
 if(b.fighterJinking)add('Target Jinking '+signed(b.fighterJinking),b.fighterJinking);
 if(b.stealthModifier)add('Stealth '+signed(b.stealthModifier),b.stealthModifier);
 if(b.havocBonus)add('Boarding Lock-On '+signed(b.havocBonus),b.havocBonus);
 if(b.interceptorWeb)add('Interceptor Energy Web '+signed(b.interceptorWeb),b.interceptorWeb);
 if(b.shieldModifier)add('Shield '+signed(b.shieldModifier),b.shieldModifier);
 if(b.modeModifier)add(`${attack.mode||'Piercing'} ${signed(b.modeModifier)}`,b.modeModifier);
 if(b.extra)add(`Condition / Other ${signed(b.extra)}`,b.extra);
 if(attack.intercept?.total)add(`Interception ${signed(attack.intercept.total)}`,attack.intercept.total);
 return steps;
}
export function damageCalculation(result){
 if(!result)return null;
 const {dice,formula:f,range,damage}=result;
 if(result.flash)return {formula:'('+result.multiplier+' × X) + '+result.bonus,arithmetic:'X = '+result.x+' · '+result.raw+' Damage · '+result.collateral+' Collateral Per Other Unit'};
 if(result.pulse)return {formula:'1d'+result.dieSides+' Pulses',arithmetic:`Roll ${result.volleyRoll} + ${result.bonus} Accuracy Bonus · ${result.pulseCount} Pulses · ${result.raw} Raw − ${result.shieldAbsorbed} Shield = ${damage}`};
 if(!f)return {formula:'Damage Dice',arithmetic:`${(dice??[]).join(' + ')} · Total ${damage}`};
 if(f.fixedDamage!==undefined){const reduced=Math.max(1,f.fixedDamage-(f.damageLoss??0));return {formula:String(f.fixedDamage)+' Fixed Damage',arithmetic:String(f.fixedDamage)+(f.damageLoss?' − '+f.damageLoss+' Critical Damage (Minimum 1) = '+reduced:'')+(result.shieldAbsorbed?' − '+result.shieldAbsorbed+' Shield':'')+' = '+damage,penalty:f.damageLoss?'Critical Damage Applies Once Per Shot':null};}
 const rangeLoss=weaponDamageRangeModifier(range,f);
 const formula=`${f.count}d${f.sides}${f.bonus?' '+term(f.bonus):''}${f.perHex?' '+term(rangeLoss)+' Range':''}`;
 const adjusted=result.effectiveDice??(dice??[]).map(n=>Math.max(1,n-(f.damageLoss??0)));
 const arithmetic=`${adjusted.join(' + ')}${f.bonus?' '+term(f.bonus):''}${rangeLoss?' '+term(rangeLoss):''} = ${damage+(result.shieldAbsorbed??0)}${result.shieldAbsorbed?' − '+result.shieldAbsorbed+' Shield = '+damage:''}${result.raw+rangeLoss<0?' (Minimum 0)':''}`;
 const penalties=[];
 if(f.damageLoss)penalties.push(`${f.piercingLoss?'Piercing / Critical Damage':'Critical Damage'}: −${f.damageLoss} Per Die, Minimum 1`);
 if(result.crewBonus)penalties.push(`Elite Crew: +${result.crewBonus} Per Die, Maximum ${f.sides}`);
 if(penalties.length)penalties.push('Rolled: '+(dice??[]).join(', ')+' · Adjusted Dice: '+adjusted.join(', '));
 return {formula,arithmetic,penalty:penalties.join(' · ')||null};
}

 // Explain the saved result; never infer a missing historical armour value.
 export function damageRuleNotes(result){
  if(!result)return [];
  const notes=[];
  if(result.plasma)notes.push('Plasma: Half Current Armour, Rounded Down');
  if(result.matter)notes.push('Matter: Ignores Armour; Excess Damage Discarded');
  if(result.shock)notes.push('Shock Cannon: Ignores Ordinary Armour; Structure And Overkill Drain 1 Power Per 4 Damage; Surviving Fighters Automatically Drop Out');
  if(result.plasmaStream)notes.push('Plasma Stream: Each Full 5-Point Volley Reduces Armour Permanently By 1');
  else if(result.raking)notes.push('Raking: '+result.raking+'-Point Volleys; Armour Paid Once Per System Per Shot');
  if(result.piercing)notes.push('Piercing: Damage Divided Between Applicable Sections; Excess Damage Discarded');
  if(result.pulse)notes.push('Pulse: Armour Applied Separately To Each Pulse');
  if(result.adaptiveArmour)notes.push('Adaptive Armour: '+result.adaptiveArmour+' Against This Weapon Category (Subject To Allocation)');
  return notes;
 }
 export function traceCalculation(t){
  if(t.discarded)return [];
  if(t.wasted)return ['No Damage Applied: Target Already Destroyed'];
  const steps=[],rating=t.effectiveArmour??t.armourApplied??t.armour;
  if(Number.isFinite(rating)){
   const base=Number.isFinite(t.currentArmour)&&t.currentArmour!==rating?' (Current '+t.currentArmour+' → '+rating+')':'';
   const why=t.armourMode==='half'?' · Plasma':t.armourMode==='ignore'?(t.shock?' · Shock Cannon':' · Matter'):t.armourMode==='already-paid'?' · Already Paid':'';
   steps.push('Armour '+rating+base+why);
  }
  if(t.adaptiveArmour)steps.push('Adaptive Armour '+t.adaptiveArmour);
  const amount=t.damageIn??t.rawDamage,marked=t.structureDamage??t.marked;
  if(Number.isFinite(amount))steps.push(amount+' Damage In');
  if(Number.isFinite(marked))steps.push(marked+' Boxes Marked');
  if(t.damageOut>0)steps.push(t.damageOut+' Damage Passed On');
  if(t.convertedStructureDamage!==undefined)steps.push('Structure Damage Converted: '+t.convertedStructureDamage+' ÷ 4 (Round Down)','Permanent Power Loss: '+t.powerLost+' · Total Shock Loss: '+t.totalPowerLoss,...(t.reactorDrained?['Reactor Drained: Shutdown, Not Detonation']:[]));
  if(t.forcedDropout)steps.push('Surviving Fighter Automatically Drops Out');
  if(t.overkill>0)steps.push(t.overkill+' Excess Damage');
  if(t.armourLost)steps.push('Armour Permanently Reduced By '+t.armourLost+(Number.isFinite(t.remainingArmour)?'; Now '+t.remainingArmour:''));
  if(t.destroyed)steps.push('Destroyed');
  return steps;
 }

export function damagePreviewLines(profile){
 if(!profile)return [];
 if(profile.pulse)return ['Roll 1D'+profile.dieSides+' For Pulse Count',...(profile.damageLoss?['Critical Damage: −'+profile.damageLoss+' Per Pulse (Minimum 1)']:[]),...damageRuleNotes(profile)];
 const f=profile.formula;if(!f)return [];
 if(f.fixedDamage!==undefined)return [f.fixedDamage+' Fixed Damage (No Damage Dice)',...(f.damageLoss?['Critical Damage: −'+f.damageLoss+' Per Shot (Minimum 1)']:[]),...damageRuleNotes(profile)];
 const lines=[`Roll ${f.count}D${f.sides}${f.bonus?' '+term(f.bonus):''}${f.perHex?' '+term(weaponDamageRangeModifier(profile.range,f))+' Range ('+profile.range+' Hexes'+(f.rangeHexesPerStep>1?', '+Math.abs(f.perHex)+' Per '+f.rangeHexesPerStep+' Hexes':'')+')':''}`];
 if(f.piercingLoss)lines.push('Piercing Against Small Hull: −'+f.piercingLoss+' Per Die');
 if(f.damageLoss-f.piercingLoss>0)lines.push('Critical Damage: −'+(f.damageLoss-f.piercingLoss)+' Per Die');
 if(f.damageLoss)lines.push('Minimum 1 Per Die Before Crew Bonus');
 if(profile.crewBonus)lines.push('Crew Bonus: +'+profile.crewBonus+' Per Die (Maximum '+f.sides+')');
 return [...lines,...damageRuleNotes(profile)];
}

const fighterEWLabels={offensive:'Offensive Bonus',combatPivot:'Combat Pivot',ownJinking:'Own Jinking',targetJinking:'Target Jinking',defensive:'Defensive EW',elintOffensive:'ELINT Offensive EW',elintDefensive:'ELINT Defensive EW',closeCombat:'Close Combat EW'};
export function fighterAttackCalculation(p,intercept={total:0}){
 if(!p||!Number.isFinite(p.baseDefence))return [];
 let total=p.baseDefence;
 const steps=['Defence ('+total+')'];
 const add=(label,v)=>{if(!Number.isFinite(v))return;total+=v;steps.push(label+' '+signed(v)+' ('+total+')');};
 if(Number.isFinite(p.snapBonus)){add('Y-Missile Snap Fire',p.snapBonus);if(p.ew?.ownJinking)add('Own Jinking',p.ew.ownJinking);if(p.ew?.targetJinking)add('Target Jinking',p.ew.targetJinking);if(p.ew?.defensive)add('Defensive EW',p.ew.defensive);}
 else if(Number.isFinite(p.offensiveBonus)){
  add('Offensive Bonus',p.offensiveBonus);
  add('Range',p.rangePenalty);
  if(p.defensivePenalty)add('Jammer / Target Jinking (Worse Penalty)',p.defensivePenalty);
  if(p.pivotPenalty)add('Combat Pivot',p.pivotPenalty);
  if(p.otherModifier)add('Other / Boarding Lock-On',p.otherModifier);
  if(p.elintDefensive)add('ELINT Defensive EW',p.elintDefensive);
 }else{
  add('Range',p.baseRangePenalty??p.rangePenalty);
  if(Number.isFinite(p.baseRangePenalty)&&p.rangePenalty!==p.baseRangePenalty)add('Jammer',p.rangePenalty-p.baseRangePenalty);
  for(const [k,label] of Object.entries(fighterEWLabels))if(p.ew?.[k]||k==='offensive')add(label,p.ew?.[k]);
  add('Fire Control',p.fireControl);
  if(p.stealthModifier)add('Stealth',p.stealthModifier);
  if(p.havocBonus)add('Boarding Lock-On',p.havocBonus);
 }
 if(p.interceptorWeb)add('Interceptor Energy Web',p.interceptorWeb);
 if(p.shieldModifier)add('Shield',p.shieldModifier);
 if(intercept?.total)add('Interception',intercept.total);
 return steps;
}
export function interceptionDetails(intercept){
 return (intercept?.contributions??[]).map(c=>{
  const steps=[];
  if(Number.isFinite(c.printedBase))steps.push('Printed '+signed(c.printedBase));
  if(c.advancedTargeting)steps.push('ADT −1');
  if(c.firstOneMultiplier>1)steps.push('Advanced Defensive Fire ×'+c.firstOneMultiplier);
  if(Number.isFinite(c.base))steps.push('Effective Rating '+signed(c.base));
  if(c.flightReduction)steps.push('Flight Penalty +'+c.flightReduction);
  if(c.suppressedByNonStacking)steps.push('No Additional Sentinel Effect');
  if(c.stackingPenalty)steps.push('Stacking +'+c.stackingPenalty);
  if(Number.isFinite(c.modifier))steps.push('Applied '+signed(c.modifier));
  return {id:c.gunId??c.groupId??'Defensive Fire',description:steps.join(' · ')};
 });
}
export function initiativeCalculation(result){
 if(!result)return [];
 const steps=[];
 if(result.bonusBreakdown){
  const b=result.bonusBreakdown;
  steps.push('Base Initiative '+signed(b.base));
  if(b.crew)steps.push('Crew '+signed(b.crew));
  if(b.officers)steps.push('Officers '+signed(b.officers));
 }else if(Number.isFinite(result.printedBonus))steps.push('Ship / Craft Bonus '+signed(result.printedBonus));else if(Number.isFinite(result.total)&&Number.isFinite(result.roll))return ['Total Recorded Modifier '+signed(result.total-result.roll)];
 const labels={slowness:'Low Speed',hangar:'Hangar Operations',launch:'Recently Launched',voluntary:'Voluntary Penalty',other:'Condition / Other',sluggish:'Sluggish',fleetCommand:'Fleet Command'};
 for(const [k,v] of Object.entries(result.modifiers??{}))if(v)steps.push((labels[k]??k)+' '+signed(v)+(k==='sluggish'&&result.sluggishDice?' ('+result.sluggishDice.join(' + ')+')':''));
 return steps;
}
export function criticalCalculation(parts){
 if(!parts)return [];
 return [['Damage',parts.marked],['Overthrust',parts.excess],['Crew',parts.crew],['Officer',parts.officer],['Vulnerable To Criticals',parts.vulnerability],['Burst Beam',parts.burst]].filter(([k,v])=>Number.isFinite(v)&&(v!==0||k==='Damage')).map(([k,v])=>k+' '+signed(v));
}
export function dropoutExplanation(remaining,repairPenalty=0,intrinsicModifier=0){
 const penalty=repairPenalty+intrinsicModifier;
 return {kind:'dropout',remaining,penalty,lines:['Remaining Structure: '+remaining,...(repairPenalty?['Repair Penalty: '+signed(repairPenalty)]:[]),...(intrinsicModifier?['Drop-Out Modifier: '+signed(intrinsicModifier)]:[]),'Remain In Combat On Modified D10 ≤ '+remaining]};
}

export function fighterDamageArithmetic(request){
 const match=/^(\d+)d(\d+)([+-]\d+)?$/i.exec(request?.formula??'');
 if(!match||!Array.isArray(request.values)||!Number.isFinite(request.count)||Number(match[1])!==request.values.length||Number(match[2])!==request.sides)return null;
 const bonus=Number(match[3]||0),sum=request.values.reduce((a,b)=>a+b,0);
 return request.values.join(' + ')+(bonus?' '+term(bonus):'')+' = '+Math.max(0,sum+bonus)+(sum+bonus<0?' (Minimum 0)':'')+' Before Armour';
}

 // Operational dice display is derived from the existing resolver inputs.
 // Table bounds use null for an open end, including negative modified totals.
 export const MARINE_TABLES=Object.freeze({
  delivery:[[null,5,'Marines enter'],[6,8,'Repelled'],[9,null,'Marines killed']],
  sabotage:[[null,1,'Success: 3D6+2 damage'],[2,3,'Success: 1D6+2 damage'],[4,5,'1D6+2 damage; Marines killed'],[6,8,'Retry; casualty penalty +1'],[9,null,'Marines killed; captured instead on natural 10']],
  havoc:[[null,1,'D6 damage to a primary system'],[2,2,'Initiative disruption'],[3,3,'Sensor disruption'],[4,4,'Thrust disruption'],[5,5,'Lock-on disruption'],[6,8,'Retry; casualty penalty +1'],[9,null,'Marines killed']],
  rescue:[[null,2,'Success'],[3,4,'Success; Marines killed'],[5,6,'Retry; casualty penalty +1'],[7,null,'Marines killed']],
  satellite:[[null,2,'Deactivated'],[3,4,'Temporary deactivation; Marines killed'],[5,6,'Retry; casualty penalty +1'],[7,null,'Marines killed']],
  capture:[[null,5,'Hit'],[6,null,'Miss']]
 });
 export const CARRIER_ESCAPE_TABLE=Object.freeze([[1,5,'None'],[6,10,'One quarter (round down)'],[11,18,'One half (round down)'],[19,20,'All']]);
 export const CRASH_DAMAGE_TABLE=Object.freeze([[null,6,'25%'],[7,12,'50%'],[13,16,'75%'],[17,null,'100%']]);
 export function thresholdExplanation({title,threshold,comparison='atMost',modifier=0,lines=[],success='Success',failure='Failure',securityShift=0}){
  return {kind:'operational',title,threshold,comparison,modifier,lines,success,failure,securityShift,rows:comparison==='atMost'?[[null,threshold,success],[threshold+1,null,failure]]:[[null,threshold-1,failure],[threshold,null,success]]};
 }
 export function boardingExplanation(mission,modifier,securityShift=0,lines=[]){
  return {kind:'operational',mission,title:mission==='delivery'?'Marine Entry Results':'Marine '+mission[0].toUpperCase()+mission.slice(1)+' Results',modifier,securityShift,lines:[...lines,'Combined Modifier '+signed(modifier),...(securityShift?['Defender May Adjust By Up To ±'+securityShift+' After Rolling']:[])],rows:MARINE_TABLES[mission],...(mission==='capture'?{threshold:5,comparison:'atMost',success:'Hit',failure:'Miss'}:{})};
 }
 export function boardingModifierParts(o={}){
  return [['Defender Ramming',Number(!!o.defenderCanRam)],['Attacker Ramming',-Number(!!o.attackerCanRam)],['Defender Soldiers',o.delivery?(o.defenderSoldiers??0):Number((o.defenderSoldiers??0)>0)],['Attacker Soldiers',o.delivery?-(o.attackerSoldiers??0):-Number((o.attackerSoldiers??0)>0)],['Destroyed Section',o.delivery&&o.destroyedSection?-2:0],['Casualties',o.casualties??0]].filter(([,v])=>v).map(([k,v])=>k+' '+signed(v));
 }
 export function operationalResult(p,roll){
  if(!p||!Number.isFinite(roll))return null;
  const total=roll+(p.modifier??0);
  if(p.securityShift)return 'Modified Total Before Security Officer Adjustment: '+total;
  if(p.kind==='carrier-escape')return p.counts?.find(([lo,hi])=>roll>=lo&&roll<=hi)?.[2]+' Of '+p.craftCount+' Craft May Escape';
  const row=p.rows?.find(([lo,hi])=>(lo===null||total>=lo)&&(hi===null||total<=hi));
  const outcome=p.mission==='sabotage'&&total>=9?(roll===10?'Marines Captured':'Marines Killed'):row?.[2];
  return 'Modified Total: '+total+(outcome?' · '+outcome:'');
 }

export function elintExplanation(e,label=id=>id){
 if(!e)return [];
 const lines=[];
 if(Number.isFinite(e.ownOffensive))lines.push('Effective Own OEW: '+e.ownOffensive+(e.closeCombat?' (Includes '+e.closeCombat+' Close Combat EW)':''));
 if(e.disrupted)lines.push('OEW Disrupted: −'+e.disrupted+(e.disruptorIds?.length?' · '+e.disruptorIds.map(label).join(', '):''));
 if(e.offensive)lines.push('Best Offensive Scout: '+label(e.offensiveScoutId)+' · +'+e.offensive+' OEW');
 for(const x of e.defensiveSources??[])lines.push('Defensive Loan: '+label(x.scoutId)+' · +'+x.bonus+' DEW');
 if(e.blanket)lines.push('Blanket Protection: +'+e.blanket+' DEW');
 if(e.defensive)lines.push('Effective ELINT DEW: '+e.defensive+(e.loanedDefence+e.blanket>e.defensive?' (Capped By Target Defence)':''));
 else if(e.loanedDefence+e.blanket>0)lines.push('Effective ELINT DEW: 0 (Capped By Target Defence)');
 return lines;
}


// Format the authoritative ballistic preview without recalculating its result.
export function ballisticAttackCalculation(breakdown){
 if(!breakdown)return [];
 return Object.entries(breakdown).filter(([,n])=>Number.isFinite(n)).map(([key,n])=>{
  const label=key.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,c=>c.toUpperCase());
  return label+' '+(n<0?'−'+Math.abs(n):'+'+n);
 });
}
