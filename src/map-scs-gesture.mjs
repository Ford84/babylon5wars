// Evaluate on release, never while the user is dragging the camera.
export function isMapLongPress(press,x,y,now){
 return !!press&&press.pointerType==='touch'&&!press.moved&&now-press.startedAt>=500&&Math.hypot(x-press.startX,y-press.startY)<5;
}
