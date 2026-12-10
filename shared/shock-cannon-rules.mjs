// Shock Cannon, 2E Rules Compendium p.88 PDF and Kitchen Sink §8.6.3.
// Pure rules shared by preview and authoritative simultaneous damage replay.
export function shockReactorCapacity({systemsPower,extraPower}){
 if(!systemsPower||!Number.isSafeInteger(extraPower)||Object.values(systemsPower).some(n=>!Number.isSafeInteger(n)||n<0))throw new RangeError('Unverified reactor capacity');
 return Math.max(0,extraPower+Object.values(systemsPower).reduce((a,b)=>a+b,0));
}

export function shockImpact({damage,remaining=0,structure=false,adaptiveArmour=0,reactorCapacity,previousLoss=0,systemArmour=0,structureArmour=0}){
 if([damage,remaining,adaptiveArmour,reactorCapacity,previousLoss,systemArmour,structureArmour].some(n=>!Number.isSafeInteger(n)||n<0)||previousLoss>reactorCapacity)throw new RangeError('Invalid Shock Cannon impact');
 const penetration=Math.max(0,damage-adaptiveArmour-systemArmour);
 const marked=structure?0:Math.min(remaining,penetration);
 // Adaptive armour, unlike ordinary armour, is not ignored (§5.10).
 const structureDamage=structure?penetration:Math.max(0,penetration-marked-adaptiveArmour-structureArmour);
 const powerLost=Math.min(reactorCapacity-previousLoss,Math.floor(structureDamage/4));
 return {marked,structureDamage,powerLost,totalPowerLoss:previousLoss+powerLost,reactorDrained:previousLoss+powerLost===reactorCapacity};
}

export function applyShockCannonHit({state,systems,selected,structure,damage,adaptiveArmour=0,reactorCapacity,hardened=false}){
 if(!state?.tracks||!Array.isArray(state.criticalCandidates)||!Array.isArray(systems)||state.shipDestroyed)throw new RangeError('Invalid Shock Cannon target state');
 const next=structuredClone(state),byId=new Map(systems.map(s=>[s.id,s]));
 const id=selected??structure,sys=byId.get(id),track=next.tracks[id];
 if(!sys?.verified||!track||!Number.isSafeInteger(sys.boxes)||!Number.isSafeInteger(track.marked)||track.marked<0||track.marked>sys.boxes)throw new RangeError('Unverified Shock Cannon hit track');
 const structural=sys.kind==='structure';
 // Kitchen Sink 10.18.1.1: otherwise ignored permanent armour still
 // protects at half value (rounded down). Apply separately to the actual
 // hit track and any overkill entering structure, before conversion to power loss.
 const hardenedValue=s=>hardened&&s?Math.floor(Math.max(0,s.armour-(next.armourLoss?.[s.id]??0))/2):0;
 const systemArmour=hardenedValue(sys),structureArmour=structural?0:hardenedValue(byId.get(structure));
 const impact=shockImpact({damage,remaining:sys.boxes-track.marked,structure:structural,adaptiveArmour,reactorCapacity,previousLoss:next.shockPowerLoss??0,systemArmour,structureArmour});
 const trace=[];
 if(!structural){
  track.marked+=impact.marked;
  if(impact.marked&&sys.kind!=='passengers'&&sys.kind!=='cargo'&&!next.criticalCandidates.includes(id))next.criticalCandidates.push(id);
  trace.push({systemId:id,armour:systemArmour,currentArmour:sys.armour,effectiveArmour:systemArmour,armourMode:hardened?'hardened-half':'ignore',shock:true,...(adaptiveArmour?{adaptiveArmour}:{}),damageIn:damage,marked:impact.marked,damageOut:Math.max(0,damage-adaptiveArmour-systemArmour-impact.marked),destroyed:track.marked===sys.boxes});
 }
 if(structural||impact.structureDamage>0||!trace.length){
  const structuralId=structural?id:structure,st=byId.get(structuralId);
  if(!st||st.kind!=='structure'||!next.tracks[structuralId])throw new RangeError('Unverified Shock Cannon structure');
  trace.push({systemId:structuralId,armour:structural?systemArmour:structureArmour,currentArmour:st.armour,effectiveArmour:structural?systemArmour:structureArmour,armourMode:hardened?'hardened-half':'ignore',shock:true,...(adaptiveArmour?{adaptiveArmour}:{}),damageIn:structural?damage:Math.max(0,damage-adaptiveArmour-systemArmour-impact.marked),marked:0,damageOut:0,convertedStructureDamage:impact.structureDamage,powerLost:impact.powerLost,totalPowerLoss:impact.totalPowerLoss,reactorDrained:impact.reactorDrained,destroyed:false});
 }
 if(impact.powerLost||next.shockPowerLoss!==undefined)next.shockPowerLoss=impact.totalPowerLoss;
 return {state:next,trace,...impact};
}

export function applyShockFighterDropout(fighter,turn){
 if(!Number.isSafeInteger(turn)||turn<1)throw new RangeError('Invalid Shock Cannon dropout turn');
 if(fighter.destroyed||fighter.droppedOut||fighter.shockDropoutTurn!==turn)return {fighter,forced:false};
 return {fighter:{...fighter,droppedOut:true,lastDropoutTurn:turn},forced:true};
}
