// Source-sheet encoding for the importer. The runtime decoder is the authority
// for checking that a compact representation preserves every source field.
import {isDeepStrictEqual} from 'node:util';
import {resolveComponentType} from './scs-component-types.mjs';
import {compactGridCells,expandCompactSystem,expandCompactSystems} from './compact-scs.mjs';

const reserved=new Set(['id','kind','section','armour','boxes','rows','damageBoxes','typeId','grid']);
const round=n=>Math.round(n*1e6)/1e6;

export function encodeCompactSystem(system){
 const {id,kind,section,armour,boxes,rows,damageBoxes}=system;
 const typeId=kind==='weapon'?'weapon:'+system.weaponCardId:kind;
 let resolved;
 try{resolved=resolveComponentType(typeId);}catch{
  throw Error('Unregistered component type '+typeId+' on '+id+'; register the type before importing');
 }
 const {definition,artwork,criticalProfile,weaponRecord}=resolved;
 if((definition.artworkId&&!artwork)||!criticalProfile||(definition.weaponRecordId&&!weaponRecord))
  throw Error('Incomplete catalogue references for '+typeId+' on '+id);
 if(definition.family!==kind)throw Error('Component family differs on '+id);
 if(!Array.isArray(damageBoxes)||!damageBoxes.length||boxes!==damageBoxes.length||
    !Array.isArray(rows)||rows.reduce((a,b)=>a+b,0)!==boxes)
  throw Error('Invalid source damage grid on '+id);
 const ids=damageBoxes.map(c=>c.id),rects=damageBoxes.map(c=>c.rect);
 const grid={rows:[...rows]};
 if(ids.some((v,i)=>v!==id+':'+(i+1)))grid.ids=ids;
 const cellProperties={};
 damageBoxes.forEach((cell,i)=>{
  const extra=Object.fromEntries(Object.entries(cell).filter(([k])=>k!=='id'&&k!=='rect'));
  if(Object.keys(extra).length)cellProperties[i]=extra;
 });
 if(Object.keys(cellProperties).length)grid.cellProperties=cellProperties;
 const x=Math.min(...rects.map(r=>r[0])),y=Math.min(...rects.map(r=>r[1]));
 const w=rects[0][2]-rects[0][0],h=rects[0][3]-rects[0][1];
 const regular={...grid,origin:[x,y]};
 const size=[round(w),round(h)];
 if(!isDeepStrictEqual(size,[6.75,6.75]))regular.size=size;
 let gx=0,offset=0;
 for(const n of rows){
  if(n>1){gx=round(rects[offset+1][0]-rects[offset][0]-w);break;}
  offset+=n;
 }
 const gy=rows.length>1?round(rects[rows[0]][1]-rects[0][1]-h):0;
 if(gx||gy)regular.gap=[gx,gy];
 let encodedGrid;
 try{if(isDeepStrictEqual(compactGridCells(id,regular),damageBoxes))encodedGrid=regular;}catch{}
 // Irregular source cells retain their exact rectangles and identifiers.
 encodedGrid??={...grid,rects};
 const item={id,typeId,section,armour,grid:encodedGrid};
 const properties=Object.fromEntries(Object.entries(system).filter(([k])=>
  !reserved.has(k)&&!(kind==='weapon'&&k==='weaponCardId')));
 if(Object.keys(properties).length)item.properties=properties;
 if(!isDeepStrictEqual(expandCompactSystem(item),system))
  throw Error('Source component cannot be compacted without loss: '+id);
 return item;
}

export function encodeCompactSCS(scs){
 if(!scs||Object.hasOwn(scs,'compactSystems')||!Array.isArray(scs.systems)||!scs.systems.length)
  throw Error('Expected expanded source SCS systems');
 const {systems,...rest}=scs;
 const compactSystems=systems.map(encodeCompactSystem);
 if(!isDeepStrictEqual(expandCompactSystems(compactSystems),systems))
  throw Error('Source SCS cannot be compacted without loss');
 return {...rest,compactSystems};
}
