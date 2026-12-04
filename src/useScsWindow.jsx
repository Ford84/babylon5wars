import {useCallback,useEffect,useRef,useState} from 'react';

// The pop-out is another view of the parent's authorised battle state.
// No session token, new API polling loop or private state is sent elsewhere.
export function useScsWindow(scope){
 const [detached,setDetached]=useState(null),[windowError,setWindowError]=useState('');
 const handle=useRef(null),scopeRef=useRef(scope);scopeRef.current=scope;
 const close=useCallback(()=>{
  const old=handle.current;handle.current=null;
  if(old){old.cleanup?.();try{if(!old.popup.closed)old.popup.close();}catch{}}
  setDetached(null);setWindowError('');
 },[]);
 const open=useCallback((shipId,label)=>{
  setWindowError('');
  let old=handle.current;
  if(old&&old.scope===scopeRef.current&&!old.popup.closed){
   try{old.popup.document.title=label+' — Live SCS';old.popup.focus();setDetached({root:old.root,shipId,scope:old.scope});return true;}catch{close();old=null;}
  }else if(old)close();
  // Must execute synchronously inside the user's click to avoid popup blockers.
  let popup;
  try{
   popup=window.open('','_blank','popup,width=760,height=940,resizable=yes,scrollbars=yes');
   if(!popup)throw new Error('Allow pop-ups for this site to open the live SCS in a separate window.');
   const doc=popup.document;
   doc.documentElement.lang=document.documentElement.lang||'en';
   doc.title=label+' — Live SCS';
   const base=doc.createElement('base');base.href=document.baseURI;doc.head.appendChild(base);
   // Clone stylesheet declarations only, never scripts, storage or the game DOM.
   for(const source of document.querySelectorAll('link[rel="stylesheet"],style')){
    const copy=doc.importNode(source,true);
    if(source.tagName==='LINK')copy.href=source.href;
    doc.head.appendChild(copy);
   }
   const meta=doc.createElement('meta');meta.name='viewport';meta.content='width=device-width, initial-scale=1';doc.head.appendChild(meta);
   const root=doc.createElement('div');root.className='scs-window-root';doc.body.appendChild(root);
   const entry={popup,root,scope:scopeRef.current};
   const gone=()=>{if(handle.current!==entry)return;handle.current=null;entry.cleanup();setDetached(null);};
   const escape=e=>{if(e.key==='Escape')close();};
   popup.addEventListener('pagehide',gone);popup.addEventListener('keydown',escape);
   const timer=window.setInterval(()=>{if(popup.closed)gone();},500);
   entry.cleanup=()=>{window.clearInterval(timer);try{popup.removeEventListener('pagehide',gone);popup.removeEventListener('keydown',escape);}catch{}};
   handle.current=entry;setDetached({root,shipId,scope:entry.scope});popup.focus();return true;
  }catch(err){
   try{popup?.close();}catch{}
   setWindowError(err.message||'Could not open the SCS window. Check your browser pop-up settings.');return false;
  }
 },[close]);
 useEffect(()=>{if(handle.current&&handle.current.scope!==scope)close();},[scope,close]);
 useEffect(()=>{
  const unload=()=>{const old=handle.current;handle.current=null;if(old){old.cleanup?.();try{old.popup.close();}catch{}}};
  window.addEventListener('pagehide',unload);
  return ()=>{window.removeEventListener('pagehide',unload);unload();};
 },[]);
 return {detached:detached?.scope===scope?detached:null,open,close,windowError,clearError:()=>setWindowError('')};
}
