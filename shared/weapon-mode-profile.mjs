// Mode selection changes the effective card, never the installed mount ID,
// power, or damage/arming history. Pure and safe on ordinary weapon cards.
export function weaponForMode(card,mode=null){
 if(!card?.modeProfiles)return card;
 const selected=mode??card.modes[0];
 if(!Object.hasOwn(card.modeProfiles,selected))throw new RangeError('Unsupported firing mode for '+card.name);
 const {modeProfiles,...base}=card,profile=modeProfiles[selected];
 return {...base,...profile,behaviour:{...base.behaviour,armourMode:'normal'},selectedMode:selected};
}
export const modeDependentWeapon=card=>!!card?.modeProfiles;
