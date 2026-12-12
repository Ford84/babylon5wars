// B5W Rules Compendium, Tractor Beam; Kitchen Sink §8.8.1 and Appendix A.
// Pure rules helpers. All positions, consent, damage, thrust and power are server inputs.
const require=(ok,msg)=>{if(!ok)throw new RangeError(msg)};
const count=(n,msg)=>{require(Number.isSafeInteger(n)&&n>=0,msg);return n};
const positive=(n,msg)=>{require(Number.isSafeInteger(n)&&n>0,msg);return n};
const mod=n=>(n%6+6)%6;
const classes={'lcv':0,'light-combat-vessel':0,'medium':1,'hcv':2,'heavy-combat-vessel':2,'capital':3,'enormous':4};
const smallKinds=new Set(['fighter','shuttle']);
const validId=id=>typeof id==='string'&&id.length>0;
const sameHex=(a,b)=>Number.isInteger(a.q)&&Number.isInteger(a.r)&&a.q===b.q&&a.r===b.r;
function motion(u){require(Number.isSafeInteger(u.speed),'Invalid speed');const h=u.motionFacing??u.facing;require(Number.isInteger(h)&&h>=0&&h<6,'Invalid travel heading');return {speed:Math.abs(u.speed),heading:mod(h+(u.speed<0?3:0))};}
export function shipDisabled(u){return u.reactorDestroyed===true||u.commandDestroyed===true||u.engineDestroyed===true||u.allThrustersDestroyed===true;}
export function tractorPowerRequired({source,target,velocityDifference}){
 require(source&&target&&validId(source.id)&&validId(target.id)&&source.id!==target.id,'Invalid tractor participants');
 require(source.kind==='ship','Basic tractor source must be a ship');
 require(sameHex(source,target),'Tractor requires same hex');
 require(!source.destroyed&&!target.destroyed,'Destroyed unit');
 if(smallKinds.has(target.kind)){
  // The published rule does not give a non-parallel velocity formula. The movement
  // adjudicator supplies the verified difference; don't silently use scalar speed.
  const diff=count(velocityDifference,'Verified velocity difference required');
  require(diff<=3,'Velocity difference exceeds three');
  const thrust=count(target.currentThrust,'Verified small-craft thrust required');
  return {kind:'capture',requiredPower:Math.max(1,diff+thrust),velocityDifference:diff};
 }
 require(source.kind==='ship'&&target.kind==='ship','Unsupported tractor target; select an individual craft or ship');
 require(Object.hasOwn(classes,source.class)&&Object.hasOwn(classes,target.class),'Unknown ship class');
 require(classes[target.class]<=classes[source.class],'Target ship is larger than source');
 const a=motion(source),b=motion(target);
 require(a.speed===b.speed&&(!a.speed||a.heading===b.heading),'Ships must have identical speed and travel direction');
 require(shipDisabled(target)||target.willing===true,'Target ship must be disabled or willing');
 return {kind:'tow',requiredPower:Math.ceil(positive(target.rammingFactor,'Invalid ramming factor')/4)};
}
// A beam may hold one target. Multiple independent small-craft captures are
// allowed; chained/competing links and simultaneous ship tows remain unsupported.
export function tractorLinkAvailable(links,sourceId,targetId,beamId,kind){
 return !links.some(l=>l.targetId===sourceId||l.targetId===targetId||l.sourceId===targetId||l.sourceId===sourceId&&(l.beamId===beamId||l.kind!=='capture'||kind!=='capture'));
}
export function attachTractor({phase,turn,source,target,beam,allocatedPower,availablePower,velocityDifference,links=[]}){
 require(phase==='link-unlink','Tractors attach in the Link/Unlink Segment');positive(turn,'Invalid turn');
 require(beam&&validId(beam.id)&&beam.kind==='tractor'&&beam.operational===true,'Operational tractor beam required');
 require(!source.reactorDestroyed&&!source.reactorShutdown,'Tractor source has no power');
 require(Array.isArray(links),'Invalid tractor links');
 const p=tractorPowerRequired({source,target,velocityDifference});
 require(tractorLinkAvailable(links,source.id,target.id,beam.id,p.kind),'Unit or beam already linked by tractor');
 count(allocatedPower,'Invalid allocated power');count(availablePower,'Invalid available power');
 require(allocatedPower<=availablePower,'Insufficient reactor power');
 require(allocatedPower>=p.requiredPower,'Insufficient tractor power');
 return {sourceId:source.id,targetId:target.id,beamId:beam.id,kind:p.kind,attachedTurn:turn,requiredPower:p.requiredPower,allocatedPower,wastedPower:allocatedPower-p.requiredPower};
}
export function releaseTractor({phase,link,reason='voluntary'}){
 require(link&&validId(link.sourceId)&&validId(link.targetId),'Invalid tractor link');
 require(reason==='voluntary'||['target-thrust','beam-destroyed','source-destroyed','target-destroyed','power-lost'].includes(reason),'Unknown release reason');
 require(reason!=='voluntary'||phase==='link-unlink','Voluntary release only during Link/Unlink');
 return {released:true,sourceId:link.sourceId,targetId:link.targetId,reason,refundPower:0};
}
export function tractorDisruption({link,beamOperational,sourceDestroyed=false,targetDestroyed=false,powerLost=false,targetThrust=0}){
 count(targetThrust,'Invalid target thrust');require(typeof beamOperational==='boolean','Verified beam condition required');
 const reason=sourceDestroyed?'source-destroyed':targetDestroyed?'target-destroyed':!beamOperational?'beam-destroyed':powerLost?'power-lost':link.kind==='tow'&&targetThrust>0?'target-thrust':null;
 return reason?releaseTractor({link,reason}):null;
}
const gcd=(a,b)=>b?gcd(b,a%b):a;
function addRatios(a,b){for(const x of [a,b]){count(x?.numerator,'Invalid movement ratio');positive(x?.denominator,'Invalid movement divisor');}const n=a.numerator*b.denominator+b.numerator*a.denominator,d=a.denominator*b.denominator,g=gcd(n,d);return {numerator:n/g,denominator:d/g};}
function pair(a,b){require(Array.isArray(a)&&a.length===2&&Array.isArray(b)&&b.length===2,'Invalid orientation cost');return a.map((n,i)=>count(n,'Invalid orientation cost')+count(b[i],'Invalid orientation cost'));}
export function towingProfile({source,target,link}){
 require(link?.kind==='tow'&&link.sourceId===source.id&&link.targetId===target.id,'Invalid towing pair');
 return {agile:source.agile===true&&target.agile===true,graviticDrive:source.graviticDrive===true&&target.graviticDrive===true,
 turnCostRatio:addRatios(source.turnCostRatio,target.turnCostRatio),turnDelayRatio:addRatios(source.turnDelayRatio,target.turnDelayRatio),
 accelerationCost:count(source.accelerationCost,'Invalid acceleration')+count(target.accelerationCost,'Invalid acceleration'),
 ...(source.decelerationCost!==undefined||target.decelerationCost!==undefined?{decelerationCost:count(source.decelerationCost??source.accelerationCost,'Invalid deceleration')+count(target.decelerationCost??target.accelerationCost,'Invalid deceleration')}:{}),
 pivotCost:pair(source.pivotCost,target.pivotCost),rollCost:pair(source.rollCost,target.rollCost)};
}
export function towingTurnCosts(profile,speed){count(speed,'Invalid speed');return {cost:Math.max(1,Math.ceil(speed*profile.turnCostRatio.numerator/profile.turnCostRatio.denominator)),delay:Math.ceil(speed*profile.turnDelayRatio.numerator/profile.turnDelayRatio.denominator)};}
export function followTractorMovement({link,sourceBefore,sourceAfter,target}){
 require(link?.sourceId===sourceAfter.id&&link.targetId===target.id&&sourceBefore.id===sourceAfter.id,'Invalid tractor movement');
 require(sameHex(sourceBefore,target),'Linked units out of sync');
 motion(sourceAfter);require(Number.isInteger(sourceAfter.q)&&Number.isInteger(sourceAfter.r),'Invalid destination');
 // Keep target hull facing relative to source hull when towing; a small craft
 // is only required to follow speed/direction, not adopt hull facing.
 require([sourceBefore.facing,sourceAfter.facing].every(h=>Number.isInteger(h)&&h>=0&&h<6),'Invalid source facing');
 const delta=mod(sourceAfter.facing-sourceBefore.facing);
 require(Number.isInteger(target.facing)&&target.facing>=0&&target.facing<6,'Invalid target facing');
 return {...target,q:sourceAfter.q,r:sourceAfter.r,speed:sourceAfter.speed,motionFacing:sourceAfter.motionFacing??sourceAfter.facing,facing:link.kind==='tow'?mod(target.facing+delta):target.facing,...(link.kind==='tow'&&typeof sourceBefore.rolled==='boolean'&&typeof sourceAfter.rolled==='boolean'&&sourceBefore.rolled!==sourceAfter.rolled?{rolled:!target.rolled}:{})};
}
export function boardCapturedCraft({phase,turn,link,source,target,openHangarSlots,hangarOperational,slotId}){
 require(phase==='hangar-operations','Board in next Hangar Operations Segment');
 require(link?.kind==='capture'&&source.id===link.sourceId&&target.id===link.targetId&&sameHex(source,target),'Invalid capture link');
 require(turn===link.attachedTurn+1||turn>link.attachedTurn+1,'Cannot board in attachment turn');
 require(hangarOperational===true&&Array.isArray(openHangarSlots)&&validId(slotId)&&openHangarSlots.includes(slotId),'Operational open hangar slot required');
 return {boarded:true,sourceId:source.id,targetId:target.id,slotId,captured:target.disabled===true,pilotCanFire:target.disabled!==true,removeFromMap:true,releaseLink:true};
}
export function capturedPilotDamage({boarded,damage,hangarBoxes,structureBoxes}){
 require(boarded?.boarded&&boarded.pilotCanFire,'Captured pilot cannot fire');count(damage,'Invalid damage');count(structureBoxes,'Invalid structure boxes');
 require(Array.isArray(hangarBoxes)&&new Set(hangarBoxes).size===hangarBoxes.length&&hangarBoxes.every(validId)&&hangarBoxes.includes(boarded.slotId),'Invalid intact hangar boxes');
 const order=[...hangarBoxes.filter(id=>id!==boarded.slotId),boarded.slotId];const destroyedHangarBoxes=order.slice(0,damage);
 const remaining=Math.max(0,damage-destroyedHangarBoxes.length),structureDamage=Math.min(remaining,structureBoxes);
 return {destroyedHangarBoxes,structureDamage,remainingDamage:remaining-structureDamage,capturedCraftDestroyed:destroyedHangarBoxes.includes(boarded.slotId),armourApplied:0};
}
