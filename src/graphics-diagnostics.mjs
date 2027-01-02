// Local-only tactical renderer telemetry. Never include battle or player data.
export const DIAGNOSTICS_KEY='b5w_graphics_diagnostics_v1';
export function createGraphicsDiagnostics(storage,clock=()=>Date.now()){
 let state={activeTacticalRenderers:0,contextLosses:0,initialisationFailures:0};
 try{state={...state,...JSON.parse(storage?.getItem(DIAGNOSTICS_KEY)||'{}'),activeTacticalRenderers:0};}catch{}
 let frames=0,start=clock(),lastWrite=0;
 const persist=()=>{try{storage?.setItem(DIAGNOSTICS_KEY,JSON.stringify(state));}catch{}};
 return {
  snapshot:()=>({...state}),
  opened(info){state={...state,...info,activeTacticalRenderers:state.activeTacticalRenderers+1,lastStarted:clock()};frames=0;start=clock();persist();},
  frame(info){frames++;const now=clock();if(now-start>=1000){state={...state,...info,fps:Math.round(frames*1000/(now-start)*10)/10,lastSample:now};frames=0;start=now;if(now-lastWrite>=2000){persist();lastWrite=now;}}},
  failed(reason,initial=false){state={...state,lastError:String(reason).slice(0,500),lastFailure:clock(),contextLosses:state.contextLosses+(initial?0:1),initialisationFailures:state.initialisationFailures+(initial?1:0)};persist();},
  closed(){state.activeTacticalRenderers=Math.max(0,state.activeTacticalRenderers-1);persist();}
 };
}
let storage;try{storage=globalThis.localStorage;}catch{}
export const graphicsDiagnostics=createGraphicsDiagnostics(storage);
