// Stage 8F: read-only rendering of the existing battle damage state.
import {constellationDamageMapping} from './confederation-constellation-variant-damage.mjs';
import {paintConstellationVariantShieldIndicators} from './confederation-constellation-variant-shields.mjs';
import {paintConstellationVariantWeaponSelection} from './confederation-constellation-variant-weapons.mjs';

export function constellationVariantDamageSnapshot(damage) {
  const lost = new Set([...(damage?.destroyedSections ?? []), ...(damage?.sectionsLost ?? [])]);
  return Object.entries(constellationDamageMapping).map(([id, track]) => {
    const marked = damage?.tracks?.[id]?.marked ?? 0;
    if (!Number.isInteger(marked) || marked < 0 || marked > track.boxes)
      throw new RangeError('Invalid damage track: '+id);
    return {id, marked, destroyed: marked === track.boxes || lost.has(track.section) || damage?.shipDestroyed === true,
      cells: track.cells.map((id,i) => ({id, marked:i<marked}))};
  });
}
function paintCell(node, marked) {
  const shapes = node.matches('rect,path') ? [node] : [...node.querySelectorAll('path,rect')];
  for (const shape of shapes) {
    if (shape.getAttribute('fill') === 'none') continue;
    if (!shape.hasAttribute('data-original-fill')) shape.setAttribute('data-original-fill',shape.getAttribute('fill') ?? '');
    const original = shape.getAttribute('data-original-fill');
    if (marked) shape.setAttribute('fill','#d62828');
    else if (original) shape.setAttribute('fill',original);
    else shape.removeAttribute('fill');
  }
  node.setAttribute('data-damage-marked',String(marked));
}
export function paintConstellationVariantDamage(root,damage) {
  const bindings = constellationVariantDamageSnapshot(damage).map(system => {
    const groups = root.querySelectorAll('[data-variant-system="'+system.id+'"]');
    if (groups.length !== 1) throw new Error('Missing or duplicate system: '+system.id);
    const group = groups[0];
    const cells = system.cells.map(cell => {
      const nodes = group.querySelectorAll('[data-variant-cell="'+cell.id+'"]');
      if (nodes.length !== 1) throw new Error('Missing or duplicate cell: '+cell.id);
      return {node:nodes[0],marked:cell.marked};
    });
    return {system,group,cells};
  });
  for (const {system,group,cells} of bindings) {
    for (const {node,marked} of cells) paintCell(node,marked);
    group.setAttribute('data-system-destroyed',String(system.destroyed));
    group.style.opacity = system.destroyed ? '0.55' : '';
    const label = group.querySelector('[data-system-label="'+system.id+'"]');
    if (label) label.style.textDecoration = system.destroyed ? 'line-through' : '';
  }
}
export function paintConstellationVariantSCS(root,hull,damage,selectedIds=[]) {
  if (hull?.id !== 'confederation-constellation-v1-2e-st') throw new Error('Incorrect hull for reconstructed SCS');
  paintConstellationVariantDamage(root,damage);
  paintConstellationVariantShieldIndicators(root,hull,damage);
  paintConstellationVariantWeaponSelection(root,hull,selectedIds);
}
