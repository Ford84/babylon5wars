import React,{useState} from 'react';
import {graphicsCapabilitiesSnapshot} from './graphics-capabilities.mjs';
export default function GraphicsCapabilities(){
 const [data,setData]=useState(()=>graphicsCapabilitiesSnapshot()),[background,setBackground]=useState('Not tested');
 const testBackground=()=>{const image=new Image();image.onload=()=>setBackground('SVG loaded: '+image.naturalWidth+' × '+image.naturalHeight+'; visual correctness not verified');image.onerror=()=>setBackground('SVG failed to load');image.src='/images/b5w-watermark.svg';};
 return <details onToggle={e=>{if(e.currentTarget.open)setData(graphicsCapabilitiesSnapshot());}}><summary>Browser graphics capabilities</summary><pre style={{whiteSpace:'pre-wrap',maxHeight:'35vh',overflow:'auto'}}>{JSON.stringify(data,null,2)}</pre><button type="button" onClick={()=>setData(graphicsCapabilitiesSnapshot())}>Refresh capabilities</button><button type="button" onClick={testBackground}>Test background asset</button><p>{background}</p><button type="button" onClick={()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({capabilities:graphicsCapabilitiesSnapshot(),background},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='b5wars-browser-capabilities.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}}>Export browser audit</button></details>;
}
