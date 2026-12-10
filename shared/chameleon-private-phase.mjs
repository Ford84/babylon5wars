import {queuePrivatePhase,completePrivatePhase} from './battle-private-phases.mjs';
// The real hit is already adjudicated against the immutable tier snapshot;
// only its owner may make an outstanding real defender choice. Internal
// attack IDs and actual choices are kept in the authoritative checkpoint.
const choiceKey=Object.freeze({system:'systemChoice',hitChart:'sideChoice',incoming:'incoming'});
export function queueCSSPrivateDamage(s,p){
 const a=s.cssShipTier?.attacks.find(x=>x.id===p.attackId);
 const target=s.ships.find(x=>x.id===a?.targetId);
 const key=choiceKey[p.type];
 if(!p.privateCSS||!target||!key)throw new RangeError('Incomplete private CSS damage choice');
 return queuePrivatePhase(s,{actorId:target.owner_id,kind:'css-actual-damage',choices:p.choices,context:{attackId:p.attackId,key,targetId:target.id}});
}
export function completeCSSPrivateDamage(s,actorId,command){
 if(s.privatePhaseTask?.kind!=='css-actual-damage'||!s.cssShipTier||s.phase!=='fire_resolution')throw new RangeError('Action unavailable');
 const {context,value}=completePrivatePhase(s,actorId,command);
 const {attackId,key,targetId}=context;
 if(!Object.values(choiceKey).includes(key)||!s.cssShipTier.attacks.some(a=>a.id===attackId&&a.targetId===targetId)||!s.ships.some(u=>u.id===targetId&&u.owner_id===actorId))throw new RangeError('Action unavailable');
 const tier=s.cssShipTier,old=tier.privateChoices[attackId]??{};
 if(old[key]===value)throw new RangeError('Private choice did not advance replay');
 tier.privateChoices[attackId]={...old,[key]:value};
 // No journal event: it would reveal that an apparent miss needed a decision.
 return s;
}

export function queueCSSGroupedDamage(s,p){
 const target=[...s.ships,...(s.fighterFlights??[])].find(x=>x.id===p.targetId&&x.owner_id===p.actorId);
 if(!target||!['systemChoice','sideChoice','piercingExtra','fighterSlot','flashFighterSlot'].includes(p.key)||!Number.isSafeInteger(p.group))throw new RangeError('Invalid private grouped choice');
 return queuePrivatePhase(s,{actorId:target.owner_id,kind:'css-grouped-damage',choices:p.choices,context:{attackId:p.attackId,targetId:p.targetId,group:p.group,key:p.key}});
}
export function completeCSSGroupedDamage(s,actorId,command){
 const tier=s.cssGroupedTier;
 if(s.privatePhaseTask?.kind!=='css-grouped-damage'||!tier)throw new RangeError('Action unavailable');
 const {context,value}=completePrivatePhase(s,actorId,command),{attackId,targetId,group,key}=context;
 if(!tier.attacks.some(a=>a.id===attackId&&a.target.id===targetId&&a.target.owner_id===actorId)||!['systemChoice','sideChoice','piercingExtra','fighterSlot','flashFighterSlot'].includes(key))throw new RangeError('Action unavailable');
 const groups=tier.privateChoices[attackId]??={},old=groups[group]??{};
 if(old[key]===value)throw new RangeError('Private choice did not advance replay');
 groups[group]={...old,[key]:value};tier.privateChoices[attackId]=groups;
 return s;
}
