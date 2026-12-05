// Experimental permissive simplification for disconnected, seam-heavy source meshes.
import {MeshoptSimplifier} from 'meshoptimizer-modern';
import {PropertyType} from '@gltf-transform/core';
import {weld,prune} from '@gltf-transform/functions';
await MeshoptSimplifier.ready;
const weightsFor=semantic=>semantic==='NORMAL'?.4:semantic.startsWith('TEXCOORD_')?.7:semantic.startsWith('COLOR_')?.5:semantic==='TANGENT'?.25:null;
export async function simplifySeamMesh(doc,{ratio,error}){
 await doc.transform(weld());
 for(const mesh of doc.getRoot().listMeshes())for(const p of mesh.listPrimitives()){
  const position=p.getAttribute('POSITION'),n=position.getCount(),pos=position.getArray();
  if(!(pos instanceof Float32Array)||position.getElementSize()!==3||p.listTargets().length)throw Error('Non-static float positions need separate review');
  const semantics=p.listSemantics(),attrs=semantics.map(semantic=>({semantic,accessor:p.getAttribute(semantic)}));
  if(semantics.some(s=>s!=='POSITION'&&weightsFor(s)===null))throw Error('Unsupported attribute in seam reconstruction');
  const inputs=attrs.filter(a=>a.semantic!=='POSITION'),weights=inputs.flatMap(a=>Array(a.accessor.getElementSize()).fill(weightsFor(a.semantic)));
  if(!weights.length)throw Error('No attributes to preserve');
  const packed=new Float32Array(n*weights.length);
  for(let i=0;i<n;i++){let j=i*weights.length;for(const a of inputs){const v=a.accessor.getElement(i,[]);for(const x of v)packed[j++]=x;}}
  const indices=p.getIndices()?Uint32Array.from(p.getIndices().getArray()):Uint32Array.from({length:n},(_,i)=>i);
  const target=Math.max(3,Math.floor(indices.length*ratio/3)*3);
  if(target>=indices.length)continue;
  // Preserve six extrema; other seams may collapse when weighted error permits.
  const locks=new Uint8Array(n);
  for(let axis=0;axis<3;axis++){let lo=0,hi=0;for(let i=1;i<n;i++){if(pos[3*i+axis]<pos[3*lo+axis])lo=i;if(pos[3*i+axis]>pos[3*hi+axis])hi=i;}locks[lo]=1;locks[hi]=1;}
  const [simplified,actualError]=MeshoptSimplifier.simplifyWithAttributes(indices,pos,3,packed,weights.length,weights,locks,target,error,['Permissive']);
  if(!Number.isFinite(actualError)||simplified.length===0||simplified.length%3)throw Error('Invalid simplification result');
  if(simplified.length>=indices.length)continue;
  const remap=new Map(),vertices=[],newIndices=new Uint32Array(simplified.length);
  for(let i=0;i<simplified.length;i++){const old=simplified[i];if(!remap.has(old)){remap.set(old,vertices.length);vertices.push(old);}newIndices[i]=remap.get(old);}
  // Compact all original attribute arrays without reprojecting or reassigning UVs.
  for(const {semantic,accessor} of attrs){
   const data=accessor.getArray(),size=accessor.getElementSize(),out=new data.constructor(vertices.length*size);
   for(let i=0;i<vertices.length;i++)out.set(data.subarray(vertices[i]*size,(vertices[i]+1)*size),i*size);
   const next=doc.createAccessor().setType(accessor.getType()).setArray(out).setNormalized(accessor.getNormalized()).setBuffer(accessor.getBuffer());
   p.setAttribute(semantic,next);
  }
  const compact=vertices.length<=65535?Uint16Array.from(newIndices):newIndices;
  p.setIndices(doc.createAccessor().setType('SCALAR').setArray(compact).setBuffer(position.getBuffer()));
 }
 await doc.transform(prune({propertyTypes:[PropertyType.ACCESSOR,PropertyType.BUFFER],keepAttributes:true,keepIndices:true,keepSolidTextures:true,keepLeaves:true}));
}
