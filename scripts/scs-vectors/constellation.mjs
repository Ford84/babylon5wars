// Both editions share native projection outlines. The live viewer replaces
// only the strength labels, so a standalone sheet also shows full strength.
import {placeVector} from './index.mjs';
import {shieldIconValues} from '../../shared/scs-shield-icons.mjs';

const offsets={forward:[0,-2],port:[-3,0],starboard:[-4,11],aft:[0,0]};

export function constellationIcons(hull,{outlined=false}={}){
 return shieldIconValues(hull).map(({face,x,y,maximum})=>{
  const [dx,dy]=offsets[face];
  const {svg}=placeVector('shield-facing.'+face,{dx,dy,boxCount:0});
  if(maximum!==36)throw new Error('Review Constellation strength glyphs');
  const digits='<use xlink:href="#cce51"/><use x="1366" xlink:href="#cce54"/>';
  const label=outlined?
   '<g fill="#231f20"><g transform="translate(-4.67 -1) scale(.003418 -.003418)">'+digits+'</g>'+
   '<path stroke="#231f20" stroke-width=".56" d="M-5.9 6L-3.9 1"/>'+
   '<g transform="translate(-3.17 6) scale(.003418 -.003418)">'+digits+'</g></g>':
   '<text text-anchor="middle" font-family="Engravers Gothic BT" font-size="7" fill="#231f20">'+
   '<tspan x="0" y="-1">36</tspan><tspan x="0" y="6">/36</tspan></text>';
  return svg+'\n<g data-shield-icon="'+face+'" transform="translate('+x+' '+y+')">'+label+'</g>';
 }).join('\n');
}
