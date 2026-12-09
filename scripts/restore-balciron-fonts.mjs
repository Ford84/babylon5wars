// Source-specific mapping reviewed against the original Balciron PDF font list
// and the pre-reconstruction editable SVG. Other PDFs can number fonts differently.
export const BALCIRON_OUTLINE_FONTS=Object.freeze({2:'Engravers Gothic BT',3:'Badloc ICG',4:'Omni Black',5:'OCR-A BT'});
const attr=(tag,name)=>tag.match(new RegExp('(?:^|\\s)'+name+'="([^"]*)"'))?.[1];
const glyph=/<use\b[^>]*xlink:href="#font_([2-5])_\d+"[^>]*\/>/g;
export function outlinedBalcironGlyphs(svg){
 return [...svg.matchAll(glyph)].map(([tag,index])=>{
  const value=attr(tag,'data-text'),fill=attr(tag,'fill'),transform=attr(tag,'transform');
  const matrix=transform?.match(/^matrix\(([^)]+)\)$/)?.[1].split(',').map(Number);
  if(value===undefined||!fill||!matrix||matrix.length!==6||matrix.some(v=>!Number.isFinite(v))||matrix[0]<=0||matrix[1]!==0||matrix[2]!==0||matrix[3]!==-matrix[0])throw Error('Unexpected Balciron source glyph: '+tag);
  return {tag,value,fill,font:BALCIRON_OUTLINE_FONTS[index],size:matrix[0],x:matrix[4],y:matrix[5]};
 });
}
// Preserve every original glyph origin; independently position each character
// so kerning, whitespace collapsing, and font fallback cannot shift columns.
export function restoreBalcironFonts(svg){
 const records=outlinedBalcironGlyphs(svg);
 if(!records.length)throw Error('No outlined Balciron glyphs found');
 let i=0;
 const output=svg.replace(glyph,()=>{
  const g=records[i++],blank=/^(?:\s|&#(?:x20|32);|\uFFFD)$/.test(g.value);
  return '<text data-scs-restored-font="true" font-family="'+g.font+'" font-weight="400" font-size="'+g.size+'" fill="'+(blank?'none':g.fill)+'"'+(blank?' stroke="none"':'')+' xml:space="preserve"><tspan x="'+g.x+'" y="'+g.y+'">'+g.value.replace(/\uFFFD/g,' ')+'</tspan></text>';
 });
 return {svg:output,counts:Object.fromEntries(Object.values(BALCIRON_OUTLINE_FONTS).map(f=>[f,records.filter(g=>g.font===f).length]))};
}
