import React,{useState} from 'react';

export function SurrenderOffer({ship,detail,send,busy}){
 const recipients=detail.opposingSurrenderRecipients??[];
 const [recipient,setRecipient]=useState('');
 const chosen=recipients.find(r=>r.id===recipient)?.id??(recipients.length===1?recipients[0].id:'');
 if(!ship||detail.unitPhaseLocks?.[ship.id]||!recipients.length)return null;
 const name=id=>detail.members?.find(m=>m.user_id===id)?.display_name??'Opponent';
 return <details className="surrender-controls">
  <summary>Surrender This Ship</summary>
  <p>Offer {ship.label} as a prisoner. The ship remains on the map until the opponent accepts after power allocation.</p>
  {recipients.length>1&&<label>Receiving Player<select value={chosen} onChange={e=>setRecipient(e.target.value)}><option value="">Choose a player</option>{recipients.map(r=><option key={r.id} value={r.id}>{name(r.id)}</option>)}</select></label>}
  <button type="button" className="danger-action" disabled={busy||!chosen} onClick={()=>send({type:'surrender-offer',recipientId:chosen})}>Surrender</button>
 </details>;
}
export function SurrenderResponse({prompt,detail,send,busy}){
 const name=detail.members?.find(m=>m.user_id===prompt.from)?.display_name??'An opposing player';
 return <section className="panel surrender-response" role="alert">
  <p className="panel-eyebrow">Surrender Request</p><h2>Surrender Offered · {prompt.label}</h2>
  <p>{name} offers the ship as your prisoner. Accept to remove it from the battlefield.</p>
  <button type="button" disabled={busy} onClick={()=>send({type:'surrender-accept',shipId:prompt.shipId})}>Accept Surrender</button>
 </section>;
}
