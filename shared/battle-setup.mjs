export const MAP_PRESETS = Object.freeze({
  tirrith_system: Object.freeze({columns:140,rows:80,shape:'rectangular',label:'Tirrith System (140 × 80)'}),
  standard: Object.freeze({columns: 20, rows: 32, label: 'Standard tactical sheet (20 × 32)'}),
  outer: Object.freeze({columns: 40, rows: 64, label: 'Outer Sphere (40 × 64)'}),
  inner: Object.freeze({columns: 80, rows: 128, label: 'Inner Sphere (80 × 128)'}),
  'standard-rect': Object.freeze({columns:20,rows:32,shape:'rectangular',label:'Standard rectangular (20 × 32)'}),
  'outer-rect': Object.freeze({columns:40,rows:64,shape:'rectangular',label:'Outer Sphere rectangular (40 × 64)'}),
  'inner-rect': Object.freeze({columns:80,rows:128,shape:'rectangular',label:'Inner Sphere rectangular (80 × 128)'}),
});

export const DEFAULT_MAP_PRESET = 'standard';

export function isMapPreset(value) {
  return Object.hasOwn(MAP_PRESETS, value);
}

// The rectangular map is a staggered strip of the same axial hex lattice.
// Each q strip contains exactly rows hexes. Existing presets keep r=0..rows-1.
// The shift changes the boundary, never neighbour vectors or distance maths.
export function boardRowStart(map,q){
 return map.shape==='rectangular'?Math.floor((map.columns-1)/2)-Math.floor(q/2):0;
}
export function boardHexAt(map,q,index){return {q,r:boardRowStart(map,q)+index};}
export function boardContains(map,point){
 if(!map||!point||!Number.isInteger(point.q)||!Number.isInteger(point.r)||point.q<0||point.q>=map.columns)return false;
 const index=point.r-boardRowStart(map,point.q);
 return index>=0&&index<map.rows;
}
export function* boardHexes(map){
 for(let q=0;q<map.columns;q++)for(let index=0;index<map.rows;index++)yield boardHexAt(map,q,index);
}
export function boardCentre(map){
 return {q:(map.columns-1)/2,r:(map.rows-1)/2+(boardRowStart(map,0)+boardRowStart(map,map.columns-1))/2};
}
export function boardCorners(map){
 return [...new Set([0,Math.min(1,map.columns-1),Math.max(0,map.columns-2),map.columns-1])].flatMap(q=>[boardHexAt(map,q,0),boardHexAt(map,q,map.rows-1)]);
}
