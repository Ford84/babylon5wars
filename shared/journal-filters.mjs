// Filter only the event data already visible to this player.
export function eventUnitIds(event){
 const p=event.public??{},ids=new Set();
 const add=id=>{if(typeof id==='string')ids.add(id);};
 for(const key of ['shipId','unitId','targetId','attackerId','carrierId','scoutId','sourceId'])add(p[key]);
 if(Array.isArray(p.shipIds))for(const id of p.shipIds)add(id);
 for(const list of [p.attacks,p.outcomes,p.allocations])if(Array.isArray(list))for(const item of list){
  for(const key of ['shipId','unitId','targetId','attackerId'])add(item?.[key]);
 }
 return [...ids];
}
export function filterJournalEvents(events,{turn='',ship='',player='',type=''}={},ships=[]){
 const owners=new Map(ships.map(s=>[s.id,s.owner_id]));
 return events.filter(e=>{
  const ids=eventUnitIds(e);
  return (!turn||String(e.turn)===String(turn))&&(!ship||ids.includes(ship))&&
   (!player||e.actor_id===player||ids.some(id=>owners.get(id)===player))&&(!type||e.event_type===type);
 });
}
