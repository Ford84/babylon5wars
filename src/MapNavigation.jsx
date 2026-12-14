import {orbitWorldOffset,DEFAULT_CAMERA_ORBIT,dragCameraOrbit,shipFacingOrbit,zoomMapView,releaseMapFocus} from '../shared/map-camera.mjs';
import React,{useState} from 'react';
export function useMapNavigation(selected,rows,allowOrbit=false,ships=[],columns=20,shape){
 const [view,setView]=useState({zoom:1,focusId:null,panX:0,panZ:0,...DEFAULT_CAMERA_ORBIT});
 const zoomBy=factor=>setView(v=>allowOrbit?zoomMapView(v,factor):({...v,zoom:Math.min(12,Math.max(.4,v.zoom*factor))}));
 const releaseFocus=()=>setView(v=>releaseMapFocus(v,ships,columns,rows,shape));
 const focus=id=>setView(v=>({...v,zoom:Math.max(4,v.zoom),focusId:id,panX:0,panZ:0}));
 const pan=(x,z)=>setView(v=>{const p=orbitWorldOffset(x,z,allowOrbit?v.yaw:0),step=rows*19/v.zoom*.2;return {...v,panX:v.panX+p.x*step,panZ:v.panZ+p.z*step};});
 const rotate=allowOrbit?(dx,dy)=>setView(v=>({...v,...dragCameraOrbit(v,dx,dy)})):null;
 const resetViewpoint=allowOrbit?()=>setView(v=>({...v,...DEFAULT_CAMERA_ORBIT})):null;
 const alongShip=allowOrbit?ship=>setView(v=>({...v,...shipFacingOrbit(ship.facing),focusId:ship.id,zoom:Math.max(4,v.zoom),panX:0,panZ:0})):null;
 return {view,zoomBy,focus,releaseFocus,pan,rotate,resetViewpoint,alongShip,reset:()=>setView(v=>({...v,zoom:1,focusId:null,panX:0,panZ:0}))};
}
export default function MapNavigation({navigation:n,ships,selected,setSelected}){
 const ship=ships.find(s=>s.id===selected&&!s.withdrawn&&Number.isInteger(s.facing)&&!['ballistic-marker','jump-point'].includes(s.kind));
 return <div className="map-navigation"><div className="map3d-controls" role="group" aria-label="Map Navigation"><button type="button" onClick={()=>n.zoomBy(1/1.3)}>− Zoom Out</button><button type="button" onClick={()=>n.zoomBy(1.3)}>+ Zoom In</button><button type="button" onClick={n.reset}>Show Whole Map</button><button type="button" className="secondary" disabled={selected==null&&!n.view.focusId} onClick={()=>{n.releaseFocus();setSelected(null);}}>Unselect Ship</button>{n.view.focusId&&<button type="button" className="secondary" onClick={n.releaseFocus}>Release Focus</button>}{n.resetViewpoint&&<button type="button" className="secondary" onClick={n.resetViewpoint}>Reset Viewpoint</button>}{n.alongShip&&<button type="button" className="secondary" disabled={!ship} onClick={()=>n.alongShip(ship)}>Along Ship Facing</button>}{[['Pan Left',-1,0],['Pan Right',1,0],['Pan Up',0,-1],['Pan Down',0,1]].map(([label,x,z])=><button className="secondary" key={label} type="button" onClick={()=>n.pan(x,z)}>{label}</button>)}</div><div className="map3d-controls" role="group" aria-label="Find Ships">{ships.filter(s=>!s.withdrawn&&!s.visualOnly).map(s=><button type="button" className="secondary" key={s.id} aria-pressed={n.view.focusId===s.id} onClick={()=>{if(n.view.focusId===s.id){n.releaseFocus();setSelected(null);}else{setSelected(s.id);n.focus(s.id);}}}>Find {s.label}</button>)}</div></div>;
}
