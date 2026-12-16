import {boardContains} from './battle-setup.mjs';
import {hexDistance} from './phases.mjs';
const same=(a,b)=>a&&b&&a.q===b.q&&a.r===b.r;
export function jumpPlacementAllowed({bounds,ship,range,point,points=[],hazards=[],enormous=[]}){
 if(![point?.q,point?.r].every(Number.isInteger)||!bounds||!boardContains(bounds,point)||hexDistance(ship,point)>range)return false;
 if(points.some(p=>p.status!=='closed'&&same(p,point))||enormous.some(p=>same(p,point)))return false;
 return !hazards.some(h=>(['planet','moon','asteroid','black-hole','jump-gate'].includes(h.type??h.kind)&&h.hexes?.some(p=>same(p,point)))||(h.type==='gravity'&&h.physicalSource===true&&same(h.source,point)));
}
export function recordJumpApproach(s,unit,from){
 if(!same(unit,from)){s.lastHexEntry??={};s.lastHexEntry[unit.id]={q:from.q,r:from.r};s.lastJumpEntry??={};s.lastJumpEntry[unit.id]={from:{q:from.q,r:from.r},to:{q:unit.q,r:unit.r}};}
}

export function jumpPlacementCells(options){
 const {ship,range,bounds}=options,cells=[];
 for(let q=Math.max(0,ship.q-range);q<=Math.min(bounds.columns-1,ship.q+range);q++)
  for(let r=ship.r-range;r<=ship.r+range;r++)if(jumpPlacementAllowed({...options,point:{q,r}}))cells.push({q,r});
 return cells;
}

// Old saves have only lastHexEntry; retain that evidence, never infer from facing.
export function jumpApproach(s,unit){const entry=s.lastJumpEntry?.[unit.id];return entry?(same(entry.to,unit)?entry.from:null):s.lastHexEntry?.[unit.id]??null;}

// Preserve the existing carrier-inherited approach policy on launch, replacing
// stale evidence from a craft's previous sortie; no approach if the carrier has none.
export function inheritJumpApproach(s,unit,carrier){const from=jumpApproach(s,carrier);s.lastHexEntry??={};s.lastJumpEntry??={};if(from){s.lastHexEntry[unit.id]={...from};s.lastJumpEntry[unit.id]={from:{...from},to:{q:unit.q,r:unit.r}};}else{delete s.lastHexEntry[unit.id];delete s.lastJumpEntry[unit.id];}}
