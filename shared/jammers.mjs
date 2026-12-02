// B5W 2E Rules Compendium: Minbari Jammers, Range Penalties, Jammer Criticals, ELINT.
export function jammerCritical(total){
 if(!Number.isInteger(total)||total<1)throw new RangeError('Invalid critical total');
 return total>=23?'burnout':total>=16?'partial':'none';
}
export function jammerState({installed=false,powered=true,destroyed=false,critical='none',penetrates=false}={}){
 if(!['none','partial','burnout'].includes(critical))throw new RangeError('Unknown jammer critical');
 return !installed||!powered||destroyed||critical==='burnout'||penetrates?'none':critical==='partial'?'partial':'full';
}
export function jammerTargeting({baseRangePenalty,offensiveEW=0,ordinaryLockOn=offensiveEW>0,jammer={},maximumLaunchRange=null}={}){
 if(!Number.isInteger(baseRangePenalty)||baseRangePenalty>0||!Number.isInteger(offensiveEW)||offensiveEW<0)throw new RangeError('Invalid targeting input');
 if(maximumLaunchRange!==null&&(!Number.isInteger(maximumLaunchRange)||maximumLaunchRange<0))throw new RangeError('Invalid launch range');
 const state=jammerState(jammer), lockOn=state==='none'&&ordinaryLockOn;
 const multiplier=lockOn?1:state==='partial'&&offensiveEW>=1?1.5:2;
 return {state,lockOn,rangePenalty:-Math.ceil(Math.abs(baseRangePenalty)*multiplier)||0,multiplier,offensiveEW,maximumLaunchRange:maximumLaunchRange===null?null:lockOn?maximumLaunchRange:Math.floor(maximumLaunchRange/2)};
}
export function jammerAllowsElint({operation,scoutToFriendly={},scoutToEnemy={},friendlyToEnemy={}}){
 const clear=x=>jammerState(x)==='none';
 switch(operation){
 case 'offensive':return clear(scoutToFriendly)&&clear(scoutToEnemy)&&clear(friendlyToEnemy);
 case 'defensive':return clear(scoutToFriendly);
 case 'disruption':case 'blanket':return true;
 default:throw new RangeError('Unknown ELINT operation');
 }
}
