import React from 'react';
import {GRAPHICS_CHOICES,resolveGraphics,GRAPHICS_PROFILES} from './tactical-graphics.mjs';
export default function TacticalGraphicsSelect({value,onChange}){
 const resolved=resolveGraphics(value,typeof navigator==='undefined'?{}:navigator),tier=GRAPHICS_PROFILES[resolved].planet;
 return <label>Tactical Graphics Quality <select aria-label="Tactical Graphics Quality" value={value} onChange={e=>onChange(e.target.value)}>{Object.entries(GRAPHICS_CHOICES).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select><small className="hint">{value==='auto'?'Automatic: '+GRAPHICS_CHOICES[resolved]+' · ':''}Planet Textures: {tier==='standard'?'1K':tier==='high'?'2K':'Highest Available (Up To 8K)'}</small></label>;
}
