// Only these unavailable ancillary source faces have a reviewed rendering
// policy. Core SCS faces retain their exact bundled font requirements.
// This is a display substitution, not a change to the original source SVG.
export function scsFontSubstitution(family){
 const primary=family?.split(',')[0]?.trim().replace(/^["']|["']$/g,'');
 return primary==='Arial'||primary==='Myriad Pro'?'City':null;
}
