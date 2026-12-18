import {reactorOverloadAllowed} from './reactor-survival.mjs';
import {hasConfederationRules} from './confederation-rules.mjs';
// Shared ordinary reactor critical effects. The Confederation compendium
// explicitly makes a second maximum critical catastrophic.
export function applyReactorCritical(condition,hull,total){
 if(!Number.isSafeInteger(total))throw new RangeError('Invalid reactor critical');
 const next=structuredClone(condition),e=next.effects;
 const loss=total<11?0:total<15?2:total<19?4:total<27?8:10;
 e.reactorLoss+=loss;
 const breach=total>=27&&reactorOverloadAllowed(hull);
 const destroyed=breach&&e.containmentBreach===true&&hasConfederationRules(hull);
 if(breach)e.containmentBreach=true;
 if(destroyed)next.damage.shipDestroyed=true;
 return {condition:next,loss,breach,destroyed};
}
