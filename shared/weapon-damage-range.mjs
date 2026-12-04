// Damage-distance loss is independent of to-hit range penalty and EW.
// Fractional damage intervals round up by explicit card policy; legacy per-hex cards are unchanged.
export function weaponDamageRangeModifier(range,{perHex=0,rangeHexesPerStep=1,rangeRounding='ceil'}={}){
 if(!Number.isSafeInteger(range)||range<0||!Number.isSafeInteger(perHex)||!Number.isSafeInteger(rangeHexesPerStep)||rangeHexesPerStep<1||!['ceil','floor'].includes(rangeRounding))throw new RangeError('Invalid weapon damage range');
 return (rangeRounding==='floor'?Math.floor(range/rangeHexesPerStep):Math.ceil(range/rangeHexesPerStep))*perHex || 0;
}
export function weaponDamageAfterRange(raw,range,formula){return Math.max(0,raw+weaponDamageRangeModifier(range,formula));}
