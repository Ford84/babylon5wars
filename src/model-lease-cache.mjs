// Reference-counted asynchronous asset ownership. No idle decoded models are retained.
// A pending zero-owner request can be rejoined; once settled it is disposed unless leased.
export function createAssetLeaseCache(load,dispose){
 const entries=new Map();
 const totals={loads:0,reuses:0,disposals:0,failures:0,peakEntries:0};
 function discard(key,entry){
  if(entry.refs||entry.state==='pending')return;
  if(entries.get(key)===entry)entries.delete(key);
  if(entry.state==='ready'){entry.state='disposed';totals.disposals++;dispose(entry.value);entry.value=null;}
 }
 function acquire(key,input){
  let entry=entries.get(key);
  if(!entry){
   entry={refs:0,state:'pending',value:null};
   entries.set(key,entry);totals.loads++;totals.peakEntries=Math.max(totals.peakEntries,entries.size);
   entry.ready=Promise.resolve().then(()=>load(input)).then(value=>{
    entry.state='ready';entry.value=value;discard(key,entry);return value;
   },error=>{totals.failures++;entry.state='failed';if(entries.get(key)===entry)entries.delete(key);throw error;});
  }else totals.reuses++;
  entry.refs++;
  let active=true;
  return {ready:entry.ready,release(){if(!active)return;active=false;entry.refs--;discard(key,entry);}};
 }
 function stats(){
  return {entries:entries.size,active:[...entries.values()].filter(e=>e.refs>0).length,pending:[...entries.values()].filter(e=>e.state==='pending').length,references:[...entries.values()].reduce((n,e)=>n+e.refs,0),idleReady:[...entries.values()].filter(e=>e.state==='ready'&&!e.refs).length};
 }
 return {acquire,stats,audit:()=>({totals:{...totals},...stats(),assets:[...entries].map(([key,e])=>({key,refs:e.refs,state:e.state}))})};
}
export function disposeModelResources(source){
 const geometries=new Set(),materials=new Set(),textures=new Set(),bitmaps=new Set();
 if(source?.isBufferGeometry)geometries.add(source);
 source?.traverse?.(o=>{
  if(o.geometry)geometries.add(o.geometry);
  for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)materials.add(m);
  if(o.skeleton?.boneTexture)textures.add(o.skeleton.boneTexture);
 });
 const collectTexture=value=>{if(value?.isTexture)textures.add(value);else if(Array.isArray(value))for(const item of value)collectTexture(item);};
 for(const m of materials){for(const value of Object.values(m))collectTexture(value);for(const uniform of Object.values(m.uniforms??{}))collectTexture(uniform?.value);}
 for(const t of textures){const image=t.source?.data??t.image;if(typeof ImageBitmap!=='undefined'&&image instanceof ImageBitmap)bitmaps.add(image);t.dispose();}
 for(const m of materials)m.dispose();
 for(const g of geometries)g.dispose();
 for(const b of bitmaps)b.close();
}
