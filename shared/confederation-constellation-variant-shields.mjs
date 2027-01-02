// Stage 8C: update the original numerical capacity text, not damage boxes.
export const constellationShieldFaces = Object.freeze(["forward","starboard","aft","port"]);
export function constellationVariantShieldIndicators(hull, damage) {
  const config = hull?.regenerativeShields;
  if (!config?.verified) throw new RangeError('Verified shield configuration required');
  const state = damage?.regenerativeShields;
  return constellationShieldFaces.map(face => {
    const max = state?.maximum?.[face] ?? config.maxStrength[face];
    const current = state?.strength?.[face] ?? config.maxStrength[face];
    if (!Number.isInteger(max) || max < 0 || !Number.isInteger(current) || current < 0 || current > max)
      throw new RangeError('Invalid shield capacity: ' + face);
    return {face, current, max};
  });
}
export function paintConstellationVariantShieldIndicators(root, hull, damage) {
  const updates = constellationVariantShieldIndicators(hull, damage).map(v => {
    const current = root.querySelectorAll('[data-shield-current="'+v.face+'"]');
    const max = root.querySelectorAll('[data-shield-max="'+v.face+'"]');
    if (current.length !== 1 || max.length !== 1) throw new Error('Missing or duplicate shield text: '+v.face);
    return {v, current:current[0], max:max[0]};
  });
  for (const {v,current,max} of updates) {
    current.textContent = String(v.current);
    max.textContent = '/'+v.max;
    current.setAttribute('aria-label', v.face+' shield '+v.current+' of '+v.max);
  }
}
