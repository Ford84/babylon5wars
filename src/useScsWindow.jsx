import {useCallback,useEffect,useRef,useState} from 'react';

// Each pop-out is a view of the parent's authorised battle state, not another
// session or API poller. A ship ID, rather than its label, identifies a window.
export function useScsWindow(scope){
 const [detached,setDetached]=useState([]),[windowError,setWindowError]=useState('');
 const handles=useRef(new Map()),scopeRef=useRef(scope);scopeRef.current=scope;
 const publish=useCallback(()=>setDetached([...handles.current.values()].map(({root,shipId,scope})=>({root,shipId,scope}))),[]);
 const close=useCallback(shipId=>{
  const old=handles.current.get(shipId);if(!old)return;
  handles.current.delete(shipId);old.cleanup?.();
  try{if(!old.popup.closed)old.popup.close();}catch{}
  publish();
 },[publish]);
 const closeAll=useCallback(()=>{
  const entries=[...handles.current.values()];handles.current.clear();
  for(const old of entries){old.cleanup?.();try{if(!old.popup.closed)old.popup.close();}catch{}}
  publish();setWindowError('');
 },[publish]);
 const focus=useCallback(shipId=>{
  const old=handles.current.get(shipId);
  if(!old)return false;
  if(old.scope!==scopeRef.current||old.popup.closed){close(shipId);return false;}
  try{old.popup.focus();return true;}catch{close(shipId);return false;}
 },[close]);
 const open=useCallback((shipId,label)=>{
  setWindowError('');
  if(focus(shipId))return true;
  // Open synchronously from the click to respect browser popup permissions.
  let popup,entry;
  try{
   popup=window.open('','_blank','popup,width=760,height=940,resizable=yes,scrollbars=yes');
   if(!popup)throw new Error('Allow pop-ups for this site to open the live SCS in a separate window.');
   const doc=popup.document;doc.documentElement.lang=document.documentElement.lang||'en';
   doc.title=label+' — Live SCS';
   const base=doc.createElement('base');base.href=document.baseURI;doc.head.appendChild(base);
   for(const source of document.querySelectorAll('link[rel="stylesheet"],style')){
    const copy=doc.importNode(source,true);
    if(source.tagName==='LINK')copy.href=source.href;
    doc.head.appendChild(copy);
   }
   const meta=doc.createElement('meta');meta.name='viewport';meta.content='width=device-width, initial-scale=1';doc.head.appendChild(meta);
   const root=doc.createElement('div');root.className='scs-window-root';doc.body.appendChild(root);
   entry={popup,root,shipId,scope:scopeRef.current};
   const gone=()=>{if(handles.current.get(shipId)!==entry)return;handles.current.delete(shipId);entry.cleanup?.();publish();};
   const escape=e=>{if(e.key==='Escape')close(shipId);};
   popup.addEventListener('pagehide',gone);popup.addEventListener('keydown',escape);
   const timer=window.setInterval(()=>{if(popup.closed)gone();},500);
   entry.cleanup=()=>{window.clearInterval(timer);try{popup.removeEventListener('pagehide',gone);popup.removeEventListener('keydown',escape);}catch{}};
   handles.current.set(shipId,entry);publish();popup.focus();return true;
  }catch(err){
   if(entry&&handles.current.get(shipId)===entry)close(shipId);
   else try{popup?.close();}catch{}
   setWindowError(err.message||'Could not open the SCS window. Check your browser pop-up settings.');return false;
  }
 },[focus,close,publish]);
 useEffect(()=>{for(const [id,entry] of handles.current)if(entry.scope!==scope)close(id);},[scope,close]);
 useEffect(()=>{
  const unload=()=>{const entries=[...handles.current.values()];handles.current.clear();for(const old of entries){old.cleanup?.();try{old.popup.close();}catch{}}};
  window.addEventListener('pagehide',unload);
  return ()=>{window.removeEventListener('pagehide',unload);unload();};
 },[]);
 return {detached:detached.filter(x=>x.scope===scope),open,focus,close,closeAll,windowError,clearError:()=>setWindowError('')};
}
