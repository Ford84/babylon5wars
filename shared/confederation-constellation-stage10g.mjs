// Stage 10.3G: display the reviewed sheet without changing battle state.
import {constellationVariantDamageSnapshot} from './confederation-constellation-variant-renderer.mjs';
import {constellationVariantShieldIndicators,paintConstellationVariantShieldIndicators} from './confederation-constellation-variant-shields.mjs';

const SVG='http://www.w3.org/2000/svg';
function indexBy(root,attribute){
  const index=new Map();
  for(const node of root.querySelectorAll('['+attribute+']')){
    const id=node.getAttribute(attribute);
    if(index.has(id)) throw new Error('Duplicate '+attribute+': '+id);
    index.set(id,node);
  }
  return index;
}
function paintCell(node,marked,destroyed){
  const shapes=node.matches('rect,path')?[node]:[...node.querySelectorAll('path,rect')];
  for(const shape of shapes){
    if(shape.getAttribute('fill')==='none')continue;
    if(!shape.hasAttribute('data-original-fill'))
      shape.setAttribute('data-original-fill',shape.getAttribute('fill')??'');
    const original=shape.getAttribute('data-original-fill');
    if(marked)shape.setAttribute('fill','#d62828');
    else if(original)shape.setAttribute('fill',original);
    else shape.removeAttribute('fill');
  }
  node.setAttribute('data-damage-marked',String(marked));
  node.setAttribute('data-system-destroyed',String(destroyed));
  node.style.opacity=destroyed?'0.55':'';
}
function prepareShieldText(root,hull,damage){
  for(const {face} of constellationVariantShieldIndicators(hull,damage)){
    const nodes=root.querySelectorAll('[data-shield-capacity][data-shield-face="'+face+'"]');
    if(nodes.length!==1)throw new Error('Missing or duplicate shield label: '+face);
    const label=nodes[0];
    if(label.querySelector('[data-shield-current]'))continue;
    const current=root.ownerDocument.createElementNS(SVG,'tspan');
    const max=root.ownerDocument.createElementNS(SVG,'tspan');
    current.setAttribute('data-shield-current',face);
    max.setAttribute('data-shield-max',face);
    max.setAttribute('font-size','6.5');
    label.replaceChildren(current,max);
  }
}
export function paintConstellationStage10G(root,hull,damage,selectedIds=[]){
  if(hull?.id!=='confederation-constellation-v1-2e-st')throw new Error('Incorrect hull for Stage 10.3G');
  if(!root.querySelector('[data-stage10g-complete]'))throw new Error('Incomplete Stage 10.3G artwork');
  const cells=indexBy(root,'data-variant-cell');
  const systems=constellationVariantDamageSnapshot(damage);
  const bindings=systems.flatMap(system=>system.cells.map(cell=>{
    const node=cells.get(cell.id);
    if(!node)throw new Error('Missing damage cell: '+cell.id);
    return {node,marked:cell.marked,destroyed:system.destroyed};
  }));
  if(bindings.length!==cells.size)throw new Error('Unexpected damage cells');
  const arcs=indexBy(root,'data-stage10e-corrected-arc');
  if(arcs.size!==hull.weaponMounts.length)throw new Error('Unexpected mount count');
  for(const mount of hull.weaponMounts){
    const arc=arcs.get(mount.id);
    if(!arc||!mount.arc?.verified||Number(arc.getAttribute('data-arc-start'))!==mount.arc.start||
      Number(arc.getAttribute('data-arc-end'))!==mount.arc.end||
      Number(arc.getAttribute('data-arc-degrees'))!==mount.arc.coverageDegrees)
      throw new Error('Mount artwork mismatch: '+mount.id);
  }
  prepareShieldText(root,hull,damage);
  for(const {node,marked,destroyed} of bindings)paintCell(node,marked,destroyed);
  paintConstellationVariantShieldIndicators(root,hull,damage);
  const selected=new Set(selectedIds);
  for(const mount of hull.weaponMounts){
    const arc=arcs.get(mount.id);
    const active=selected.has(mount.id);
    arc.setAttribute('data-constellation-mount',mount.id);
    arc.setAttribute('data-weapon-selected',String(active));
    arc.style.filter=active?'drop-shadow(0 0 1.5px #e6a400)':'';
  }
  for(const node of root.querySelectorAll('[data-stage10g-positioned]')){
    const id=node.getAttribute('data-stage10g-positioned');
    if(arcs.has(id))node.setAttribute('data-constellation-mount',id);
  }
}
