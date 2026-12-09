// Normal wheel events belong to the page. Shift is an explicit request
// to zoom this viewport; macOS/Chrome may report it as horizontal delta.
export function viewerWheelFactor(event){
 if(!event.shiftKey||event.ctrlKey||event.metaKey||event.altKey)return null;
 const delta=event.deltaY||event.deltaX;
 return Number.isFinite(delta)&&delta!==0?(delta<0?1.15:1/1.15):null;
}
// Capture before OrbitControls' own wheel listener. Stopping its listener
// does not cancel the browser's native scrolling. Keep pinch/drag controls.
export function installViewerWheel(canvas,zoom,{blockNativeWheel=false,isActive=()=>true}={}){
 const onWheel=event=>{
  if(blockNativeWheel)event.stopImmediatePropagation();
  if(!isActive())return;
  const factor=viewerWheelFactor(event);
  if(factor===null||!event.cancelable)return;
  event.preventDefault();
  zoom(factor);
 };
 canvas.addEventListener('wheel',onWheel,{capture:true,passive:false});
 return ()=>canvas.removeEventListener('wheel',onWheel,{capture:true});
}
