// No periodic wakeups when an animation has no active objects.
export function createDemandAnimation({active,draw,interval,setTimer=(fn,ms)=>setTimeout(fn,ms),clearTimer=id=>clearTimeout(id)}){
 let timer=null,disposed=false;
 function refresh(){
  if(disposed||!active()){if(timer!==null){clearTimer(timer);timer=null;}return;}
  if(timer!==null)return;
  timer=setTimer(()=>{timer=null;if(disposed||!active())return;draw();refresh();},interval);
 }
 function dispose(){disposed=true;if(timer!==null){clearTimer(timer);timer=null;}}
 return {refresh,dispose};
}
export function hasAnimatedMotion(instances){for(const {pivot,model} of instances.values())if(pivot.visible||(!model.userData.stationHorizontal&&model.userData.mapRolling))return true;return false;}
