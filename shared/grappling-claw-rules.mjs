// Second Edition Rules Compendium pp.124–125; Kitchen Sink 9.7.6.
const check=(ok,msg)=>{if(!ok)throw new RangeError(msg);};
const opposite={forward:'aft',aft:'forward',port:'starboard',starboard:'port'};
export const grappleClassRank=c=>({light_combat:0,lcv:0,medium:1,heavy_combat:2,hcv:2,capital:3,enormous:4,base:4}[c]??-1);
export function grappleRoll({sourceSpeed,targetSpeed,roll,expertHelmsman=false,targetClass}){
 check(Number.isInteger(sourceSpeed)&&Number.isInteger(targetSpeed)&&Number.isInteger(roll)&&roll>=1&&roll<=20,'Invalid grapple roll');
 const difference=Math.abs(Math.abs(sourceSpeed)-Math.abs(targetSpeed)),modifier=Number(expertHelmsman)+2*Number(targetClass==='enormous'||targetClass==='base');
 return {roll,difference,modifier,total:roll+modifier,success:roll+modifier>difference};
}
export function grappleCapacity({targetClass,section,existing=[],sourceId,podSections=[]}){
 if(podSections.includes(section)||grappleClassRank(targetClass)<1)return false;
 const own=existing.find(x=>x.sourceId===sourceId);
 if(own)return own.section===section;
 if(['medium','heavy_combat','hcv'].includes(targetClass))return existing.length===0;
 if(targetClass==='capital')return existing.length===0||existing.length===1&&opposite[existing[0].section]===section;
 return !existing.some(x=>x.section===section);
}
export const verifiedClaw=s=>s?.kind==='grappling-claw'&&s.verified===true&&s.arc?.verified===true&&[s.arc.start,s.arc.end,s.arc.coverageDegrees].every(Number.isFinite)&&s.arc.coverageDegrees>0&&s.arc.coverageDegrees<=360&&s.powerRequired===0;
export function grappleMovementProfile(hull,attachment){
 if(!attachment)return hull;
 const {costFraction,delayFraction,canManoeuvre}=attachment;
 check(Number.isFinite(costFraction)&&costFraction>0&&Number.isFinite(delayFraction)&&delayFraction>=0,'Invalid grapple turn fractions');
 return {...hull,turnCostRatio:undefined,turnDelayRatio:undefined,turnCostDivisor:1/costFraction,turnDelayDivisor:1/delayFraction,turnCost:Array.from({length:12},(_,i)=>Math.ceil((i+1)*costFraction-1e-10)),turnDelay:Array.from({length:12},(_,i)=>Math.ceil((i+1)*delayFraction-1e-10)),grappleCanManoeuvre:canManoeuvre};
}
export function grappleFireRestriction(shooter,target,angle,arcs=[]){
 const state=shooter?.public_state?.grappling??shooter?.grappling;
 if(state?.partnerIds?.includes(target?.id))return 'Grappled ships cannot fire at one another';
 if(!state?.blockedArcs?.length)return null;
 // If the approach to another same-hex unit is unknown, fail closed rather than fire through hull.
 if(!Number.isFinite(angle))return 'Grappling claw arc requires a verified target bearing';
 const norm=n=>((n%360)+360)%360,a=norm(angle);
 for(const arc of state.blockedArcs){
  if(arc.coverageDegrees===360)return 'Target hull blocks grappling claw arc';
  const start=norm(arc.start),end=norm(arc.end);
  if(start<=end?a>=start-1e-8&&a<=end+1e-8:a>=start-1e-8||a<=end+1e-8)return 'Target hull blocks grappling claw arc';
 }
 return null;
}
export function grappleFollowerPose(before,after,follower){
 const delta=(after.facing-before.facing+6)%6;
 return {q:after.q,r:after.r,speed:after.speed,facing:(follower.facing+delta)%6,motionFacing:after.motionFacing??after.facing,rolled:!!follower.rolled!== (!!before.rolled!==!!after.rolled)};
}
