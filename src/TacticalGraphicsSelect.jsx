import React from 'react';
import {GRAPHICS_CHOICES} from './tactical-graphics.mjs';
export default function TacticalGraphicsSelect({value,onChange}){
 return <label>Tactical Graphics Quality <select aria-label="Tactical Graphics Quality" value={value} onChange={e=>onChange(e.target.value)}>{Object.entries(GRAPHICS_CHOICES).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>;
}
