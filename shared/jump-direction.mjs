// Compendium PDF p142 / Kitchen Sink 10.3.6: passages are one-way.
// A hyperspace generator may reverse the normal direction, but the local
// mouth then permits emergence only, not entry. Map artwork is not a dimension.
export const jumpEnvironment=environment=>environment==='hyperspace'?'hyperspace':'normal-space';
export const oppositeJumpEnvironment=environment=>jumpEnvironment(environment)==='hyperspace'?'normal-space':'hyperspace';
export function jumpFormationDirection(environment,reverse=false){
 if(typeof reverse!=='boolean')throw new RangeError('Choose a valid one-way jump direction');
 const generatorEnvironment=jumpEnvironment(environment);
 if(reverse&&generatorEnvironment!=='hyperspace')throw new RangeError('Reverse jump points can only be opened from hyperspace');
 const sourceEnvironment=reverse?'normal-space':generatorEnvironment,destinationEnvironment=oppositeJumpEnvironment(sourceEnvironment);
 return {generatorEnvironment,endpointEnvironment:generatorEnvironment,sourceEnvironment,destinationEnvironment,reverse,vortexRole:reverse?'exit':'entry'};
}
// Old saves have no explicit generator or endpoint. Their stored source was
// the local map, and they always opened in the ordinary direction.
export function jumpPointOnBoard(point,environment){
 const local=jumpEnvironment(environment),endpoint=point.endpointEnvironment??point.generatorEnvironment??point.sourceEnvironment??local;
 return endpoint===local;
}
export function jumpPointAllowsEntry(point,environment,turn){
 const local=jumpEnvironment(environment);
 return !!point&&point.status==='open'&&!point.disrupted&&!point.visualOnly&&point.vortexRole!=='exit'&&point.activeTurn<=turn&&jumpPointOnBoard(point,local)&&(!point.sourceEnvironment||point.sourceEnvironment===local)&&(!point.destinationEnvironment||point.destinationEnvironment===oppositeJumpEnvironment(local));
}
// A paired scenario may supply independently adjudicated geometry for the
// entrance. Never copy a hyperspace hex to normal space by assumption.
// This is a projection contract for the future linked-board coordinator,
// not a second autonomous vortex or a client-authorised formation action.
export function reverseEntranceProjection(point,geometry){
 if(!point?.reverse||point.generatorEnvironment!=='hyperspace'||point.sourceEnvironment!=='normal-space'||point.destinationEnvironment!=='hyperspace'||!geometry||![geometry.q,geometry.r,geometry.facing].every(Number.isSafeInteger)||geometry.facing<0||geometry.facing>5)throw new RangeError('A reverse entrance requires authoritative normal-space geometry');
 return {...point,q:geometry.q,r:geometry.r,facing:geometry.facing,endpointEnvironment:'normal-space',vortexRole:'entry',linkedProjection:true,label:(point.generatorLabel??point.label)+' · Reverse Entrance'};
}
