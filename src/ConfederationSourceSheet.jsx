import React,{useLayoutEffect,useRef,useState} from 'react';
import source from '../docs/historical-scs/constellation/confederation-master-stage10-3g-complete.svg?raw';
import {scsFontSubstitution} from './scs-font-substitutions.mjs';
import {paintConstellationStage10G} from '../shared/confederation-constellation-stage10g.mjs';

export default function ConfederationSourceSheet({hull,damage,selectedIds=[],onSelect}){
 const ref=useRef(null),[error,setError]=useState('');
 useLayoutEffect(()=>{
  const root=ref.current;if(!root)return;
  try{
   const parsed=new DOMParser().parseFromString(source,'image/svg+xml').documentElement;
   if(parsed.localName!=='svg'||parsed.getAttribute('viewBox')!=='0 0 612 792')throw Error('Invalid reconstructed sheet');
   const staging=root.ownerDocument.createElementNS('http://www.w3.org/2000/svg','g');
   staging.append(...Array.from(parsed.childNodes,n=>root.ownerDocument.importNode(n,true)));
   for(const node of staging.querySelectorAll('text[font-family],tspan[font-family]')){
    const family=node.getAttribute('font-family'),replacement=scsFontSubstitution(family);
    if(replacement){node.setAttribute('data-source-font-family',family);node.setAttribute('font-family',replacement);}
   }
   paintConstellationStage10G(staging,hull,damage,selectedIds);
   root.replaceChildren(...Array.from(staging.childNodes));setError('');
  }catch(e){root.replaceChildren();setError(String(e.message??e));}
 },[hull,damage,selectedIds]);
 return <g data-confederation-source-sheet="true"><g ref={ref} onClick={event=>{const mount=event.target.closest?.("[data-constellation-mount]");if(mount)onSelect?.(mount.getAttribute("data-constellation-mount"));}}/>{error&&<text x="20" y="40" fontSize="10" fill="#ab0724">Control sheet unavailable: {error}</text>}</g>;
}
