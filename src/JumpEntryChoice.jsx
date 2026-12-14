import React from 'react';
import {facingLabel} from '../shared/ship-facing.mjs';
export default function JumpEntryChoice({points=[],busy,send}){
 if(!points.length)return null;
 return <fieldset aria-label="Jump Point Entry"><legend>Enter Jump Point?</legend><p role="status">You Have Approached An Active Vortex From Its Entry Side. Entering Is Optional And Ends Your Movement. Continue Normal Movement Or Finish Movement To Decline.</p>{points.map(p=><button key={p.id} disabled={busy} onClick={()=>send({type:'enter-jump',pointId:p.id})}>Enter {p.label} · From {facingLabel(p.facing)}</button>)}</fieldset>;
}
