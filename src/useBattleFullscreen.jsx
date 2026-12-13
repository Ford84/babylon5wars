import {useCallback,useEffect,useRef,useState} from 'react';
// The viewport fallback works on browsers without element fullscreen.
export function useBattleFullscreen(available,gameId,dialogOpen){
 const root=useRef(null),native=useRef(false),wanted=useRef(false),[enabled,setEnabled]=useState(false);
 const exit=useCallback(()=>{wanted.current=false;setEnabled(false);if(root.current&&document.fullscreenElement===root.current)document.exitFullscreen?.().catch(()=>{});},[]);
 const toggle=()=>{
  if(wanted.current){exit();return;}
  if(!available)return;
  wanted.current=true;setEnabled(true);
  try{const result=root.current?.requestFullscreen?.();result?.then(()=>{if(!wanted.current&&document.fullscreenElement===root.current)document.exitFullscreen?.().catch(()=>{});}).catch(()=>{});}catch{/* CSS fallback remains active. */}
 };
 useEffect(()=>{const change=()=>{if(root.current&&document.fullscreenElement===root.current){native.current=true;if(!wanted.current)document.exitFullscreen?.().catch(()=>{});}else if(native.current){native.current=false;wanted.current=false;setEnabled(false);}};document.addEventListener('fullscreenchange',change);return()=>document.removeEventListener('fullscreenchange',change);},[]);
 useEffect(()=>{if(!available)exit();},[available,exit]);
 useEffect(()=>()=>exit(),[gameId,exit]);
 useEffect(()=>{if(!enabled)return;const key=e=>{if(e.key==='Escape'&&!e.defaultPrevented&&!dialogOpen&&!document.fullscreenElement&&!document.querySelector('dialog:modal')){e.preventDefault();exit();}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[enabled,dialogOpen,exit]);
 return {root,fullscreen:available&&enabled,toggle,exit};
}
