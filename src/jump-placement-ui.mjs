import {useEffect,useState} from 'react';
import {hullProfile} from '../shared/hull-registry.mjs';
import {jumpPointRange} from '../shared/vorlon-power.mjs';
import {MAP_PRESETS} from '../shared/battle-setup.mjs';
import {jumpPlacementCells} from '../shared/jump-point-placement.mjs';
import {hexWorld} from '../shared/map-camera.mjs';
import {advanceHex} from '../shared/movement-rules.mjs';
export const jumpKey=p=>p?p.q+','+p.r:'';
export function visibleJumpCells(detail,ship){
 const bounds=MAP_PRESETS[detail.game.map_preset],range=jumpPointRange(hullProfile(ship.public_state?.libraryId));
 if(!bounds)return [];
 const enormous=(detail.ships??[]).filter(u=>!u.withdrawn&&!u.contactOnly&&!u.public_state?.condition?.shipDestroyed&&hullProfile(u.public_state?.libraryId)?.class==='enormous');
 return jumpPlacementCells({bounds,ship,range,points:detail.jumpPoints??[],hazards:[...(detail.scenario?.terrainHazards??[]),...(detail.planetCrackerObjects??[])],enormous});
}
export function useJumpPlacement(detail,userId,busy,gameId){
 const [state,setState]=useState({});
 const phaseScope=gameId+':'+detail?.game?.turn+':'+detail?.game?.phase_id;
 useEffect(()=>{if(detail?.game?.phase_id!=='jump_formation')setState(old=>Object.keys(old).length?{}:old);},[phaseScope]);
 if(!detail||detail.game.status!=='active'||detail.game.phase_id!=='jump_formation'||!detail.needsAction||detail.dimensionalTrial||detail.dimensionalBattle||detail.cssPreview||detail.canContinueAI||detail.diceRequest||detail.privatePhase)return null;
 const scope=gameId+':'+detail.game.turn,own=detail.ships.filter(x=>x.owner_id===userId&&!x.withdrawn&&!x.public_state?.condition?.shipDestroyed&&!detail.unitPhaseLocks?.[x.id]);
 const ship=own.find(x=>state.scope===scope&&x.id===state.shipId)??own[0];
 if(!ship)return null;
 const current=state.scope===scope&&state.shipId===ship.id?state:{},status=detail.jumpStatus?.[ship.id],cells=status?.ready&&!status.phasing?visibleJumpCells(detail,ship):[];
 const chosen=cells.find(p=>jumpKey(p)===jumpKey(current.point))??null;
 const facing=current.facing??ship.facing;
 const update=patch=>setState(old=>({...((old.scope===scope&&old.shipId===ship.id)?old:{}),scope,shipId:ship.id,...patch}));
 const reverseAllowed=detail.game.map_environment==='hyperspace',reverse=reverseAllowed&&current.reverse===true;
 const pick={shipId:ship.id,cells,chosen,facing,reverse,reverseAllowed,setReverse:value=>{if(!busy&&reverseAllowed&&typeof value==='boolean')update({reverse:value});},disabled:!!busy,choose:p=>{if(!busy&&(p===null||cells.some(c=>jumpKey(c)===jumpKey(p))))update({point:p?{q:p.q,r:p.r}:null});},setFacing:value=>{if(!busy&&Number.isInteger(value)&&value>=0&&value<6)update({facing:value});}};
 return {shipId:ship.id,selectShip:id=>{if(!busy&&own.some(u=>u.id===id))setState({scope,shipId:id});},picker:status?.ready&&!status.phasing?pick:null};
}
// World-plane geometry uses the same axial lattice as both map renderers.
export function jumpFacingHandles(point){
 if(!point)return [];
 const c=hexWorld(point.q,point.r);
 return Array.from({length:6},(_,facing)=>{const n=advanceHex(point,facing),p=hexWorld(n.q,n.r),dx=p.x-c.x,dz=p.z-c.z;return {facing,x:c.x+dx*.38,z:c.z+dz*.38,dx,dz};});
}
export function pickJumpWorld(picker,x,z){
 if(!picker||picker.disabled||!Number.isFinite(x)||!Number.isFinite(z))return null;
 const handle=jumpFacingHandles(picker.chosen).find(p=>Math.hypot(x-p.x,z-p.z)<=2.5);
 if(handle)return {facing:handle.facing};
 // Nearest lattice centre with exact pointy-top hex containment.
 for(const p of picker.cells){const c=hexWorld(p.q,p.r),dx=Math.abs(x-c.x),dz=Math.abs(z-c.z);
  if(dx<=Math.sqrt(3)*6+1e-6&&dz<=12+1e-6&&dx/Math.sqrt(3)+dz<=12+1e-6)return {point:p};
 }
 return null;
}
export function applyJumpPick(picker,hit){if(!hit)return false;if(hit.point)picker.choose(hit.point);else picker.setFacing(hit.facing);return true;}
