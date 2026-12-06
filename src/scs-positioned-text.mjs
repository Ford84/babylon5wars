// Preserve source character positions; do not rely on a browser's glyph for
// PDF tab placeholders. Only the City hit table and Turn Cost are affected.
// Split precisely positioned tspans into independently positioned runs; all
// spaces remain in the DOM, but neither fill nor stroke may draw them.
export function positionedTextRuns(text,x,y){
 const chars=Array.from(text);
 const xs=x?.trim().split(/\s+/),ys=y?.trim().split(/\s+/);
 if(!xs||xs.length!==chars.length||!ys||!(ys.length===1||ys.length===chars.length))return null;
 if(!xs.every(v=>v!==''&&Number.isFinite(Number(v)))||!ys.every(v=>v!==''&&Number.isFinite(Number(v))))return null;
 // Recognise legacy PDF replacement characters as spacing before classifying the line.
 const classification=text.replace(/\uFFFD/g,' ');
 if(!/^(?:\s*\d+(?:\s*[-–]\s*\d+)?:\s*|Turn Cost:\s*)/.test(classification)||!/\s/.test(classification))return null;
 const runs=[];
 for(let i=0;i<chars.length;i++){
  const blank=/^[ \t\u00a0\uFFFD]$/.test(chars[i]),last=runs.at(-1);
  if(!last||last.blank!==blank)runs.push({blank,text:'',x:[],y:[]});
  const run=runs.at(-1);run.text+=chars[i];run.x.push(xs[i]);run.y.push(ys.length===1?ys[0]:ys[i]);
 }
 return runs.map(r=>({blank:r.blank,text:r.text,x:r.x.join(' '),y:ys.length===1?ys[0]:r.y.join(' ')}));
}
export function hideScsPositionedWhitespace(root){
 for(const text of root.querySelectorAll('text')){
  if(!/^City(?: Medium)?$/.test(text.getAttribute('font-family')??''))continue;
  for(const span of [...text.children]){
   if(span.localName!=='tspan'||span.children.length||['dx','dy','rotate','textLength','lengthAdjust'].some(a=>span.hasAttribute(a)))continue;
   const runs=positionedTextRuns(span.textContent,span.getAttribute('x'),span.getAttribute('y'));
   if(!runs||!runs.some(r=>r.blank))continue;
   const pieces=runs.map(run=>{
    const part=span.cloneNode(false);
    part.removeAttribute('id');
    part.setAttribute('x',run.x);part.setAttribute('y',run.y);
    if(run.blank){part.setAttribute('fill','none');part.setAttribute('stroke','none');part.setAttribute('data-scs-spacing','true');}
    part.textContent=run.text;return part;
   });
   // Preserve an existing ID on the first piece, if one was supplied.
   if(span.hasAttribute('id'))pieces[0].setAttribute('id',span.getAttribute('id'));
   span.replaceWith(...pieces);
  }
 }
}
