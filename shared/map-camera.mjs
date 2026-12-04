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
