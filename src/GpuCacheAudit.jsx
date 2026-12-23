import React,{useState} from 'react';
import {modelCacheAudit} from './model-loaders.js';
export default function GpuCacheAudit(){
 const [data,setData]=useState(()=>modelCacheAudit());
 return <details onToggle={e=>{if(e.currentTarget.open)setData(modelCacheAudit());}}><summary>Model cache audit</summary><p>Shared decoded model leases, not total GPU allocations. Decoder-specific variants are separate entries.</p><pre style={{whiteSpace:'pre-wrap',maxHeight:'35vh',overflow:'auto'}}>{JSON.stringify(data,null,2)}</pre><button type="button" onClick={()=>setData(modelCacheAudit())}>Refresh cache audit</button><button type="button" onClick={()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(modelCacheAudit(),null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='b5wars-model-cache-audit.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}}>Export cache audit</button></details>;
}
