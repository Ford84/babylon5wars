// Rules Compendium, Stealth Coating: locked-on attackers use defence one lower.
export function stealthDefenceModifier({stealth=false,lockedOn=false}={}){
 if(typeof lockedOn!=='boolean')throw new RangeError('Invalid lock-on status');
 return stealth===true&&lockedOn?-1:0;
}
