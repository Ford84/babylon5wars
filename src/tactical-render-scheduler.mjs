// One pending frame per tactical renderer. Scene updates remain synchronous;
// only the GPU draw is deferred. Requests during a draw schedule the next frame.
export function createTacticalRenderScheduler({draw,requestFrame,cancelFrame,canRender=()=>true,onBlocked=()=>{},onCoalesced=()=>{}}){
 let pending=null,retired=false;
 function request(){
  if(retired||!canRender()){onBlocked();return false;}
  if(pending!==null){onCoalesced();return false;}
  pending=requestFrame(()=>{pending=null;if(retired||!canRender()){onBlocked();return;}draw();});
  return true;
 }
 function dispose(){retired=true;if(pending!==null){cancelFrame(pending);pending=null;}}
 return {request,dispose};
}
