import {orbitWorldOffset,DEFAULT_CAMERA_ORBIT,dragCameraOrbit,shipFacingOrbit,zoomMapView,releaseMapFocus} from '../shared/map-camera.mjs';
import React,{createContext,useContext,useEffect,useState,useRef} from 'react';
import {createPortal} from 'react-dom';
export const FullscreenMapNavigation=createContext(null);
// Portal only the presentation controls; camera state and canvas stay in the map.
export function MapTools({children}){
 const fullscreen=useContext(FullscreenMapNavigation);
 return fullscreen?.enabled&&fullscreen.target?createPortal(<div className="battle-hud-map-tools">{children}</div>,fullscreen.target):<div className="battle-map-tools">{children}</div>;
}
export function MapFooter({children}){
 const fullscreen=useContext(FullscreenMapNavigation);
 return fullscreen?.enabled&&fullscreen.target?createPortal(<details className="battle-hud-map-help"><summary>Map Help &amp; Legend</summary>{children}</details>,fullscreen.target):<div className="battle-map-footer">{children}</div>;
}
export function useMapNavigation(selected,rows,allowOrbit=false,ships=[],columns=20,shape,actingId){
 const [view,setView]=useState({zoom:1,focusId:null,panX:0,panZ:0,...DEFAULT_CAMERA_ORBIT});
 const viewRef=useRef(view),autoFocus=useRef(null);
 viewRef.current=view;
 const actingAvailable=!!actingId&&ships.some(s=>s.id===actingId&&!s.withdrawn);
 // Follow the order recipient when it changes. Manual navigation remains
 // available until the next recipient takes orders.
 useEffect(()=>{
  if(actingAvailable){
   if(!autoFocus.current)autoFocus.current={previous:viewRef.current,id:actingId};
   else autoFocus.current.id=actingId;
   setView(v=>({...v,focusId:actingId,zoom:Math.max(4,v.zoom),panX:0,panZ:0}));
  }else if(autoFocus.current){
   const {previous,id}=autoFocus.current;autoFocus.current=null;
   setView(v=>v.focusId===id?previous:v);
  }
 },[actingId,actingAvailable]);
 const zoomBy=factor=>setView(v=>allowOrbit?zoomMapView(v,factor):({...v,zoom:Math.min(12,Math.max(.4,v.zoom*factor))}));
 const releaseFocus=()=>{autoFocus.current=null;setView(v=>releaseMapFocus(v,ships,columns,rows,shape));};
 const focus=id=>{autoFocus.current=null;setView(v=>({...v,zoom:Math.max(4,v.zoom),focusId:id,panX:0,panZ:0}));};
 const pan=(x,z)=>{autoFocus.current=null;setView(v=>{const p=orbitWorldOffset(x,z,allowOrbit?v.yaw:0),step=rows*19/v.zoom*.2;return {...v,panX:v.panX+p.x*step,panZ:v.panZ+p.z*step};});};
 const rotate=allowOrbit?(dx,dy)=>setView(v=>({...v,...dragCameraOrbit(v,dx,dy)})):null;
 const resetViewpoint=allowOrbit?()=>setView(v=>({...v,...DEFAULT_CAMERA_ORBIT})):null;
 const alongShip=allowOrbit?ship=>{autoFocus.current=null;setView(v=>({...v,...shipFacingOrbit(ship.facing),focusId:ship.id,zoom:Math.max(4,v.zoom),panX:0,panZ:0}));}:null;
 return {view,zoomBy,focus,releaseFocus,pan,rotate,resetViewpoint,alongShip,reset:()=>{autoFocus.current=null;setView(v=>({...v,zoom:1,focusId:null,panX:0,panZ:0}));}};
}
export default function MapNavigation({navigation:n,ships,selected,setSelected}){
 const ship=ships.find(s=>s.id===selected&&!s.withdrawn&&Number.isInteger(s.facing)&&!['ballistic-marker','jump-point'].includes(s.kind));
 const fullscreen=useContext(FullscreenMapNavigation);
 useEffect(()=>{
  if(!fullscreen?.enabled||fullscreen.blocked)return;
  const key=e=>{
   if(e.defaultPrevented||e.isComposing||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]'))return;
   if(e.target instanceof Element&&e.target.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="textbox"],[role="combobox"],[role="slider"]'))return;
   const k=e.key.toLowerCase();
   const actions={arrowleft:()=>n.pan(-1,0),a:()=>n.pan(-1,0),arrowright:()=>n.pan(1,0),d:()=>n.pan(1,0),arrowup:()=>n.pan(0,-1),w:()=>n.pan(0,-1),arrowdown:()=>n.pan(0,1),s:()=>n.pan(0,1),'+':()=>n.zoomBy(1.3),'=':()=>n.zoomBy(1.3),'-':()=>n.zoomBy(1/1.3),home:n.reset,...(ship?{f:()=>n.focus(ship.id)}:{}),...(n.rotate?{q:()=>n.rotate(-30,0),e:()=>n.rotate(30,0),pageup:()=>n.rotate(0,20),pagedown:()=>n.rotate(0,-20),r:n.resetViewpoint}:{})};
   if(!Object.hasOwn(actions,k))return;
   e.preventDefault();actions[k]();
  };
  window.addEventListener('keydown',key);
  return()=>window.removeEventListener('keydown',key);
 },[fullscreen,n,ship]);
 const controls=<div className="map3d-controls" role="group" aria-label="Map Navigation" title={fullscreen?.enabled?'Arrows / WASD: pan · + / −: zoom · Home: whole map · F: focus selected ship'+(n.rotate?' · Q/E: orbit · PgUp/PgDn: tilt · R: reset viewpoint':''):undefined}><button type="button" onClick={()=>n.zoomBy(1/1.3)}>− Zoom Out</button><button type="button" onClick={()=>n.zoomBy(1.3)}>+ Zoom In</button><button type="button" onClick={n.reset}>Show Whole Map</button><button type="button" className="secondary" disabled={selected==null&&!n.view.focusId} onClick={()=>{n.releaseFocus();setSelected(null);}}>Unselect Ship</button>{n.view.focusId&&<button type="button" className="secondary" onClick={n.releaseFocus}>Release Focus</button>}{n.resetViewpoint&&<button type="button" className="secondary" onClick={n.resetViewpoint}>Reset Viewpoint</button>}{n.alongShip&&<button type="button" className="secondary" disabled={!ship} onClick={()=>n.alongShip(ship)}>Along Ship Facing</button>}{[['Pan Left',-1,0],['Pan Right',1,0],['Pan Up',0,-1],['Pan Down',0,1]].map(([label,x,z])=><button className="secondary" key={label} type="button" onClick={()=>n.pan(x,z)}>{label}</button>)}</div>;
 return <div className="map-navigation">{controls}<div className="map3d-controls" role="group" aria-label="Find Ships">{ships.filter(s=>!s.withdrawn&&!s.visualOnly).map(s=><button type="button" className="secondary" key={s.id} aria-pressed={n.view.focusId===s.id} onClick={()=>{if(n.view.focusId===s.id){n.releaseFocus();setSelected(null);}else{setSelected(s.id);n.focus(s.id);}}}>Find {s.label}</button>)}</div></div>;
}
