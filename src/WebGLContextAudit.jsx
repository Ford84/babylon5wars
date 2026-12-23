import React,{useState} from 'react';
import {webglContextAudit} from './webgl-context-audit.mjs';
export default function WebGLContextAudit(){
 const [data,setData]=useState(()=>webglContextAudit.snapshot());
 return <details onToggle={e=>{if(e.currentTarget.open)setData(webglContextAudit.snapshot());}}><summary>WebGL context audit</summary><p>Application-owned tactical and preview renderers (not browser-wide contexts).</p><p>Active: {data.active.length} · Peak: {data.totals.peak} · Created: {data.totals.created} · Disposed: {data.totals.disposed} · Lost: {data.totals.lost} · Failed: {data.totals.failed}</p><button type="button" onClick={()=>setData(webglContextAudit.snapshot())}>Refresh context audit</button><button type="button" onClick={()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(webglContextAudit.snapshot(),null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='b5wars-webgl-context-audit.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}}>Export context audit</button></details>;
}
