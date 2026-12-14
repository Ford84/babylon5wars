import {boardContains,boardCentre,boardCorners} from './battle-setup.mjs';
export const hexWorld=(q,r)=>({x:Math.sqrt(3)*12*(q+r/2),z:18*r});
export const MAP_ZOOM_LIMITS=Object.freeze({min:.05,max:120});
export function zoomMapView(view,factor){return {...view,zoom:Math.min(MAP_ZOOM_LIMITS.max,Math.max(MAP_ZOOM_LIMITS.min,view.zoom*factor))};}
export function releaseMapFocus(view,ships,columns,rows,shape){
 const target=mapCameraTarget(view,ships,columns,rows,shape),base=mapCameraTarget({...view,focusId:null,panX:0,panZ:0},ships,columns,rows,shape);
 return {...view,focusId:null,panX:target.x-base.x,panZ:target.z-base.z};
}
export function mapCameraTarget(view,ships,columns,rows,shape){
 const map={columns,rows,shape},ship=ships.find(s=>s.id===view.focusId&&!s.withdrawn&&boardContains(map,s));
 const point=ship??boardCentre(map),p=hexWorld(point.q,point.r);
 return {x:p.x+view.panX,z:p.z+view.panZ};
}

// Presentation only: align the long (r) axis horizontally by rotating
// the world plane -60 degrees. Never rotate axial coordinates or rules.
export const LANDSCAPE_ANGLE=-60;
const cos=.5,sin=Math.sqrt(3)/2;
export const landscapePoint=(x,z)=>({x:cos*x+sin*z,z:-sin*x+cos*z});
export const landscapeWorldOffset=(x,z)=>({x:cos*x-sin*z,z:sin*x+cos*z});
// Frame the actual legal hexes rather than assuming an axial parallelogram.
export function landscapeBoardFrame(map){
 const corners=boardCorners(map).map(({q,r})=>{const p=hexWorld(q,r);return landscapePoint(p.x,p.z);});
 const minX=Math.min(...corners.map(p=>p.x)),maxX=Math.max(...corners.map(p=>p.x));
 const minZ=Math.min(...corners.map(p=>p.z)),maxZ=Math.max(...corners.map(p=>p.z));
 return {minX,maxX,minZ,maxZ,width:maxX-minX,depth:maxZ-minZ};
}
export function landscapeMapExtents(columns,rows,padding=72,shape){
 const frame=landscapeBoardFrame({columns,rows,shape});
 return {width:frame.width+padding,depth:frame.depth+padding};
}
export function landscapeCameraScale(columns,rows,aspect,zoom=1,shape){
 const {width,depth}=landscapeMapExtents(columns,rows,72,shape);
 return Math.max(width/Math.max(.01,aspect),depth*2/Math.sqrt(5)+24)/zoom;
}
export function landscapeMapBounds(columns,rows,aspect=16/9,shape){
 const {width,depth}=landscapeMapExtents(columns,rows,72,shape);
 const height=Math.max(depth,width/aspect);
 return {width:height*aspect,height};
}

export const DEFAULT_CAMERA_ORBIT=Object.freeze({yaw:0,elevation:Math.atan2(2,1)*180/Math.PI});
const radians=degrees=>degrees*Math.PI/180;
export function dragCameraOrbit(orbit,dx,dy){
 const yaw=((orbit.yaw-dx*.35+180)%360+360)%360-180;
 return {yaw,elevation:Math.min(88,Math.max(0,orbit.elevation+dy*.3))};
}
// Pan in camera-relative screen axes, not in stored axial coordinates.
export function orbitWorldOffset(x,z,yaw=0){
 const a=radians(yaw),c=Math.cos(a),s=Math.sin(a);
 return landscapeWorldOffset(c*x+s*z,-s*x+c*z);
}
export function orbitCameraScale(columns,rows,aspect,zoom=1,orbit=DEFAULT_CAMERA_ORBIT,shape){
 const a=radians(orbit.yaw),c=Math.cos(a),s=Math.sin(a),tilt=Math.sin(radians(orbit.elevation));
 const map={columns,rows,shape},c0=boardCentre(map),centre=hexWorld(c0.q,c0.r);
 let x=0,z=0;
 for(const {q,r} of boardCorners(map)){
  const p=hexWorld(q,r),v=landscapePoint(p.x-centre.x,p.z-centre.z);
  x=Math.max(x,Math.abs(c*v.x-s*v.z));z=Math.max(z,Math.abs(s*v.x+c*v.z));
 }
 return Math.max((2*x+72)/Math.max(.01,aspect),(2*z+72)*tilt+24)/zoom;
}
// At zero elevation look along the ship plane, not through the grid.
export const cameraTargetHeight=orbit=>3*Math.max(0,1-orbit.elevation/15);
export function orbitCameraPosition(centre,scale,orbit=DEFAULT_CAMERA_ORBIT,minRadius=0){
 const a=radians(orbit.elevation),radius=Math.max(minRadius,scale*Math.hypot(1.3,.65)),offset=orbitWorldOffset(0,radius*Math.cos(a),orbit.yaw);
 return {x:centre.x+offset.x,y:cameraTargetHeight(orbit)+radius*Math.sin(a),z:centre.z+offset.z};
}
export const shipFacingOrbit=facing=>({yaw:((30-60*facing+180)%360+360)%360-180,elevation:0});
