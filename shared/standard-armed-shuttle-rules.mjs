// 2E Rules Compendium PDF p120, Armed Shuttles; Kitchen Sink 9.6.1.
// Pure rules foundation only. No racial weapon or price is inferred here.
const integer=n=>Number.isSafeInteger(n)&&n>=0;
export function standardArmedShuttleUpgrade({ordinary,upgrade,profile}){
 if(!integer(ordinary)||!integer(upgrade)||upgrade>ordinary)throw new RangeError('Invalid ordinary shuttle upgrade count');
 if(!upgrade)return {ordinary,armed:0,points:0};
 if(!profile||profile.sourceReviewed!==true||!profile.sourceReference||!profile.weaponId||!Number.isSafeInteger(profile.cost)||profile.cost<=0)throw new RangeError('Source-reviewed racial armed shuttle weapon and cost required');
 return {ordinary:ordinary-upgrade,armed:upgrade,points:upgrade*profile.cost};
}
// This is a visibility predicate, not a battle-view integration. Identification
// persists once learned; caller must supply authoritative aspect and distance.
export function standardArmedShuttleIdentified({alreadyIdentified=false,owner=false,observerKind,range,aspect}){
 if(owner||alreadyIdentified)return true;
 if(!integer(range)||!['ship','fighter','fighter-flight','shuttle','combat-flyer'].includes(observerKind)||!['forward','aft','port','starboard'].includes(aspect))throw new RangeError('Invalid identification geometry');
 return aspect==='forward'&&range<=(observerKind==='ship'?8:4);
}
export const standardArmedShuttleDefaults=Object.freeze({rangePenaltyPerHex:-2,shotsPerTurn:1,jinkLimit:0,combatPivotMultiplier:3});
