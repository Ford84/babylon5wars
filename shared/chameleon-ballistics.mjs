// Conventional ship-target torpedoes only. An alias never encodes the
// underlying mount or the actual hull. The authoritative salvo stays private.
export const cssTorpedoIds=Object.freeze(['ballistic-torpedo','ion-torpedo']);
export const cssTorpedoSupported=s=>cssTorpedoIds.includes(s.weaponId)&&!s.missileType&&!s.proximity&&s.targetKind==='ship';
export function cssBallisticPublicId(salvo,index){return salvo.publicCSSId??'salvo-'+salvo.turn+'-'+(index+1);}
export function cssBallisticSalvoView(salvo,index){
 return {id:cssBallisticPublicId(salvo,index),turn:salvo.turn,sourceId:salvo.sourceId,ownerId:salvo.ownerId,targetId:salvo.targetId,targetKind:salvo.targetKind,weaponId:salvo.weaponId,mode:salvo.mode,count:salvo.count,origin:{q:salvo.origin.q,r:salvo.origin.r},launchFacing:salvo.launchFacing??0,resolved:salvo.resolved===true,cancelled:salvo.cancelled===true};
}
export function cssBallisticAliasMap(s){
 return new Map((s.ballisticSalvos??[]).map((a,i)=>[cssBallisticPublicId(a,i),a.id]));
}
