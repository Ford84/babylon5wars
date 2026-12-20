import {liveShip,failBattle,recordBattleEvent} from './battle-state-access.mjs';

export function surrenderPrompt(s){
 if(s.phase!=='power'||!s.surrenderOffers?.length)return null;
 const owners=new Set(s.ships.filter(x=>liveShip(x,s.turn)).map(x=>x.owner_id));
 if(![...owners].every(id=>s.locks[id]))return null;
 return s.surrenderOffers.find(o=>o.status==='offered')??null;
}
export function offerSurrender(s,ship,playerId,recipientId){
 if(s.phase!=='power'||ship.owner_id!==playerId||!liveShip(ship,s.turn)||s.unitPhaseLocks?.[ship.id])failBattle('Surrender is available before this ship commits power');
 if(!s.ships.some(x=>x.owner_id===recipientId&&x.owner_id!==playerId&&liveShip(x,s.turn)))failBattle('Choose a surviving opposing player');
 s.surrenderOffers??=[];
 if(s.surrenderOffers.some(o=>o.shipId===ship.id&&o.status==='offered'))failBattle('Surrender already offered');
 s.surrenderOffers.push({shipId:ship.id,from:playerId,to:recipientId,turn:s.turn,status:'offered'});
}
export function acceptSurrender(s,playerId,shipId){
 const offer=surrenderPrompt(s);
 if(!offer||offer.to!==playerId||offer.shipId!==shipId)failBattle('No surrender awaiting your acceptance');
 const ship=s.ships.find(x=>x.id===shipId&&x.owner_id===offer.from);
 if(!ship||!liveShip(ship,s.turn))failBattle('Surrendered ship is unavailable');
 offer.status='accepted';ship.withdrawn=true;
 ship.public_state={...ship.public_state,surrender:{to:playerId,turn:s.turn}};
 recordBattleEvent(s,'ship_surrendered',{shipId,from:offer.from,prisonerOf:playerId});
}
