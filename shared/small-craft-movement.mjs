import {rapidsManoeuvreCost} from './battle-hyperspace-rapids.mjs';
import {terrainUnitProfile} from './terrain-unit-profile.mjs';
import {whirlpoolManoeuvreCost} from './battle-hyperspace-whirlpool.mjs';
import {isVorlonAssaultFighter,assaultFighterTurnDelay} from './vorlon-assault-fighter.mjs';
import {shuttleEffectiveThrust,podGraviticDrive} from './breaching-pod-catalog.mjs';
import {fighterOperationalStats} from './fighter-support.mjs';
import {advanceHex,movementHeading} from './movement-rules.mjs';
import {smallCraftTurnCost} from './hyperspace-currents.mjs';
import {SHUTTLE} from './small-craft-state.mjs';
import {failBattle as fail} from './battle-state-access.mjs';
export function newShuttleMovement(x,turn=(x.movement?.turn||0)+1){x.combatPivoted=false;x.movement={remaining:Math.abs(x.speed),spent:0,started:false,turnDelay:x.movement?.turnDelay||0,slideDirection:null,normalSinceSlide:true,turn,extendedTurn:x.movement?.extendedTurn||null};}
export function moveShuttle(x,action,{nebula=false}={}){
 if(x.terrainLanded)fail('Landed craft cannot manoeuvre');
 const n=structuredClone(x),m=n.movement,costs={advance:0,speed:Math.abs(action.change),turn:smallCraftTurnCost(n)+(action.shortenBy||0),slide:1,pivot:Math.abs(action.steps),roll:1,'extended-start':action.initialThrust,'extended-complete':m.extendedTurn?m.extendedTurn.totalCost-m.extendedTurn.initialThrust:NaN,'extended-cancel':0};
 const gravitic=podGraviticDrive(n);
 if(action.retainPivot!==undefined&&(action.type!=='turn'||typeof action.retainPivot!=='boolean'||action.retainPivot&&!gravitic))fail('Only gravitic pods may retain pivot during a turn');
 if(action.type==='turn'&&action.steps!==undefined&&action.steps!==1)fail('Shuttles cannot snap turn');
 if(!m||!Object.hasOwn(costs,action.type))fail('Invalid shuttle manoeuvre');
 if(m.extendedTurn&&!['advance','extended-complete','extended-cancel'].includes(action.type))fail('Complete The Extended Shuttle Turn First');
 const context={...x,extendedTurn:x.movement.extendedTurn},cost=rapidsManoeuvreCost(x,context,terrainUnitProfile(x),action,whirlpoolManoeuvreCost(x,context,action,costs[action.type])),available=Math.max(0,shuttleEffectiveThrust(n,SHUTTLE.thrust)-(nebula?1:0));if(!Number.isInteger(cost)||cost<0||m.spent+cost>available)fail('Insufficient shuttle thrust');
 const heading=movementHeading(n),offset=(n.facing-n.motionFacing+6)%6;
 if(action.type==='speed'){
  if(m.started||!Number.isInteger(action.change)||action.change===0||!gravitic&&![0,3].includes(offset))fail('Change shuttle speed before movement, while aligned with travel');
  const oldDelay=Math.ceil(Math.abs(n.speed)/3),since=Math.max(0,oldDelay-m.turnDelay);n.speed+=action.change;if(m.turnDelay)m.turnDelay=Math.max(0,Math.ceil(Math.abs(n.speed)/3)-since);m.remaining=Math.abs(n.speed);
 }else if(action.type==='advance'){
  if(m.extendedTurn&&m.extendedTurn.startedTurn!==m.turn)fail('Complete The Extended Shuttle Turn Before Moving');
  if(m.remaining<1)fail('No shuttle movement remains');Object.assign(n,advanceHex(n,heading));m.remaining--;m.turnDelay=Math.max(0,m.turnDelay-1);m.normalSinceSlide=true;
 }else if(action.type==='turn'){
  if(![-1,1].includes(action.direction)||m.turnDelay)fail('Shuttle turn delay is not satisfied');
  if(!Number.isInteger(action.shortenBy||0)||(action.shortenBy||0)<0||(action.shortenBy||0)>Math.max(0,Math.ceil(Math.abs(n.speed)/3)-1))fail('Invalid Shuttle Turn Shortening');
  const travel=(heading+action.direction+6)%6;n.facing=action.retainPivot?(travel+n.facing-heading+6)%6:travel;n.motionFacing=travel;n.speed=Math.abs(n.speed);m.turnDelay=Math.ceil(Math.abs(n.speed)/3)-(action.shortenBy||0);
 }else if(action.type==='slide'){
  if(![-1,1].includes(action.direction)||!m.remaining||m.normalSinceSlide===false||m.slideDirection!==null&&m.slideDirection!==action.direction)fail('Invalid consecutive shuttle slide');
  Object.assign(n,advanceHex(n,(heading+action.direction+6)%6));m.remaining--;m.turnDelay=Math.max(0,m.turnDelay-1);m.slideDirection=action.direction;m.normalSinceSlide=false;
 }else if(action.type==='pivot'){
  if(!Number.isInteger(action.steps)||!action.steps||Math.abs(action.steps)>3)fail('Invalid shuttle pivot');n.facing=(n.facing+action.steps+6)%6;if(!gravitic&&(n.facing-n.motionFacing+6)%6===3){n.motionFacing=n.facing;n.speed=-n.speed;}
 }else if(action.type==='extended-start'){
  const totalCost=smallCraftTurnCost(n);
  if(m.started||m.turnDelay||![-1,1].includes(action.direction)||totalCost<2||action.initialThrust<Math.ceil(totalCost/4)||action.initialThrust>=totalCost)fail('Invalid Extended Shuttle Turn');
  m.extendedTurn={totalCost,initialThrust:action.initialThrust,direction:action.direction,startedTurn:m.turn};
 }else if(action.type==='extended-complete'){
  const ext=m.extendedTurn;if(!ext||ext.startedTurn!==m.turn-1||m.started)fail('Complete The Extended Turn At The Start Of Next Movement');
  const travel=(heading+ext.direction+6)%6;n.facing=travel;n.motionFacing=travel;n.speed=Math.abs(n.speed);m.turnDelay=Math.ceil(Math.abs(n.speed)/3);m.extendedTurn=null;
 }else if(action.type==='extended-cancel'){
  const ext=m.extendedTurn;if(!ext||ext.startedTurn!==m.turn-1||m.started)fail('Only An Impossible Extended Turn Can Be Cancelled');const completion={type:'extended-complete'},nominal=ext.totalCost-ext.initialThrust,needed=rapidsManoeuvreCost(x,context,terrainUnitProfile(x),completion,whirlpoolManoeuvreCost(x,context,completion,nominal));if(needed<=available)fail('Only An Impossible Extended Turn Can Be Cancelled');m.extendedTurn=null;
 }else n.rolled=!n.rolled;
 m.spent+=cost;m.started=true;return n;
}
export function shuttleMovementOptions(x){
 const max=shuttleEffectiveThrust(x,SHUTTLE.thrust);
 const actions=[{type:'advance'},{type:'turn',direction:-1},{type:'turn',direction:1},{type:'slide',direction:-1},{type:'slide',direction:1},{type:'roll'},{type:'extended-complete'},{type:'extended-cancel'},...[-3,-2,-1,1,2,3].map(steps=>({type:'pivot',steps})),...Array.from({length:max*2+1},(_,i)=>i-max).filter(Boolean).map(change=>({type:'speed',change}))];
 if(podGraviticDrive(x)&&x.facing!==movementHeading(x))for(const direction of [-1,1])actions.push({type:'turn',direction,retainPivot:true});
 for(const direction of [-1,1])for(let initialThrust=Math.ceil(smallCraftTurnCost(x)/4);initialThrust<smallCraftTurnCost(x)&&initialThrust<=max;initialThrust++)actions.push({type:'extended-start',direction,initialThrust});
 for(const direction of [-1,1])for(let shortenBy=1;shortenBy<Math.ceil(Math.abs(x.speed)/3)&&shortenBy<max;shortenBy++)actions.push({type:'turn',direction,shortenBy});
 return actions.flatMap(action=>{try{const next=moveShuttle(x,action);return [{action,next,cost:next.movement.spent-x.movement.spent}];}catch{return [];}});
}

export function newFighterMovement(x,turn){newShuttleMovement(x,turn);if(!x.flightType||!isVorlonAssaultFighter(fighterOperationalStats(x)))x.movement.turnDelay=0;x.thrustUsed=0;x.jinking=0;x.combatPivoted=false;}
export function moveFighter(x,action,{nebula=false}={}){
 if(x.terrainLanded)fail('Landed craft cannot manoeuvre');
 if(x.shadowTelepathControl?.straightLineOnly&&x.shadowTelepathControl.turn===x.movement?.turn&&action?.type!=='advance')fail('Attacking Vorlon telepath must fly straight');
 const n=structuredClone(x),m=n.movement,d=fighterOperationalStats(n),heading=movementHeading(n);
 if(!m||!action)fail('Invalid fighter manoeuvre');
 const gravitic=d.specialRules?.graviticDrive===true,superHeavy=isVorlonAssaultFighter(d);
 if(action.retainPivot!==undefined&&(action.type!=='turn'||typeof action.retainPivot!=='boolean'||action.retainPivot&&!gravitic))fail('Only gravitic fighters may retain pivot during a turn');
 let cost=0;
 switch(action.type){
 case 'speed':if(m.started||!Number.isInteger(action.change)||!action.change||!gravitic&&![0,3].includes((n.facing-n.motionFacing+6)%6))fail('Change speed before movement; conventional fighters must be aligned');cost=Math.abs(action.change);const oldSpeed=n.speed;n.speed+=action.change;if(superHeavy&&m.turnDelay){const elapsed=Math.max(0,assaultFighterTurnDelay(d,oldSpeed)-m.turnDelay);m.turnDelay=Math.max(0,assaultFighterTurnDelay(d,n.speed)-elapsed);}m.remaining=Math.abs(n.speed);break;
 case 'advance':if(m.remaining<1)fail('No movement remains');Object.assign(n,advanceHex(n,heading));m.remaining--;if(superHeavy)m.turnDelay=Math.max(0,m.turnDelay-1);m.normalSinceSlide=true;break;
 case 'turn':{const steps=action.steps??action.direction;if(!Number.isInteger(steps)||!steps||Math.abs(steps)>3)fail('Invalid fighter turn');const shorten=action.shortenBy??0;if(!Number.isInteger(shorten)||shorten<0||!superHeavy&&shorten)fail('Invalid turn shortening');if(superHeavy&&m.turnDelay)fail('Complete fighter turn delay before turning');const delay=superHeavy?assaultFighterTurnDelay(d,n.speed):0;if(shorten>Math.max(0,delay-1))fail('Turn shortening exceeds delay');cost=smallCraftTurnCost(n)*Math.abs(steps)+shorten;const travel=(heading+steps+6)%6,offset=(n.facing-heading+6)%6;n.facing=action.retainPivot?(travel+offset)%6:travel;n.motionFacing=travel;n.speed=Math.abs(n.speed);if(superHeavy)m.turnDelay=delay-shorten;break;}
 case 'slide':if(![-1,1].includes(action.direction)||!m.remaining||!m.normalSinceSlide||m.slideDirection!==null&&m.slideDirection!==action.direction)fail('Invalid slide');cost=1;Object.assign(n,advanceHex(n,(heading+action.direction+6)%6));m.remaining--;if(superHeavy)m.turnDelay=Math.max(0,m.turnDelay-1);m.slideDirection=action.direction;m.normalSinceSlide=false;break;
 case 'pivot':if(!Number.isInteger(action.steps)||!action.steps||Math.abs(action.steps)>3)fail('Invalid pivot');cost=Math.abs(action.steps);n.facing=(n.facing+action.steps+6)%6;break;
 case 'jink':if(!Number.isInteger(action.levels)||action.levels<1||(n.jinking??0)+action.levels>d.jinkingLimit)fail('Invalid jinking level');cost=action.levels*(nebula?2:1);n.jinking=(n.jinking??0)+action.levels;break;
 case 'roll':cost=1;n.rolled=!n.rolled;break;
 default:fail('Invalid fighter manoeuvre');
 }
 const context={...x,extendedTurn:x.movement.extendedTurn};cost=rapidsManoeuvreCost(x,context,d,action,whirlpoolManoeuvreCost(x,context,action,cost));
 if(m.spent+cost>Math.max(0,d.freeThrust-(nebula?1:0)))fail('Insufficient fighter thrust');m.spent+=cost;n.thrustUsed=m.spent;if(action.type!=='jink')m.started=true;return n;
}
export function fighterMovementOptions(x){
 const d=fighterOperationalStats(x),actions=[{type:'advance'},{type:'roll'},...Array.from({length:d.jinkingLimit},(_,i)=>({type:'jink',levels:i+1})),...[-3,-2,-1,1,2,3].flatMap(steps=>[{type:'turn',steps},...(d.specialRules?.graviticDrive&&x.facing!==movementHeading(x)?[{type:'turn',steps,retainPivot:true}]:[]),{type:'pivot',steps}]),...[-1,1].map(direction=>({type:'slide',direction})),...Array.from({length:d.freeThrust*2+1},(_,i)=>i-d.freeThrust).filter(Boolean).map(change=>({type:'speed',change}))];
 if(isVorlonAssaultFighter(d))for(const a of actions.filter(a=>a.type==='turn'))for(let shortenBy=1;shortenBy<assaultFighterTurnDelay(d,x.speed);shortenBy++)actions.push({...a,shortenBy});
 return actions.flatMap(action=>{try{const next=moveFighter(x,action);return [{action,next,cost:next.movement.spent-x.movement.spent}];}catch{return [];}});
}

export function fighterCombatPivot(x,steps){if(x.shadowTelepathControl?.straightLineOnly&&x.shadowTelepathControl.turn===x.movement?.turn)fail('Attacking Vorlon telepath cannot pivot');if(!Number.isInteger(steps)||!steps||Math.abs(steps)>3||!x.movement||x.movement.remaining!==0||x.combatPivoted)fail('Invalid combat pivot');const cost=2*Math.abs(steps);if(x.movement.spent+cost>fighterOperationalStats(x).freeThrust)fail('Insufficient fighter thrust');const n=structuredClone(x);n.facing=(n.facing+steps+6)%6;n.movement.spent+=cost;n.thrustUsed=n.movement.spent;n.combatPivoted=true;return n;}
