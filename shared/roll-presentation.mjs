// Present saved server results without recalculating hit or damage outcomes.
const signed=n=>n<0?'−'+Math.abs(n):'+'+n;
const term=n=>(n<0?'− ':'+ ')+Math.abs(n);
export function attackCalculation(attack){
 const b=attack.breakdown;if(!b||!Number.isFinite(b.baseDefence))return [];
 let total=b.baseDefence;
 const steps=[`Defence (${total})`];
 const add=(label,value)=>{total+=value;steps.push(`${label} (${total})`);};
 const rangeLabel=b.rangeStepHexes>1?`${signed(b.rangeStepPenalty)} Per ${b.rangeStepHexes} Hexes × ${Math.ceil(b.distance/b.rangeStepHexes)}${b.lockedOn===false?' · No Lock-On':''}`:Number.isFinite(b.rangePerHex)?`${signed(b.rangePerHex)} Per Hex × ${b.distance}${b.lockedOn===false?' · No Lock-On':''}`:`Range ${signed(b.rangePenalty)}`;
 add(rangeLabel+(b.jammer&&b.jammer!=='none'?' · Jammer '+b.jammer:''),b.rangePenalty);
 add(`OEW ${signed(b.offensiveEW)}${b.disruptedEW?` · ${b.disruptedEW} Disrupted`:``}`,b.offensiveEW);
 if(b.elintOffensive)add(`ELINT OEW ${signed(b.elintOffensive)}`,b.elintOffensive);
 add(`DEW ${signed(b.defensiveEW)}`,b.defensiveEW);
 if(b.elintDefensive)add(`ELINT DEW ${signed(-b.elintDefensive)}`,-b.elintDefensive);
 add(`Fire Control ${signed(b.fireControl)}`,b.fireControl);
 if(b.fighterJinking)add('Target Jinking '+signed(b.fighterJinking),b.fighterJinking);
 if(b.stealthModifier)add('Stealth '+signed(b.stealthModifier),b.stealthModifier);
 if(b.havocBonus)add('Boarding Lock-On '+signed(b.havocBonus),b.havocBonus);
 if(b.shieldModifier)add('Shield '+signed(b.shieldModifier),b.shieldModifier);
 if(b.modeModifier)add(`${attack.mode||'Firing Mode'} ${signed(b.modeModifier)}`,b.modeModifier);
 if(b.extra)add(`Condition / Other ${signed(b.extra)}`,b.extra);
 if(attack.intercept?.total)add(`Interception ${signed(attack.intercept.total)}`,attack.intercept.total);
 return steps;
}
export function damageCalculation(result){
 if(!result)return null;
 const {dice,formula:f,range,damage}=result;
 if(result.pulse)return {formula:'1d'+result.dieSides+' Pulses',arithmetic:`Roll ${result.volleyRoll} + ${result.bonus} Accuracy Bonus · ${result.pulseCount} Pulses · ${result.raw} Raw − ${result.shieldAbsorbed} Shield = ${damage}`};
 if(!f)return {formula:'Damage Dice',arithmetic:`${(dice??[]).join(' + ')} · Total ${damage}`};
 const rangeLoss=range*f.perHex;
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
   const why=t.armourMode==='half'?' · Plasma':t.armourMode==='ignore'?' · Matter':t.armourMode==='already-paid'?' · Already Paid':'';
   steps.push('Armour '+rating+base+why);
  }
  if(t.adaptiveArmour)steps.push('Adaptive Armour '+t.adaptiveArmour);
  const amount=t.damageIn??t.rawDamage,marked=t.structureDamage??t.marked;
  if(Number.isFinite(amount))steps.push(amount+' Damage In');
  if(Number.isFinite(marked))steps.push(marked+' Boxes Marked');
  if(t.damageOut>0)steps.push(t.damageOut+' Damage Passed On');
  if(t.overkill>0)steps.push(t.overkill+' Excess Damage');
  if(t.armourLost)steps.push('Armour Permanently Reduced By '+t.armourLost+(Number.isFinite(t.remainingArmour)?'; Now '+t.remainingArmour:''));
  if(t.destroyed)steps.push('Destroyed');
  return steps;
 }

export function damagePreviewLines(profile){
 if(!profile)return [];
 if(profile.pulse)return ['Roll 1D'+profile.dieSides+' For Pulse Count',...(profile.damageLoss?['Critical Damage: −'+profile.damageLoss+' Per Pulse (Minimum 1)']:[]),...damageRuleNotes(profile)];
 const f=profile.formula;if(!f)return [];
 const lines=[`Roll ${f.count}D${f.sides}${f.bonus?' '+term(f.bonus):''}${f.perHex?' '+term(profile.range*f.perHex)+' Range ('+profile.range+' Hexes)':''}`];
 if(f.piercingLoss)lines.push('Piercing Against Small Hull: −'+f.piercingLoss+' Per Die');
 if(f.damageLoss-f.piercingLoss>0)lines.push('Critical Damage: −'+(f.damageLoss-f.piercingLoss)+' Per Die');
 if(f.damageLoss)lines.push('Minimum 1 Per Die Before Crew Bonus');
 if(profile.crewBonus)lines.push('Crew Bonus: +'+profile.crewBonus+' Per Die (Maximum '+f.sides+')');
 return [...lines,...damageRuleNotes(profile)];
}
