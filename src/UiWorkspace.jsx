import React,{createContext,useContext,useState,useEffect} from 'react';

import {DEFAULT_UI,UI_STORAGE_KEY,readUiPreferences} from '../shared/ui-preferences.mjs';
const Workspace=createContext({preferences:DEFAULT_UI,setPreferences:()=>{},preview:null,setPreview:()=>{}});
export function UiWorkspace({children}){
 const [preferences,setPreferences]=useState(()=>(()=>{try{return readUiPreferences(window.localStorage);}catch{return {...DEFAULT_UI};}})());
 const [preview,setPreview]=useState(null);
 useEffect(()=>{try{window.localStorage.setItem(UI_STORAGE_KEY,JSON.stringify(preferences));}catch{}},[preferences]);
 useEffect(()=>{document.documentElement.dataset.uiAnimation=preferences.animation;return()=>{delete document.documentElement.dataset.uiAnimation;};},[preferences.animation]);
 return <Workspace.Provider value={{preferences,setPreferences,preview,setPreview}}>{children}</Workspace.Provider>;
}
export const useUiWorkspace=()=>useContext(Workspace);
export function UiSettings(){
 const {preferences:p,setPreferences}=useUiWorkspace();
 const change=(key,value)=>setPreferences(old=>({...old,[key]:value}));
 return <details className="panel ui-settings"><summary>Display &amp; Animation Settings</summary>
  <div className="ui-settings-grid">
   {Object.entries({preview:'Movement previews',facing:'Facing arrows',travel:'Travel arrows',pivot:'Pivot cues',score:'Movement scores',labels:'Ship labels'}).map(([k,label])=><label className="check-row" key={k}><input type="checkbox" checked={p[k]} onChange={e=>change(k,e.target.checked)}/>{label}</label>)}
   <label>Animation speed<select value={p.animation} onChange={e=>change('animation',e.target.value)}><option value="normal">Normal</option><option value="fast">Fast</option><option value="instant">Instant</option></select></label>
   <label>HUD size<select value={p.hudSize} onChange={e=>change('hudSize',e.target.value)}><option value="compact">Compact</option><option value="normal">Normal</option><option value="large">Large</option></select></label>
   <label>HUD opacity · {p.hudOpacity}%<input type="range" min="60" max="100" value={p.hudOpacity} onChange={e=>change('hudOpacity',Number(e.target.value))}/></label>
  </div><button className="secondary" onClick={()=>setPreferences({...DEFAULT_UI})}>Reset Display Settings</button>
 </details>;
}
