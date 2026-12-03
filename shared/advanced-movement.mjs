// Pure server-side helpers for the existing staged movement engine.
// B5W Kitchen Sink §§4.4.1, 4.5.5, 4.7–4.10, 4.12; Compendium equivalent.
const int=Number.isInteger;
const require=(ok,message)=>{if(!ok)throw new RangeError(message);};
const mod=n=>(n%6+6)%6;
const heading=n=>{require(int(n)&&n>=0&&n<6,'Invalid hex heading');return n;};
const count=(n,name)=>{require(int(n)&&n>=0,name);return n;};
function headings(state){const facing=heading(state.facing),motionFacing=heading(state.motionFacing??facing);return {facing,motionFacing,offset:mod(facing-motionFacing)};}
// Relative nozzle heading in the motion reference frame, expressed in
// physical hull sections. A roll swaps port and starboard.
export function relativeThrustSection(state,nozzleHeading){
 const {offset}=headings(state);
 require(int(nozzleHeading),'Invalid nozzle heading');
 const relative=mod(nozzleHeading-offset);
 return ['forward','starboard','starboard','aft','port','port'][state.rolled?mod(-relative):relative];
}
export function graviticTurnSections(state,direction){
 require([-1,1].includes(direction),'Invalid turn direction');
 const reverse=state.speed<0;
 // Ordinary turn split is unchanged for unpivoted hulls. For a pivoted
 // gravitic hull, rotate the nominal aft/retro and opposing side nozzles
 // into the actual facing. If both map to one section, use that section.
 const main=reverse?0:3,side=(reverse?-direction:direction)===1?5:1;
 return [...new Set([relativeThrustSection(state,main),relativeThrustSection(state,side)])];
}
export function graviticSlideSection(state,direction){
 require([-1,1].includes(direction),'Invalid slide direction');
 return relativeThrustSection(state,(state.speed<0?-direction:direction)===1?5:1);
}
// Signed speed is relative to motionFacing, not the nose. Positive change
// requires thrust opposite that reference heading, even while moving in reverse.
export function speedThrusterSection(state,change,{graviticDrive=false}={}){
 require(int(change),'Invalid speed change');const {offset}=headings(state);
 if(!change)return null;
 require(!offset||graviticDrive,'Conventional pivoted ship cannot change speed');
 return relativeThrustSection(state,change>0?3:0);
}
export function validateSpeedThrusters({state,change,graviticDrive,accelCost,allocation,groups}){
 count(accelCost,'Invalid acceleration cost');require(accelCost>0,'Invalid acceleration cost');
 require(!state.started&&(state.moved??0)===0,'Speed change must precede all manoeuvres');
 const section=speedThrusterSection(state,change,{graviticDrive});
 require(allocation&&typeof allocation==='object'&&!Array.isArray(allocation),'Invalid allocation');
 const eligible=new Set(section?(groups?.[section]??[]):[]);let total=0;
 for(const [id,n] of Object.entries(allocation)){count(n,'Invalid thrust');require(!n||eligible.has(id),'Ineligible speed thruster: '+id);total+=n;}
 require(total===Math.abs(change)*accelCost,'Incorrect speed thrust total');return {section,cost:total};
}
function chart(speed,values,divisor,min){require(int(speed)&&Array.isArray(values)&&values.length===12&&int(divisor)&&divisor>0,'Invalid movement chart');const n=Math.abs(speed);const v=n===0?0:n>12?Math.ceil(n/divisor):values[n-1];return Math.max(min,count(v,'Invalid chart entry'));}
export function advancedTurnPlan(state,action,hull){
 const {facing,motionFacing,offset}=headings(state);const {direction,steps=1,shortenBy=0,retainPivot=false}=action;
 require([-1,1].includes(direction)&&int(steps)&&steps>=1&&steps<=3,'Invalid turn direction or steps');
 require(typeof retainPivot==='boolean','Invalid retainPivot flag');
 require(!state.extendedTurn&&!state.turnDelayRemaining,'Outstanding turn delay or extended turn');
 require(!(state.rollInProgress||state.pivotInProgress)||hull.graviticDrive,'Active orientation manoeuvre prohibits turn');
 require(!retainPivot||hull.graviticDrive,'Retaining pivot requires gravitic drive');
 let alignment=false;
 if(offset&&hull.agile){require(mod(motionFacing+direction*steps)===facing,'Agile turn must be into pivoted facing');alignment=true;}
 else if(offset&&!hull.graviticDrive){require(steps===1&&mod(motionFacing+direction)===facing,'Conventional ship may only turn into one-side pivot');alignment=true;}
 else if(offset&&hull.graviticDrive&&!hull.agile){require(steps===1,'Non-agile ship cannot snap turn');alignment=mod(motionFacing+direction)===facing;require(alignment||retainPivot,'Non-aligning gravitic turn must preserve offset');}
 else require(steps===1||hull.agile,'Snap turns require agile ship');
 const base=chart(state.speed,hull.turnCost,hull.turnCostDivisor??2,1),delay=chart(state.speed,hull.turnDelay,hull.turnDelayDivisor??3,0);
 count(shortenBy,'Invalid shortening');require(shortenBy<=Math.max(0,delay-1),'Turn shortening below minimum');
 // Turning into a halted agile pivot is the ordinary-cost manoeuvre in §4.12,
 // distinct from an unpivoted 120/180-degree snap turn (§4.5.5).
 const cost=base*(alignment?1:steps)+shortenBy;
 const nextMotion=mod(motionFacing+direction*steps),nextFacing=retainPivot?mod(nextMotion+offset):nextMotion;
 return {cost,baseCost:base,delay:delay-shortenBy,steps,alignment,snap:!alignment&&steps>1,extendedTurnAllowed:!offset&&steps===1,facing:nextFacing,motionFacing:nextMotion,pivotActive:nextFacing!==nextMotion};
}
function spend(state,cost,available){count(available,'Invalid engine thrust');count(state.thrustSpent,'Invalid used thrust');require(state.thrustSpent+cost<=available,'Insufficient thrust');return state.thrustSpent+cost;}
export function applyAdvancedTurn(state,action,hull,availableThrust){const plan=advancedTurnPlan(state,action,hull);return {...state,facing:plan.facing,motionFacing:plan.motionFacing,pivotActive:plan.pivotActive,thrustSpent:spend(state,plan.cost,availableThrust),turnDelayRemaining:plan.delay,turnDelayOriginal:plan.delay,hexesSinceTurn:0,started:true,version:(state.version??0)+1,history:[...(state.history??[]),{type:'turn',direction:action.direction,steps:plan.steps,retainPivot:action.retainPivot??false,spent:plan.cost,shortenBy:action.shortenBy??0}]};}
export function applyAgileOrientation(state,action,hull,turn,availableThrust){
 require(hull.agile,'Immediate manoeuvre requires agile hull');require(int(turn)&&turn>=1,'Invalid turn');
 require(!state.extendedTurn&&(!(state.rollInProgress||state.pivotInProgress)||hull.graviticDrive),'Conflicting orientation manoeuvre');
 const {facing,motionFacing}=headings(state),pivot=action.type==='agile-pivot';require(pivot||action.type==='agile-roll','Invalid orientation action');
 const steps=pivot?action.steps:1;require(int(steps)&&steps>=1&&steps<=3,'Invalid pivot steps');
 const used=state.agilePivotTurn===turn?(state.agilePivotSteps??0):0;
 if(pivot){require([-1,1].includes(action.direction)&&used+steps<=3,'Agile pivot maximum 180 degrees per turn');require((action.direction===1?['forward-port','aft-starboard']:['forward-starboard','aft-port']).includes(action.thrusterPair),'Invalid pivot thruster pair');}
 const unitCost=count((pivot?hull.pivotCost:hull.rollCost)?.[0],'Invalid agile cost');const cost=unitCost*steps;
 const nextFacing=pivot?mod(facing+action.direction*steps):facing;
 return {...state,facing:nextFacing,motionFacing,pivotActive:nextFacing!==motionFacing,thrustSpent:spend(state,cost,availableThrust),started:true,version:(state.version??0)+1,history:[...(state.history??[]),{type:action.type,steps,cost,direction:action.direction??null,thrusterPair:action.thrusterPair??null}],...(pivot?{pivotTurn:turn,agilePivotTurn:turn,agilePivotSteps:used+steps}:{rolled:!state.rolled,agileRollTurn:turn})};
}
export function orientationEffects(state,turn){const rolling=!!state.rollInProgress||state.agileRollTurn===turn,pivoting=!!state.pivotInProgress||state.pivotTurn===turn;return {fireModifier:0-(rolling?3:0)-(pivoting?3:0),craftOperationsAllowed:!state.rollInProgress&&!pivoting};}
// Skin dance declaration and die resolution only; no combat state mutation.
export function skinDanceEligibility({dancer,target}){
 const reasons=[];const small=['medium','lcv','light-combat-vessel','fighter','shuttle','combat-flyer'].includes(dancer.class);
 if(!small||!(dancer.agile||['fighter','shuttle','combat-flyer'].includes(dancer.class)))reasons.push('Dancer must be agile and medium or smaller');
 if(target.class!=='enormous')reasons.push('Target must be enormous');
 require(int(dancer.speed)&&int(target.speed),'Invalid skin dance speed');
 if(!dancer.speed)reasons.push('Dancer must be moving');if(Math.abs(target.speed)>5)reasons.push('Target speed exceeds five');
 if(dancer.q!==target.q||dancer.r!==target.r||dancer.remaining!==0||!target.movementComplete)reasons.push('Dancer must finish in the already-moved target hex');
 if(target.speed){const d=mod(headings(dancer).motionFacing+(dancer.speed<0?3:0)),t=mod(headings(target).motionFacing+(target.speed<0?3:0));if(mod(d-t)!==0&&mod(d-t)!==3)reasons.push('Motion directions must be parallel or opposite');}
 return {eligible:!reasons.length,reasons};
}
export function resolveSkinDance({dancer,target,roll,turn,lostThrusterRating=0,jink=0,expertHelmsman=false,expertPilots=0,navigator=false}){
 const check=skinDanceEligibility({dancer,target});require(check.eligible,check.reasons.join('; '));require(int(roll)&&roll>=1&&roll<=20,'Invalid d20');require(int(turn)&&turn>=1,'Invalid turn');
 const orient=s=>Number(!!s.rollInProgress||s.agileRollTurn===turn)+Number(!!s.pivotInProgress||s.pivotTurn===turn);
 const modifier=Math.ceil(Math.max(0,Math.abs(dancer.speed)-5)/2)+5*(orient(dancer)+orient(target))+count(lostThrusterRating,'Invalid lost thrust')+3*count(jink,'Invalid jink')-(expertHelmsman?5:0)-2*count(expertPilots,'Invalid expert pilots')-(navigator?1:0);
 const total=roll+modifier;return {roll,modifier,total,outcome:total<=15?'success':total<=20?'abort':'ram',ramResultModifier:total>20?2:0,expiresAfterTurn:turn};
}
