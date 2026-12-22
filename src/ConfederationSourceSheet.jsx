import React,{useLayoutEffect,useRef,useState} from 'react';
import source from '../public/images/confederation-constellation-reconstructed.svg?raw';
import {paintConstellationVariantSCS} from '../shared/confederation-constellation-variant-renderer.mjs';

export default function ConfederationSourceSheet({hull,damage,selectedIds=[]}){
 const ref=useRef(null),[error,setError]=useState('');
 useLayoutEffect(()=>{
  const root=ref.current;if(!root)return;
  try{
   const parsed=new DOMParser().parseFromString(source,'image/svg+xml').documentElement;
   if(parsed.localName!=='svg'||parsed.getAttribute('viewBox')!=='0 0 612 792')throw Error('Invalid reconstructed sheet');
   const staging=root.ownerDocument.createElementNS('http://www.w3.org/2000/svg','g');
   staging.append(...Array.from(parsed.childNodes,n=>root.ownerDocument.importNode(n,true)));
   paintConstellationVariantSCS(staging,hull,damage,selectedIds);
   root.replaceChildren(...Array.from(staging.childNodes));setError('');
  }catch(e){root.replaceChildren();setError(String(e.message??e));}
 },[hull,damage,selectedIds]);
 return <g data-confederation-source-sheet="true"><g ref={ref}/>{error&&<text x="20" y="40" fontSize="10" fill="#ab0724">Control sheet unavailable: {error}</text>}</g>;
}
