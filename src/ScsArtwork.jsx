import React,{useEffect,useState,useRef} from 'react';

// Only trusted, same-origin generated SCS assets are accepted.
export default function ScsArtwork({source}){
 const [loaded,setLoaded]=useState(null),artworkRef=useRef(null);
 useEffect(()=>{
  let active=true;const ownerDocument=artworkRef.current?.ownerDocument??document;
  const controller=new AbortController();
  if(!/^\/images\/[a-z0-9-]+-schematic\.svg$/.test(source))return;
  const url=source.replace(/-v\d+-schematic\.svg$/,'-live.svg');
  if(url===source)return;
  (async()=>{
   try{
    const response=await fetch(url,{signal:controller.signal});
    if(!response.ok)return;
    const xml=new DOMParser().parseFromString(await response.text(),'image/svg+xml');
    const root=xml.documentElement;
    if(root.localName!=='svg'||root.getAttribute('viewBox')!=='0 0 612 792'||!root.querySelector('text'))return;
    const allowed=new Set(['svg','g','path','text','tspan','image','defs','use','clipPath','rect','line','polygon','polyline','circle','ellipse']);
    for(const node of [root,...root.querySelectorAll('*')]){
     if(!allowed.has(node.localName)||node.namespaceURI!=='http://www.w3.org/2000/svg')return;
     for(const attr of [...node.attributes]){
      if(/^on/i.test(attr.localName)||attr.localName==='style')return;
      if(attr.localName==='href'&&!/^#[-\w.]+$|^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=\s]+$/.test(attr.value))return;
      if(/url\s*\(/i.test(attr.value)&&!/^url\(#[-\w.]+\)$/.test(attr.value))return;
     }
    }
    if(ownerDocument.fonts)await Promise.allSettled([...new Set([...root.querySelectorAll('text')].map(t=>t.getAttribute('font-family')).filter(Boolean))].map(f=>ownerDocument.fonts.load((f==='City Medium Italic'?'italic 400 ':f==='City'?'500 ':'400 ')+'12px "'+f+'"')));
    if(active)setLoaded({source,markup:root.innerHTML});
   }catch{/* Keep original vector sheet if conversion is unavailable. */}
  })();
  return ()=>{active=false;controller.abort();};
 },[source]);
 return loaded?.source===source?<g ref={artworkRef} className="scs-font-artwork" dangerouslySetInnerHTML={{__html:loaded.markup}}/>:<image ref={artworkRef} href={source} x="0" y="0" width="612" height="792"/>;
}
