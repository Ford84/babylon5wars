// Stage 5D: numerical Confederation shield capacity, separate from physical damage.
// Positions use original 612 x 792 source coordinates; visual review is pending.
export const federationShieldAnchors=Object.freeze({
 forward:{x:312.8,y:165.5},aft:{x:314.2,y:746.5},
 port:{x:123.5,y:460.6},starboard:{x:507,y:450.8}
});
export function federationShieldIndicators(hull,damage){
 const config=hull.regenerativeShields;
 if(!config?.verified)throw new RangeError('Verified shield configuration required');
 return Object.entries(federationShieldAnchors).map(([face,anchor])=>{
  const max=config.maxStrength[face],current=damage?.regenerativeShields?.strength?.[face]??max;
  if(!Number.isInteger(max)||max<1||!Number.isInteger(current)||current<0||current>max)throw new RangeError('Invalid shield capacity: '+face);
  return {face,...anchor,current,max};
 });
}
export function paintFederationShieldIndicators(root,hull,damage){
 const ns='http://www.w3.org/2000/svg',doc=root.ownerDocument;
 for(const v of federationShieldIndicators(hull,damage)){
  const id='federation-shield-capacity-'+v.face;
  root.querySelector('[id="'+id+'"]')?.remove();
  const g=doc.createElementNS(ns,'g');
  g.setAttribute('id',id);g.setAttribute('aria-label',v.face+' shield '+v.current+' of '+v.max);
  g.setAttribute('transform','translate('+v.x+' '+v.y+')');
  const backing=doc.createElementNS(ns,'rect');
  for(const [k,val] of Object.entries({x:-10,y:-9,width:20,height:18,rx:2,fill:'#ffffff',stroke:'#231f20','stroke-width':0.5}))backing.setAttribute(k,String(val));
  g.appendChild(backing);
  for(const [value,y] of [[String(v.current),-1],['/'+v.max,6]]){
   const t=doc.createElementNS(ns,'text');
   for(const [k,val] of Object.entries({x:0,y,'text-anchor':'middle','font-size':7,'font-family':'sans-serif','font-weight':'bold',fill:'#231f20'}))t.setAttribute(k,String(val));
   t.textContent=value;g.appendChild(t);
  }
  root.appendChild(g);
 }
}
