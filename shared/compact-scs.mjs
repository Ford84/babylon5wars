// Expand compact sheet metadata into the existing SCS system shape.
import {componentType} from './scs-type-definitions.mjs';

const reserved=new Set(['id','kind','section','armour','boxes','rows','damageBoxes','typeId','grid']);
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
function text(v,name){
  if(typeof v!=='string'||!v||/[\x00-\x1f]/.test(v))throw new RangeError('Invalid '+name);
  return v;
}
function number(v,name,positive=false,quantized=false){
  if(typeof v!=='number'||!Number.isFinite(v)||Math.abs(v)>1e6||
    (positive&&v<=0)||(quantized&&Math.abs(v*1000000-Math.round(v*1000000))>1e-7))
    throw new RangeError('Invalid '+name);
  return v;
}
function pair(v,name,positive=false){
  if(!Array.isArray(v)||v.length!==2)throw new RangeError('Invalid '+name);
  return v.map(n=>number(n,name,positive,true));
}
export function compactGridCells(id,grid){
  text(id,'system ID');
  if(!object(grid)||Object.keys(grid).some(k=>!['rows','origin','size','gap','ids','rects','cellProperties'].includes(k)))
    throw new RangeError('Invalid grid');
  const rows=grid.rows;
  if(!Array.isArray(rows)||!rows.length||rows.some(n=>!Number.isInteger(n)||n<1))
    throw new RangeError('Invalid grid rows');
  const count=rows.reduce((a,b)=>a+b,0);
  if(count>4096)throw new RangeError('Invalid grid rows');
  const ids=Object.hasOwn(grid,'ids')?grid.ids:Array.from({length:count},(_,i)=>id+':'+(i+1));
  if(!Array.isArray(ids)||ids.length!==count||new Set(ids).size!==count)throw new RangeError('Invalid grid IDs');
  ids.forEach(i=>text(i,'damage ID'));
  let rects;
  if(Object.hasOwn(grid,'rects')){
    if(Object.keys(grid).some(k=>!['rows','ids','rects','cellProperties'].includes(k)))
      throw new RangeError('Explicit rectangles cannot be combined with grid dimensions');
    rects=grid.rects;
    if(!Array.isArray(rects)||rects.length!==count)throw new RangeError('Invalid grid rectangles');
    for(const r of rects){
      if(!Array.isArray(r)||r.length!==4)throw new RangeError('Invalid damage rectangle');
      r.forEach(v=>number(v,'damage rectangle'));
      if(r[2]<=r[0]||r[3]<=r[1])throw new RangeError('Invalid damage rectangle dimensions');
    }
  }else{
    const [x,y]=pair(grid.origin,'grid origin');
    const [w,h]=pair(Object.hasOwn(grid,'size')?grid.size:[6.75,6.75],'cell size',true);
    const [gx,gy]=pair(Object.hasOwn(grid,'gap')?grid.gap:[0,0],'cell gap');
    if(gx<0||gy<0)throw new RangeError('Negative cell gap');
    const max=Math.max(...rows),widest=max*w+(max-1)*gx;
    const round=v=>Math.round(v*1e6)/1e6;
    rects=[];
    rows.forEach((n,row)=>{
      const left=x+(widest-(n*w+(n-1)*gx))/2;
      for(let col=0;col<n;col++){
        const a=left+col*(w+gx),b=y+row*(h+gy);
        rects.push([a,b,a+w,b+h].map(round));
      }
    });
  }
  const extras=Object.hasOwn(grid,'cellProperties')?grid.cellProperties:{};
  if(!object(extras)||Object.entries(extras).some(([i,p])=>
    !/^(0|[1-9][0-9]*)$/.test(i)||Number(i)>=count||!object(p)||
    Object.keys(p).some(k=>k==='id'||k==='rect')))throw new RangeError('Invalid cell properties');
  return ids.map((cellId,i)=>({id:cellId,rect:[...rects[i]],...structuredClone(extras[i]??{})}));
}

function describeCompactSystem(item){
  if(!object(item)||Object.keys(item).some(k=>!['id','typeId','section','armour','grid','properties'].includes(k)))
    throw new RangeError('Invalid compact system');
  const id=text(item.id,'system ID'),typeId=text(item.typeId,'type ID');
  const d=componentType(typeId),section=text(item.section,'section'),armour=item.armour;
  if(!Number.isInteger(armour)||armour<0)throw new RangeError('Invalid armour');
  const props=Object.hasOwn(item,'properties')?item.properties:{};
  if(!object(props)||Object.keys(props).some(k=>reserved.has(k)))throw new RangeError('Invalid system properties');
  const rows=item.grid?.rows;
  if(!Array.isArray(rows)||!rows.length||rows.some(n=>!Number.isInteger(n)||n<1)||
    rows.reduce((a,b)=>a+b,0)>4096)throw new RangeError('Invalid grid rows');
  if(d.weaponRecordId&&Object.hasOwn(props,'weaponCardId')&&props.weaponCardId!==d.weaponRecordId)
    throw new RangeError('Weapon card differs from component type');
  return {...structuredClone(props),id,kind:d.family,section,armour,
    boxes:rows.reduce((a,b)=>a+b,0),rows:[...rows],
    ...(d.weaponRecordId?{weaponCardId:d.weaponRecordId}:{})};
}

export function expandCompactSystem(item){
  const descriptor=describeCompactSystem(item);
  const {id,kind,section,armour,boxes,rows}=descriptor;
  const cells=compactGridCells(id,item.grid);
  const system={...structuredClone(item.properties??{}),id,kind,section,armour,boxes,rows,damageBoxes:cells};
  const weaponId=componentType(item.typeId).weaponRecordId;
  if(weaponId)system.weaponCardId=weaponId;
  return system;
}

export function expandCompactSystems(items){
  if(!Array.isArray(items)||!items.length)throw new RangeError('Compact systems must be a nonempty list');
  const systems=new Set(),cells=new Set();
  return items.map(item=>{
    const s=expandCompactSystem(item);
    if(systems.has(s.id)||s.damageBoxes.some(c=>cells.has(c.id)))throw new RangeError('Duplicate system or damage ID: '+s.id);
    systems.add(s.id);s.damageBoxes.forEach(c=>cells.add(c.id));
    return s;
  });
}

// The compact records belong to the sheet. Keep them out of serialised battle
// state and expand the drawing only when a consumer actually needs its cells.
const compactSheets=new WeakMap();
const mappedCompactSheets=new WeakMap();
function freezeDescriptor(value){
 if(value&&typeof value==='object'&&!Object.isFrozen(value)){
  Object.values(value).forEach(freezeDescriptor);
  Object.freeze(value);
 }
 return value;
}
export function compactSheetExpanded(scs){
 const mapped=mappedCompactSheets.get(scs);
 if(mapped)return mapped.systems!==null;
 const entry=compactSheets.get(scs);
 return entry?entry.systems!==null:null;
}

export function scsSystemDescriptors(scs){
 const mapped=mappedCompactSheets.get(scs);
 if(mapped)return scsSystemDescriptors(mapped.source);
 const entry=compactSheets.get(scs);
 if(!entry)return scs?.systems??[];
 if(!entry.descriptors)entry.descriptors=freezeDescriptor(entry.items.map(describeCompactSystem));
 return entry.descriptors;
}

// Apply presentation geometry only when a drawing consumer requests it.
// Installation descriptors and battle allocation retain the original records.
export function mapCompactSheetGeometry(scs,mapSystem){
 if(!compactSheets.has(scs))return null;
 const sheet=Object.fromEntries(Object.entries(Object.getOwnPropertyDescriptors(scs))
  .filter(([key])=>key!=='systems').map(([key,descriptor])=>[key,descriptor.value]));
 const entry={source:scs,systems:null};
 Object.defineProperty(sheet,'systems',{enumerable:true,configurable:false,get(){
  return entry.systems??=freezeDescriptor(scs.systems.map(mapSystem));
 }});
 mappedCompactSheets.set(sheet,entry);
 return sheet;
}

export function expandCompactHull(hull){
  if(!object(hull?.scs)||!Object.hasOwn(hull.scs,'compactSystems'))return hull;
  if(Object.hasOwn(hull.scs,'systems'))throw new RangeError('Choose systems or compactSystems');
  const {compactSystems,...scs}=hull.scs;
  if(!Array.isArray(compactSystems)||!compactSystems.length)throw new RangeError('Compact systems must be a nonempty list');
  // Snapshot input so later changes to the caller's data cannot change the sheet.
  const entry={items:structuredClone(compactSystems),systems:null,descriptors:null};
  const ids=new Set();
  for(const item of entry.items){
   const {id}=describeCompactSystem(item);
   if(ids.has(id))throw new RangeError('Duplicate system or damage ID: '+id);
   ids.add(id);
  }
  const sheet={...scs};
  Object.defineProperty(sheet,'systems',{enumerable:true,configurable:false,get(){
   return entry.systems??=freezeDescriptor(expandCompactSystems(entry.items));
  }});
  compactSheets.set(sheet,entry);
  return {...hull,scs:sheet};
}
