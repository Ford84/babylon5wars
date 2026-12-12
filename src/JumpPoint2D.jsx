import React,{useId} from 'react';
import {JUMP_POINT_VISUAL,jumpPointColour} from '../shared/jump-point-visuals.mjs';
export default function JumpPoint2D({point}){
 const id='vortex-'+useId().replace(/:/g,''),blue=jumpPointColour(point)==='blue';
 return <g className={point.arrivalComplete?'jump-arrival-visual':undefined} pointerEvents="none" data-vortex-colour={blue?'blue':'gold'}>
  <defs><clipPath id={id}><circle r="13"/></clipPath><filter id={id+'-blue'} colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values=".0595 .2002 .0203 0 0 .2296 .7724 .0780 0 0 .4146 1.3946 .1408 0 0 0 0 0 1 0"/></filter></defs>
  <g clipPath={`url(#${id})`}><image className="jump-vortex-swirl" href={JUMP_POINT_VISUAL.texture} x="-15" y="-15" width="30" height="30" filter={blue?`url(#${id}-blue)`:undefined}/></g><circle r="2.2" fill="#02040a"/>
 </g>;
}
