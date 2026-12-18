// Shared economic boundaries. No dependency on campaign state validation.
export function grandUnrestPercent(level){
 if(!Number.isSafeInteger(level)||level<0)throw new RangeError('Invalid unrest');
 if(level>=24)return Math.max(0,100-5*(1+Math.floor((level-24)/2)));
 if(level<=6)return 100+5*(1+Math.floor((6-level)/2));
 return 100;
}
export function grandBodyController(state,system,bodyId){
 return state.colonies ? state.colonies.bodies.find(b=>b.id===bodyId)?.controllerEmpireId??null : system.ownerEmpireId;
}
// Scale hundredths while retaining sub-hundredth carry across turns.
export function scaleGrandProduction(state,empireId,bodyId,resource,exact100){
 if(!state.colonies)return exact100;
 const u=state.colonies.unrest.find(x=>x.empireId===empireId);
 const percent=grandUnrestPercent(u.level),key=bodyId+':'+resource;
 const before=state.colonies.productionCarry[key]??0,total=exact100*percent+before;
 if(!Number.isSafeInteger(total)||total<0)throw new RangeError('Production overflow');
 state.colonies.productionCarry[key]=total%100;
 return Math.floor(total/100);
}

// Whole output units use a second carry after the percentage calculation.
export function scaleGrandUnits(state,empireId,sourceId,resource,units){
 const exact=scaleGrandProduction(state,empireId,sourceId,resource,units*100);
 if(!state.colonies)return units;
 const key='units:'+sourceId+':'+resource;
 const total=exact+(state.colonies.productionCarry[key]??0);
 state.colonies.productionCarry[key]=total%100;
 return Math.floor(total/100);
}
