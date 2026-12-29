import {createHash} from 'node:crypto';
import {customGeometryDraftIssues} from '../shared/custom-geometry-review.mjs';

// Deterministic JSON for parsed ship records. Array order is significant.
export function canonicalGeometryJson(value){
 if(value===null||typeof value==='string'||typeof value==='boolean')return JSON.stringify(value);
 if(typeof value==='number'&&Number.isFinite(value))return JSON.stringify(value);
 if(Array.isArray(value))return '['+value.map(canonicalGeometryJson).join(',')+']';
 if(value&&typeof value==='object')return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonicalGeometryJson(value[k])).join(',')+'}';
 throw new TypeError('Geometry must be JSON data');
}
export function geometryDigest(value){
 return createHash('sha256').update(canonicalGeometryJson(value),'utf8').digest('hex');
}
export const systemGeometryDigest=geometryDigest;
const fields=(ship,keys)=>Object.fromEntries(keys.filter(k=>Object.hasOwn(ship,k)).map(k=>[k,ship[k]]));
export const routingGeometryDigest=ship=>geometryDigest(fields(ship,['hitCharts','hitLocationOverrides']));
export const mountGeometryDigest=ship=>geometryDigest(fields(ship,['weaponMounts']));
export const diagramGeometryDigest=ship=>geometryDigest(fields(ship,['damageDiagram','smallCraftDamageTracks']));
export function customGeometryDigestIssues(ship){
 const issues=customGeometryDraftIssues(ship);
 if(ship?.geometryProvenance===undefined)return issues;
 const digests=ship?.geometryProvenance?.systemDigests;
 for(const [key,calculate] of [['routingDigest',routingGeometryDigest],['diagramDigest',diagramGeometryDigest],...(ship.geometryProvenance.mountDigest===undefined?[]:[['mountDigest',mountGeometryDigest]])]){
  try{if(ship.geometryProvenance[key]!==calculate(ship))
   issues.push({path:'geometryProvenance.'+key,message:'Geometry changed after the digest was recorded'});
  }catch{issues.push({path:'geometryProvenance.'+key,message:'Geometry is not canonical JSON'});}
 }
 for(const s of Array.isArray(ship?.scs?.systems)?ship.scs.systems:[]){
  if(!s||typeof s.id!=='string'||!digests||!Object.hasOwn(digests,s.id))continue;
  try{
   if(digests[s.id]!==systemGeometryDigest(s))
    issues.push({path:'geometryProvenance.systemDigests.'+s.id,message:'System content changed after the digest was recorded'});
  }catch{
   issues.push({path:'geometryProvenance.systemDigests.'+s.id,message:'System is not canonical JSON'});
  }
 }
 return issues;
}
