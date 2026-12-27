// B5W 2E Rules Compendium: Pulse Mode; Molecular Pulsar.
const integer=(n,min,label)=>{if(!Number.isSafeInteger(n)||n<min)throw new RangeError(label);return n;};
export function pulseProfile(p){
 for(const k of ['damage','dieSides','maximum','grouping','armingTurns'])integer(p[k],1,k);
 if(p.rapid){for(const k of ['dieSides','maximum','armingTurns'])integer(p.rapid[k],1,'rapid '+k);}
 return p;
}
export function pulseReadiness({profile,turn,lastFiredTurn=0,lastActivatedTurn=1,requested='normal'}){
 const p=pulseProfile(profile);integer(turn,1,'turn');integer(lastFiredTurn,0,'lastFiredTurn');integer(lastActivatedTurn,1,'lastActivatedTurn');
 if(!['normal','rapid'].includes(requested))throw new RangeError('pulse option');
 const consecutive=lastFiredTurn>0&&turn-lastFiredTurn===1;
 const option=requested==='rapid'||(consecutive&&p.rapid)?'rapid':'normal';
 const cfg=option==='rapid'?p.rapid:p;
 if(!cfg)return {ready:false,option,reason:'Rapid fire unavailable'};
 const ready=turn>=lastActivatedTurn&&turn>lastFiredTurn&&turn-lastActivatedTurn+1>=cfg.armingTurns&&(!lastFiredTurn||turn-lastFiredTurn>=cfg.armingTurns);
 return {ready,option,reason:ready?null:'Weapon rearming',dieSides:cfg.dieSides,maximum:cfg.maximum};
}
export function resolvePulse({profile,option='normal',targetNumber,attackRoll,volleyRoll,extraVolleyBonus=0}){
 const p=pulseProfile(profile);if(!Number.isSafeInteger(targetNumber))throw new RangeError('targetNumber');integer(attackRoll,1,'attackRoll');if(attackRoll>20)throw new RangeError('attackRoll');
 if(!['normal','rapid'].includes(option))throw new RangeError('pulse option');const cfg=option==='rapid'?p.rapid:p;if(!cfg)throw new RangeError('Rapid fire unavailable');
 const hit=attackRoll<=targetNumber;
 if(!hit)return {hit:false,count:0,bonus:0,volleys:[]};
 integer(volleyRoll,1,'volleyRoll');if(volleyRoll>cfg.dieSides)throw new RangeError('volleyRoll');
 const bonus=option==='rapid'?0:Math.floor((targetNumber-attackRoll)/p.grouping);
 integer(extraVolleyBonus,0,'extraVolleyBonus');
 const count=Math.min(cfg.maximum,volleyRoll+bonus+extraVolleyBonus);
 return {hit:true,count,bonus,volleys:Array.from({length:count},(_,i)=>({index:i+1,damage:p.damage,mode:'Standard',independentLocation:true,independentArmour:true}))};
}
// Caller computes each candidate's complete target number; lowest is best defended.
export function pulseStackTarget(candidates){
 if(!Array.isArray(candidates)||!candidates.length)throw new RangeError('Empty target stack');
 const {hexKey}=candidates[0];if(typeof hexKey!=='string'||!hexKey)throw new RangeError('hexKey');
 const ids=new Set();for(const c of candidates){if(!['fighter-flight','shuttle','combat-flyer'].includes(c.kind)||c.hexKey!==hexKey||!Number.isSafeInteger(c.targetNumber)||!c.id||ids.has(c.id))throw new RangeError('Invalid pulse stack');ids.add(c.id);}
 return {targetNumber:Math.min(...candidates.map(c=>c.targetNumber)),eligibleIds:[...ids]};
}
export function validatePulseAssignments({count,eligibleIds,assignments}){
 integer(count,0,'count');if(!Array.isArray(assignments)||assignments.length!==count||assignments.some(id=>!eligibleIds.includes(id)))throw new RangeError('Invalid defender pulse allocation');return assignments.map((targetId,i)=>({index:i+1,targetId}));
}
