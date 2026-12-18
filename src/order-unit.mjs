// Resolve the unit whose order controls are displayed. Map selection is independent.
export function actingOrderUnit(detail,userId,choice,jumpShipId){
 if(!detail?.needsAction||detail.game?.status!=='active')return null;
 const phase=detail.game.phase_id;
 if(phase==='movement'){
  return [...(detail.ships??[]),...(detail.shuttles??[]),...(detail.fighterFlights??[])]
   .find(u=>u.id===detail.movingUnitId&&u.owner_id===userId)??null;
 }
 if(!['power','ew_commit','fire_commit','jump_formation','vortex_closure','hangar'].includes(phase))return null;
 const own=(detail.ships??[]).filter(u=>u.owner_id===userId&&!u.withdrawn&&!u.public_state?.condition?.shipDestroyed);
 const unlocked=own.filter(u=>!detail.unitPhaseLocks?.[u.id]);
 return unlocked.find(u=>u.id===(jumpShipId??choice))??unlocked[0]??null;
}
export function orderUnitLabel(unit,lookup=()=>null){
 const label=typeof unit?.label==='string'?unit.label.trim():'';
 if(label&&!/^unit name$/i.test(label))return label;
 const id=unit?.public_state?.libraryId, name=id&&lookup(id)?.name;
 return name??(id??unit?.craftType)?.replaceAll('-',' ').replace(/\b\w/g,c=>c.toUpperCase())??unit?.id??'Unknown unit';
}
