// Reserved descriptors preserve both Black Hole maps in existing normal-space storage.
import {boardHexAt,boardHexes,boardContains} from './battle-setup.mjs';
export const BLACK_HOLE_FIELD_ID='battlefield-black-hole:gravity';
export const CLOSE_BLACK_HOLE_FIELD_ID='battlefield-black-hole:close-gravity';
export const BLACK_HOLE_MAP='black-hole';
export const CLOSE_BLACK_HOLE_MAP='black-hole-close';
export const CLOSE_BLACK_HOLE_EDGE='bottom';
export const isCloseBlackHole=h=>h?.id===CLOSE_BLACK_HOLE_FIELD_ID&&h.type==='gravity';
export const isGlobalBlackHole=h=>h?.type==='gravity'&&(h.id===BLACK_HOLE_FIELD_ID||h.id===CLOSE_BLACK_HOLE_FIELD_ID);
export const isBlackHoleMap=type=>type===BLACK_HOLE_MAP||type===CLOSE_BLACK_HOLE_MAP;
export const blackHoleMapForField=h=>isGlobalBlackHole(h)?(isCloseBlackHole(h)?CLOSE_BLACK_HOLE_MAP:BLACK_HOLE_MAP):null;
export const isGeneratedBlackHoleId=h=>typeof h?.id==='string'&&h.id.startsWith('battlefield-black-hole:');
export const blackHoleField=hazards=>(hazards??[]).find(isGlobalBlackHole);
export const blackHoleSource=map=>boardHexAt(map,Math.floor(map.columns/2),Math.floor(map.rows/2));
export const storedMapArtwork=environment=>isBlackHoleMap(environment)?'normal-space':environment;
const same=(a,b)=>a?.q===b?.q&&a?.r===b?.r;
export function makeBlackHoleField(map,strength=1,type=BLACK_HOLE_MAP){
 if(!Number.isInteger(strength)||strength<1||strength>20)throw RangeError('Black hole gravity strength must be 1–20');
 if(!isBlackHoleMap(type))throw RangeError('Invalid black hole map');
 const close=type===CLOSE_BLACK_HOLE_MAP;
 return {id:close?CLOSE_BLACK_HOLE_FIELD_ID:BLACK_HOLE_FIELD_ID,type:'gravity',...(close?{edge:3}:{source:blackHoleSource(map),physicalSource:true}),strength,hexes:[...boardHexes(map)]};
}
export function validateBlackHoleField(map,hazards){
 const reserved=hazards.filter(isGeneratedBlackHoleId);
 if(!reserved.length)return null;
 const h=reserved[0],close=isCloseBlackHole(h);
 const sourceValid=close?h.edge===3&&h.source===undefined&&h.physicalSource===undefined:h.physicalSource===true&&h.edge===undefined&&same(h.source,blackHoleSource(map));
 if(reserved.length!==1||!isGlobalBlackHole(h)||h.bodyId!==undefined||h.hexes.length!==map.columns*map.rows||h.hexes.some(p=>!boardContains(map,p))||new Set(h.hexes.map(p=>p.q+','+p.r)).size!==h.hexes.length)throw RangeError('Black hole battlefield requires a single complete gravity field');
 if(!sourceValid)throw RangeError(close?'Close proximity black hole requires gravity towards the bottom edge without an in-board physical source':'Black hole battlefield requires its central physical source');
 if(!close&&hazards.some(x=>x!==h&&(['planet','moon','asteroid'].includes(x.type))&&x.hexes.some(p=>same(p,h.source))))throw RangeError('Remove terrain occupying the black hole source hex');
 if(hazards.some(x=>x!==h&&(x.type==='gravity'||x.modelId==='stellar-black-hole')))throw RangeError('Remove additional gravity wells and legacy black holes before selecting the Black Hole map');
 return h;
}
