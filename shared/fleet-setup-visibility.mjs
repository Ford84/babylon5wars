// Visibility is based on actual fleet entries, not the race currently browsed.
export function fleetRaceOptions(entries,lookup){
 const hulls=entries.map(e=>lookup(e.catalogId)).filter(Boolean);
 const hasShadow=hulls.some(h=>h.faction==='Shadows');
 return {hasShadow,hasFirstOne:hasShadow||hulls.some(h=>h.faction==='Vorlon Empire'),hasIntegratedShadow:hulls.some(h=>h.faction==='Shadows'&&h.shadow?.integratedPilot===true)};
}

export function pendingStationPreview(hull,battleYear){
 return hull?.id==='civilian-freedom-station-2258'&&hull.selectable===false&&hull.automaticCombatReady===false&&(battleYear==null||battleYear>=hull.serviceYear);
}
export function fleetHullPointLabel(hull){
 return hull?.id==='civilian-freedom-station-2258'&&hull.provisionalCombatPoints?'Points TBD':hull.combatPoints+' Points';
}
