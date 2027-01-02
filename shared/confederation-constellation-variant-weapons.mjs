// Stage 8E: link existing mount IDs and arcs to the reconstructed SVG.
export function constellationVariantWeaponMounts(root, hull) {
  const mounts = hull.weaponMounts ?? [];
  if (mounts.length !== 24) throw new Error('Expected 24 Constellation mounts');
  const seen = new Set();
  return mounts.map(m => {
    if (!/^[a-z_0-9]+$/.test(m.id) || seen.has(m.id)) throw new Error('Invalid mount ID');
    seen.add(m.id);
    const groups = root.querySelectorAll('[data-variant-system="'+m.id+'"]');
    const arcs = root.querySelectorAll('[data-variant-arc="'+m.id+'"]');
    if (groups.length !== 1 || arcs.length !== 1) throw new Error('Missing or duplicate mount artwork: '+m.id);
    const group = groups[0], arc = arcs[0];
    if (Number(group.getAttribute('data-mount-number')) !== m.mountNumber ||
        !m.arc?.verified || Number(arc.getAttribute('data-start')) !== m.arc.start ||
        Number(arc.getAttribute('data-end')) !== m.arc.end ||
        Number(arc.getAttribute('data-coverage')) !== m.arc.coverageDegrees)
      throw new Error('Mount artwork mismatch: '+m.id);
    return {mount:m, group, arc};
  });
}
export function paintConstellationVariantWeaponSelection(root, hull, selectedIds = []) {
  const selected = new Set(selectedIds);
  for (const {mount,group,arc} of constellationVariantWeaponMounts(root,hull)) {
    const active = selected.has(mount.id);
    group.setAttribute('data-weapon-selected', String(active));
    arc.setAttribute('data-weapon-selected', String(active));
    // Outline the arc artwork without replacing its original geometry.
    arc.style.filter = active ? 'drop-shadow(0 0 1.5px #e6a400)' : '';
  }
}
