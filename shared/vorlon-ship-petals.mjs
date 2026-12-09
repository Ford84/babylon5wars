// Wars of the Ancients (Agents of Gaming, 2001), printed pp55–56:
// operational petals on all Vorlon HCV/MS/LCV and explicitly noted ships.
// Larger hulls need a separately reviewed explicit exception. No activation changes.
const SOURCE='b2433715038d00a55dda70080959552897dd41f7c37e9b8287144b0c83f74b10';
export function hasVorlonShipPetals(h){
 if(h?.faction!=='Vorlon Empire'||h.powerModel!=='capacitor'||!Array.isArray(h.scs?.systems)||!(/^[a-f0-9]{64}$/i.test(h.source?.sha256??''))||/^0+$/.test(h.source.sha256))return false;
 if(['heavy_combat','medium','light_combat'].includes(h.class))return true;
 return h.id==='vorlon-strike-cruiser-v1-2e-wa'&&h.source.sha256===SOURCE&&h.specialNotes?.includes('Vorlon Ship Petals')&&h.sourceMechanics?.some(m=>m.id==='vorlon-ship-petals');
}
export function petalsOpen(h,damage){return hasVorlonShipPetals(h)&&damage?.vorlonPetalsOpen===true;}
export function petalDefenceModifier(h,target){
 const damage=target?.private_state?.trial?.condition?.damage??target?.public_state?.damage;
 return petalsOpen(h,damage)?1:0;
}
export function petalArmour(h,damage,system){
 return petalsOpen(h,damage)&&system.section==='primary'?Math.max(0,system.armour-2):system.armour;
}
export function petalRecharge(rate,{open=false,shutdown=false}={}){
 if(!Number.isSafeInteger(rate)||rate<0)throw new RangeError('Invalid recharge rate');
 return rate*(shutdown?2:1)+(open?Math.floor(rate/2):0);
}
export function setShipPetals(h,damage,open){
 if(!hasVorlonShipPetals(h)||typeof open!=='boolean'||!damage||damage.shipDestroyed)throw new RangeError('Petal adjustment unavailable');
 return {...damage,vorlonPetalsOpen:open};
}
