// A reserved board-wide point gravity well is the persisted map descriptor.
// Keep the existing normal-space physical environment and database artwork enum.
import {boardHexAt,boardHexes,boardContains} from './battle-setup.mjs';
export const BLACK_HOLE_FIELD_ID='battlefield-black-hole:gravity';
export const BLACK_HOLE_MAP='black-hole';
export const isGlobalBlackHole=h=>h?.id===BLACK_HOLE_FIELD_ID&&h.type==='gravity';
export const isGeneratedBlackHoleId=h=>typeof h?.id==='string'&&h.id.startsWith('battlefield-black-hole:');
export const blackHoleField=hazards=>(hazards??[]).find(isGlobalBlackHole);
export const blackHoleSource=map=>boardHexAt(map,Math.floor(map.columns/2),Math.floor(map.rows/2));
export const storedMapArtwork=environment=>environment===BLACK_HOLE_MAP?'normal-space':environment;
const same=(a,b)=>a?.q===b?.q&&a?.r===b?.r;
export function makeBlackHoleField(map,strength=1){
 if(!Number.isInteger(strength)||strength<1||strength>20)throw RangeError('Black hole gravity strength must be 1–20');
 return {id:BLACK_HOLE_FIELD_ID,type:'gravity',source:blackHoleSource(map),physicalSource:true,strength,hexes:[...boardHexes(map)]};
}
export function validateBlackHoleField(map,hazards){
 const reserved=hazards.filter(isGeneratedBlackHoleId);
 if(!reserved.length)return null;
 const h=reserved[0];
 if(reserved.length!==1||!isGlobalBlackHole(h)||h.physicalSource!==true||h.bodyId!==undefined||h.edge!==undefined||!same(h.source,blackHoleSource(map))||h.hexes.length!==map.columns*map.rows||h.hexes.some(p=>!boardContains(map,p))||new Set(h.hexes.map(p=>p.q+','+p.r)).size!==h.hexes.length)throw RangeError('Black hole battlefield requires a single complete gravity field and central physical source');
 if(hazards.some(x=>x!==h&&(['planet','moon','asteroid'].includes(x.type))&&x.hexes.some(p=>same(p,h.source))))throw RangeError('Remove terrain occupying the black hole source hex');
 if(hazards.some(x=>x!==h&&(x.type==='gravity'||x.modelId==='stellar-black-hole')))throw RangeError('Remove additional gravity wells and legacy black holes before selecting the Black Hole map');
 return h;
}
