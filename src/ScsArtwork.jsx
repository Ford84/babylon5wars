import React,{useEffect,useState,useRef,startTransition} from 'react';
import {hideScsPositionedWhitespace} from './scs-positioned-text.mjs';
import {scsFontSubstitution} from './scs-font-substitutions.mjs';
import {preservedSheetPaths as preservedSheets} from '../shared/scs-sheet-presentations.mjs';

// Only trusted, same-origin generated SCS assets are accepted.
export default function ScsArtwork({source}){
 const [loaded,setLoaded]=useState(null),artworkRef=useRef(null);
 useEffect(()=>{
  let active=true;const ownerDocument=artworkRef.current?.ownerDocument??document;
  const controller=new AbortController();
  if(!preservedSheets.has(source)&&!/^\/images\/[a-z0-9-]+-schematic\.svg$/.test(source))return;
  const url=preservedSheets.has(source)?source:source==='/images/civilian-freedom-station-2258-schematic.svg'?'/images/civilian-freedom-station-2258-live.svg':source.replace(/-v\d+-schematic\.svg$/,'-live.svg');
  if(url===source&&!preservedSheets.has(source))return;
  (async()=>{
   try{
    const response=await fetch(url,{signal:controller.signal});
    if(!response.ok)return;
    const text=await response.text();
    if(!active)return;
    const xml=new DOMParser().parseFromString(text,'image/svg+xml');
    const root=xml.documentElement;
    const station=source==='/images/civilian-freedom-station-2258-schematic.svg';
    if(preservedSheets.has(source)){
     // The migration evidence remains in the file and is not needed in the DOM.
     for(const node of root.querySelectorAll('metadata'))node.remove();
     if(source.startsWith('/images/scs-migrated/')){
      // Source artwork can repeat an annotation on overprinted vectors.
      // Keep the vectors and expose each cell identifier only once.
      for(const attribute of ['data-cell','data-shuttle-cell']){
       const seen=new Set();
       for(const node of root.querySelectorAll('['+attribute+']')){
        const id=node.getAttribute(attribute);
        if(seen.has(id))node.removeAttribute(attribute);else seen.add(id);
       }
      }
     }
     for(const image of root.querySelectorAll('image')){
      const href=image.getAttribute('href')??image.getAttributeNS('http://www.w3.org/1999/xlink','href');
      if(href?.startsWith('data:image/'))image.setAttributeNS('http://www.w3.org/1999/xlink','xlink:href',href.replace(/\s/g,''));
      if(image.hasAttribute('href')&&href?.startsWith('data:image/'))image.setAttribute('href',href.replace(/\s/g,''));
     }
    }
    const viewBox=root.getAttribute('viewBox');
    if(root.localName!=='svg'||!(viewBox==='0 0 612 792'||station&&viewBox==='144 100 612 792')||!(root.querySelector('text')||station&&root.querySelector('use')))return;
    const allowed=new Set(['svg','symbol','g','path','text','tspan','image','defs','use','clipPath','mask','rect','line','polygon','polyline','circle','ellipse','title']);
    for(const node of [root,...root.querySelectorAll('*')]){
     if(!allowed.has(node.localName)||node.namespaceURI!=='http://www.w3.org/2000/svg'||node.localName==='title'&&node.children.length)return;
     for(const attr of [...node.attributes]){
      if(/^on/i.test(attr.localName)||attr.localName==='style')return;
      if(attr.localName==='href'&&!/^#[-\w.]+$|^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=\s]+$/.test(attr.value))return;
      if(/url\s*\(/i.test(attr.value)&&!/^url\(#[-\w.]+\)$/.test(attr.value))return;
     }
    }
    // PDF exports can wrap embedded raster data in whitespace. Normalise only
    // already validated local data images and retain the SVG2 href when the
    // original xlink namespace is removed by inline rendering.
    for(const image of root.querySelectorAll('image')){
     const href=image.getAttribute('href')??image.getAttributeNS('http://www.w3.org/1999/xlink','href');
     if(href?.startsWith('data:image/'))image.setAttribute('href',href.replace(/\s/g,''));
    }
    // The PDF's alignment placeholders are not printable glyphs.
    hideScsPositionedWhitespace(root);
    // Preserve source artwork and glyph coordinates; explicitly identify the
    // unavailable ancillary typefaces rendered using a bundled substitute.
    for(const t of root.querySelectorAll('text[font-family],tspan[font-family]')){
     const family=t.getAttribute('font-family'),replacement=scsFontSubstitution(family);
     if(replacement){t.setAttribute('data-source-font-family',family);t.setAttribute('font-family',replacement);}
    }
    if(ownerDocument.fonts){
     // Preload the exact declared face, not a quoted comma-separated family list.
     const fontRequests=new Set();
     for(const t of root.querySelectorAll('text')){
      let family=t.getAttribute('font-family')?.split(',')[0]?.trim().replace(/^[\"']|[\"']$/g,'');if(!family)continue;
      if(family==='City Medium')family='City';
      const weight=t.getAttribute('font-weight')??(family==='City'?'500':'400'),style=t.getAttribute('font-style')??(family==='City Medium Italic'?'italic':'normal');
      fontRequests.add(style+' '+weight+' 12px "'+family+'"');
     }
     await Promise.allSettled([...fontRequests].map(f=>ownerDocument.fonts.load(f)));
    }
    if(active){const markup=viewBox==='144 100 612 792'?'<g transform="translate(-144 -100)">'+root.innerHTML+'</g>':root.innerHTML;startTransition(()=>{if(active)setLoaded({source,markup});});}
   }catch{/* Keep original vector sheet if conversion is unavailable. */}
  })();
  return ()=>{active=false;controller.abort();};
 },[source]);
 return loaded?.source===source?<g ref={artworkRef} className="scs-font-artwork" dangerouslySetInnerHTML={{__html:loaded.markup}}/>:<image ref={artworkRef} href={source} x="0" y="0" width="612" height="792"/>;
}
