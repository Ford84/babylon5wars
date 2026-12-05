// Compatibility registry for existing mechanics; research: docs/weapon-rules-reference.md.
const mode=(id,label,status,extra={})=>Object.freeze({id,label,status,...extra});
export const WEAPON_MODES=Object.freeze({
 standard:mode('standard','Standard','implemented',{hitModifier:0,resolution:'standard'}),
 raking:mode('raking','Raking','implemented',{hitModifier:0,resolution:'raking',volleySize:10}),
 piercing:mode('piercing','Piercing','implemented',{hitModifier:-4,resolution:'piercing',minimumOEW:4,excludedTargets:Object.freeze(['fighter','shuttle']),smallHullDiceLoss:2}),
 linked:mode('linked','Linked','partial',{hitModifier:0,resolution:'linked'}),
 sustained:mode('sustained','Sustained','implemented',{hitModifier:0,resolution:'sustained'}),
 flash:mode('flash','Flash','implemented',{hitModifier:0,resolution:'flash'}),
 pulse:mode('pulse','Pulse','implemented',{hitModifier:0,resolution:'pulse'}),
 special:mode('special','Special','implemented',{hitModifier:0,resolution:'special'}),
 defensive:mode('defensive','Defensive','implemented',{resolution:'defensive',offensive:false})
});
export function weaponMode(value){
 const key=typeof value==='string'?value.trim().toLowerCase():'';
 const match=/^raking \(([1-9][0-9]*)\)$/.exec(key);
 const id=match?'raking':key;
 if(!Object.hasOwn(WEAPON_MODES,id))throw new RangeError('Unknown weapon mode: '+value);
 return match?Object.freeze({...WEAPON_MODES.raking,volleySize:Number(match[1])}):WEAPON_MODES[id];
}
export function executableShipMode(value){
 const m=weaponMode(value);
 if(m.status!=='implemented')throw new RangeError('Unsupported ship firing mode: '+value);
 return m;
}
export function shipModeOrNull(value){
 try{return executableShipMode(value);}catch{return null;}
}
