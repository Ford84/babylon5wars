export const hexWorld=(q,r)=>({x:Math.sqrt(3)*12*(q+r/2),z:18*r});
export function mapCameraTarget(view,ships,columns,rows){
 const ship=ships.find(s=>s.id===view.focusId&&Number.isInteger(s.q)&&Number.isInteger(s.r)&&s.q>=0&&s.q<columns&&s.r>=0&&s.r<rows);
 const p=ship?hexWorld(ship.q,ship.r):hexWorld((columns-1)/2,(rows-1)/2);
 return {x:p.x+view.panX,z:p.z+view.panZ};
}

// Presentation only: align the long (r) axis horizontally by rotating
// the world plane -60 degrees. Never rotate axial coordinates or rules.
export const LANDSCAPE_ANGLE=-60;
const cos=.5,sin=Math.sqrt(3)/2;
export const landscapePoint=(x,z)=>({x:cos*x+sin*z,z:-sin*x+cos*z});
export const landscapeWorldOffset=(x,z)=>({x:cos*x-sin*z,z:sin*x+cos*z});
export function landscapeMapExtents(columns,rows,padding=72){
 const corner=landscapePoint(...Object.values(hexWorld(columns-1,rows-1)));
 return {width:corner.x+padding,depth:18*(columns-1)+padding};
}
export function landscapeCameraScale(columns,rows,aspect,zoom=1){
 const {width,depth}=landscapeMapExtents(columns,rows);
 return Math.max(width/Math.max(.01,aspect),depth*2/Math.sqrt(5)+24)/zoom;
}
export function landscapeMapBounds(columns,rows,aspect=16/9){
 const {width,depth}=landscapeMapExtents(columns,rows);
 const height=Math.max(depth,width/aspect);
 return {width:height*aspect,height};
}

export const DEFAULT_CAMERA_ORBIT=Object.freeze({yaw:0,elevation:Math.atan2(2,1)*180/Math.PI});
const radians=degrees=>degrees*Math.PI/180;
export function dragCameraOrbit(orbit,dx,dy){
 const yaw=((orbit.yaw-dx*.35+180)%360+360)%360-180;
 return {yaw,elevation:Math.min(88,Math.max(15,orbit.elevation+dy*.3))};
}
// Pan in camera-relative screen axes, not in stored axial coordinates.
export function orbitWorldOffset(x,z,yaw=0){
 const a=radians(yaw),c=Math.cos(a),s=Math.sin(a);
 return landscapeWorldOffset(c*x+s*z,-s*x+c*z);
}
export function orbitCameraScale(columns,rows,aspect,zoom=1,orbit=DEFAULT_CAMERA_ORBIT){
 const a=radians(orbit.yaw),c=Math.cos(a),s=Math.sin(a),tilt=Math.sin(radians(orbit.elevation));
 const centre=hexWorld((columns-1)/2,(rows-1)/2);
 let x=0,z=0;
 for(const q of [0,columns-1])for(const r of [0,rows-1]){
  const p=hexWorld(q,r),v=landscapePoint(p.x-centre.x,p.z-centre.z);
  x=Math.max(x,Math.abs(c*v.x-s*v.z));z=Math.max(z,Math.abs(s*v.x+c*v.z));
 }
 return Math.max((2*x+72)/Math.max(.01,aspect),(2*z+72)*tilt+24)/zoom;
}
export function orbitCameraPosition(centre,scale,orbit=DEFAULT_CAMERA_ORBIT){
 const a=radians(orbit.elevation),radius=scale*Math.hypot(1.3,.65),offset=orbitWorldOffset(0,radius*Math.cos(a),orbit.yaw);
 return {x:centre.x+offset.x,y:radius*Math.sin(a),z:centre.z+offset.z};
}
