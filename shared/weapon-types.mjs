import {isSlicer} from './shadow-stage6-weapons.mjs';
import {isLightSlicer} from './shadow-slicer.mjs';
import {weaponForMode} from './weapon-mode-profile.mjs';
// Type defaults preserve current combat behaviour. Unsupported types are research entries only.
// Source navigation: docs/weapon-rules-reference.md. No new mechanics enabled.
const type=(id,label,status,properties={})=>Object.freeze({id,label,status,...properties});
export const WEAPON_TYPES=Object.freeze({
 particle:type('particle','Particle','implemented',{armourMode:'normal',overkill:'normal',interceptable:true}),
 laser:type('laser','Laser','implemented',{armourMode:'normal',overkill:'normal',interceptable:false}),
 plasma:type('plasma','Plasma','implemented',{armourMode:'half',overkill:'normal',interceptable:true}),
 matter:type('matter','Matter','implemented',{armourMode:'ignore',overkill:'discard',interceptable:true}),
 ionic:type('ionic','Ionic','partial',{armourMode:'normal',overkill:'normal',interceptable:true}),
 molecular:type('molecular','Molecular','implemented',{armourMode:'normal',overkill:'normal',interceptable:true}),
 electromagnetic:type('electromagnetic','Electromagnetic','partial',{armourMode:'normal',overkill:'normal',interceptable:true}),
 gravitic:type('gravitic','Gravitic','partial',{armourMode:'normal',overkill:'normal',interceptable:false}),
 antimatter:type('antimatter','Antimatter','implemented',{armourMode:'normal',overkill:'normal',interceptable:true}),
 ballistic:type('ballistic','Ballistic','partial',{armourMode:'normal',overkill:'normal',interceptable:true,requiresSeparateLaunch:true})
});
export function weaponType(value){
 const id=typeof value==='string'?value.trim().toLowerCase():'';
 if(!Object.hasOwn(WEAPON_TYPES,id))throw new RangeError('Unknown weapon type: '+value);
 return WEAPON_TYPES[id];
}
export function weaponTypeBehaviour(value){
 const t=weaponType(value);
 if(t.status==='unsupported')throw new RangeError('Unsupported weapon type: '+t.id);
 return {armourMode:t.armourMode};
}
// Explicit combined classes retain every constituent. Unknown names are rejected
// so an incomplete card cannot silently acquire a default class.
export function weaponClasses(value){
 const raw=Array.isArray(value)?value:typeof value==='string'?value.split('/'):[];
 if(!raw.length)throw new RangeError('Unknown weapon type: '+value);
 const ids=raw.map(c=>weaponType(c).id);
 if(new Set(ids).size!==ids.length)throw new RangeError('Duplicate weapon class');
 return ids;
}
export function combinedWeaponType(value){
 const ids=weaponClasses(value),types=ids.map(weaponType);
 if(types.length===1)return types[0];
 return Object.freeze({...types[0],classes:Object.freeze(ids),
  armourMode:ids.includes('matter')?'ignore':ids.includes('plasma')?'half':'normal',
  overkill:ids.includes('matter')?'discard':'normal',
  interceptable:types.every(t=>t.interceptable)});
}
// Legacy fighter cards omit class; explicit mapping avoids silently defaulting unknown cards.
const legacyFighterTypes=Object.freeze({'light-particle-gun':'particle','ultralight-particle-beam':'particle'});
export function weaponTypeForRecord(record,mode=null){
 record=weaponForMode(record,mode);
 const declared=record.class??record.weaponClass;
 const type=combinedWeaponType(record.classes??declared??(Object.hasOwn(legacyFighterTypes,record.id)?legacyFighterTypes[record.id]:undefined));
 return isSlicer(record)?{...type,armourMode:'ignore',interceptable:false}:type;
}
