import React,{useEffect,useState} from 'react';
import {renderFrequencyAudit} from './render-frequency-audit.mjs';
export default function RenderFrequencyAudit(){
 const [open,setOpen]=useState(false),[data,setData]=useState(null);
 useEffect(()=>{if(!open)return;const refresh=()=>setData(renderFrequencyAudit.snapshot());refresh();const timer=setInterval(refresh,1000);return()=>clearInterval(timer);},[open]);
 return <details onToggle={e=>setOpen(e.currentTarget.open)}><summary>Render frequency audit</summary>{open&&<><p>Measured tactical draw submissions, not displayed FPS. Near-duplicate draws are less than 4 ms apart.</p><pre style={{whiteSpace:'pre-wrap'}}>{data?JSON.stringify(data,null,2):'Collecting measurements…'}</pre><button type="button" onClick={()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='b5wars-render-frequency.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}}>Export render audit</button></>}</details>;
}
