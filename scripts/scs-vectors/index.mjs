// Build-time assets only. Do not bundle the PDF catalogue with the viewer.
import catalogue from './catalogue.json' with {type:'json'};

function lookup(id){
 if(!Object.hasOwn(catalogue.components,id))throw new RangeError('Unknown SCS vector '+id);
 return catalogue.components[id];
}

export function listVectors(kind){
 return Object.entries(catalogue.components)
  .filter(([,item])=>kind===undefined||item.kind===kind)
  .map(([id,item])=>({id,kind:item.kind,boxes:item.boxes.length,sheet:item.sheet}));
}

// Translation only. Geometry, line weights and source paint order are retained.
// Cell order is top to bottom, left to right, not an assignment of gameplay IDs.
export function placeVector(id,{dx=0,dy=0,layers,boxCount}={}){
 const item=lookup(id);
 if(!Number.isFinite(dx)||!Number.isFinite(dy))throw new TypeError('Invalid SCS offset');
 if(boxCount!==undefined&&boxCount!==item.boxes.length)throw new RangeError('Damage track mismatch for '+id);
 const selected=new Set(layers??Object.keys(item.bounds));
 if(!selected.size||[...selected].some(k=>!Object.hasOwn(item.bounds,k)))throw new RangeError('Unknown or empty SCS layer');
 const translate=rect=>rect.map((v,i)=>+(v+(i%2?dy:dx)).toFixed(4));
 const bounds=Object.fromEntries([...selected].map(k=>[k,translate(item.bounds[k])]));
 const boxes=selected.has('cells')?item.boxes.map(translate):[];
 boxes.sort((a,b)=>Math.abs(a[1]-b[1])<0.02?a[0]-b[0]:a[1]-b[1]);
 const paths=item.layers.filter(([k])=>selected.has(k)).map(([,path])=>path).join('');
 const svg='<g data-scs-vector="'+id+'" transform="translate('+dx+' '+dy+')">'+paths+'</g>';
 return {source:{...catalogue.sources[item.sheet]},bounds,boxes,svg};
}
