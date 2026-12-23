// Demand-driven scheduler with a strict minimum interval between draw starts.
// A single deferred timer/frame retains the latest scene state.
export function createTacticalRenderScheduler({draw,requestFrame,cancelFrame,canRender=()=>true,onBlocked=()=>{},onCoalesced=()=>{},maxFps=Infinity,clock=()=>performance.now(),setTimer=(fn,ms)=>setTimeout(fn,ms),clearTimer=id=>clearTimeout(id)}){
 const interval=Number.isFinite(maxFps)&&maxFps>0?1000/maxFps:0;
 let pending=null,timer=null,retired=false,lastDraw=-Infinity;
 function schedule(){
  const wait=interval-(clock()-lastDraw);
  if(wait>0){timer=setTimer(()=>{timer=null;if(retired||!canRender()){onBlocked();return;}schedule();},Math.ceil(wait));return;}
  pending=requestFrame(()=>{pending=null;if(retired||!canRender()){onBlocked();return;}if(clock()-lastDraw<interval){schedule();return;}lastDraw=clock();draw();});
 }
 function request(){
  if(retired||!canRender()){onBlocked();return false;}
  if(pending!==null||timer!==null){onCoalesced();return false;}
  schedule();return true;
 }
 function dispose(){retired=true;if(pending!==null){cancelFrame(pending);pending=null;}if(timer!==null){clearTimer(timer);timer=null;}}
 return {request,dispose};
}
