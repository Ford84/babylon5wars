// Only committed orientation is public. Movement budgets are owner-only.
export function mapMotionPresentation(state,{turn,own=false,phase}={}){
 if(!state)return {visual:{rolled:false,rolling:false,pivotDirection:0}};
 const agilePivot=state.pivotTurn===turn&&[...(state.history??[])].reverse().find(h=>h.type==='agile-pivot');
 const direction=state.pivotInProgress?state.pivotDirection:agilePivot?.direction;
 const visual={rolled:!!state.rolled,rolling:!!state.rollInProgress,
  pivotDirection:(state.pivotInProgress||agilePivot)&&[-1,1].includes(direction)?direction:0};
 const guide=own&&phase==='movement'&&state.started&&Number.isSafeInteger(state.speed)&&Number.isSafeInteger(state.remaining)
  ?{score:state.speed,remaining:state.remaining}:null;
 return {visual,guide};
}
