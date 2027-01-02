import React from 'react';
import {confederationMountBounds,confederationShieldLabels} from '../shared/confederation-constellation-presentation.mjs';

const element=React.createElement;
export default function ConfederationConstellationControls({hull,damage,selected,onSelect,enabled=true}){
 const strength=damage?.regenerativeShields?.strength;
 const shields=Object.entries(confederationShieldLabels()).map(([face,[x,y]])=>{
  if(!Number.isFinite(strength?.[face]))return null;
  return element('g',{key:face,pointerEvents:'none','data-confederation-shield':face},
   element('title',null,face+' shield: '+strength[face]+' of '+(damage.regenerativeShields.maximum?.[face]??36)),
   element('rect',{x:x-7.5,y:y-7,width:15,height:9,fill:'white'}),
   element('text',{x,y,textAnchor:'middle',fontFamily:'City',fontSize:8.5*545/638,fill:'#231f20'},strength[face]));
 });
 const mounts=enabled?hull.weaponMounts.map(m=>{
  const b=confederationMountBounds(m.id);if(!b)return null;
  const [x,y,r,bottom]=b,active=selected===m.id;
  const activate=()=>onSelect(active?null:m.id);
  return element('g',{key:m.id,role:'button',tabIndex:0,'aria-pressed':active,
   'aria-label':'Select mount '+m.mountNumber,'data-confederation-mount':m.id,
   onClick:activate,onKeyDown:e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();activate();}}},
   element('title',null,'Mount '+m.mountNumber),
   element('rect',{x,y,width:r-x,height:bottom-y,fill:active?'#e6a400':'transparent',
    fillOpacity:active?0.35:1,stroke:active?'#b46d00':'none',strokeWidth:1.2,pointerEvents:'all'}));
 }):[];
 return element('g',{'data-confederation-controls':'true'},...shields,...mounts);
}
