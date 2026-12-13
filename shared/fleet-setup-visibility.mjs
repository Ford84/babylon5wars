// Visibility is based on actual fleet entries, not the race currently browsed.
export function fleetRaceOptions(entries,lookup){
 const hulls=entries.map(e=>lookup(e.catalogId)).filter(Boolean);
 const hasShadow=hulls.some(h=>h.faction==='Shadows');
 return {hasShadow,hasFirstOne:hasShadow||hulls.some(h=>h.faction==='Vorlon Empire'),hasIntegratedShadow:hulls.some(h=>h.faction==='Shadows'&&h.shadow?.integratedPilot===true)};
}
