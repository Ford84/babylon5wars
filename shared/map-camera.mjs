export const hexWorld=(q,r)=>({x:Math.sqrt(3)*12*(q+r/2),z:18*r});
export function mapCameraTarget(view,ships,columns,rows){
 const ship=ships.find(s=>s.id===view.focusId&&Number.isInteger(s.q)&&Number.isInteger(s.r)&&s.q>=0&&s.q<columns&&s.r>=0&&s.r<rows);
 const p=ship?hexWorld(ship.q,ship.r):hexWorld((columns-1)/2,(rows-1)/2);
 return {x:p.x+view.panX,z:p.z+view.panZ};
}

// Orthographic landscape fit. Camera tilts along Z only (Y:Z = 2:1), so
// horizontal hex distances are unchanged and the depth projection is 2/√5.
export function landscapeCameraScale(columns,rows,aspect,zoom=1){
 const width=Math.sqrt(3)*12*(columns-1+(rows-1)/2)+72;
 const depth=18*(rows-1)+72;
 const projectedDepth=depth*2/Math.sqrt(5)+24;
 return Math.max(width/Math.max(.01,aspect),projectedDepth)/zoom;
}

export function landscapeMapBounds(columns,rows,aspect=16/9){
 const width=Math.sqrt(3)*12*(columns-1+(rows-1)/2)+72,depth=18*(rows-1)+72;
 const height=Math.max(depth,width/aspect);
 return {width:height*aspect,height};
}
