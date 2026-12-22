import React,{useLayoutEffect,useRef} from 'react';
import federationSource from '../docs/historical-scs/constellation/original-schematic.svg?raw';
import {paintFederationConstellationDamage} from '../shared/federation-constellation-damage-overlay.mjs';
import {paintFederationShieldIndicators} from '../shared/federation-constellation-shield-overlay.mjs';
import {federationConstellationPropulsionHull} from '../shared/federation-constellation-propulsion.mjs';
export default function FederationSourceSheet({damage}){
 const ref=useRef(null);
 useLayoutEffect(()=>{
  const root=ref.current;if(!root)return;
  const parsed=new DOMParser().parseFromString(federationSource,'image/svg+xml').documentElement;
  if(parsed.localName!=='svg'||parsed.getAttribute('viewBox')!=='0 0 612 792')return;
  root.replaceChildren(...Array.from(parsed.childNodes,n=>root.ownerDocument.importNode(n,true)));
  paintFederationConstellationDamage(root,damage);
  paintFederationShieldIndicators(root,federationConstellationPropulsionHull(),damage);
 },[damage]);
 return <g ref={ref} data-federation-source-sheet="true"/>;
}
