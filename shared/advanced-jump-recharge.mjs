// Kitchen Sink §10.18.5 p207. Ordinary recharge is one turn per turn;
// at most three additional recharge points may be purchased per turn.
const check=(ok,m)=>{if(!ok)throw new RangeError(m)};
export function advancedRechargeChoices({jump,turn,cost,charge,available,operational=true}){
 const remaining=Math.max(0,(jump?.readyTurn??1)-turn);
 if(!operational||jump?.maintaining||!Number.isSafeInteger(cost)||cost<=0||!Number.isSafeInteger(charge)||!Number.isSafeInteger(available))return {remaining,maximum:0,cost:cost??0};
 return {remaining,maximum:Math.max(0,Math.min(3,remaining,Math.floor(charge/cost),Math.floor(available/cost))),cost};
}
export function purchaseAdvancedRecharge({jump,turn,cost,charge,available,operational=true,extra=0}){
 const options=advancedRechargeChoices({jump,turn,cost,charge,available,operational});
 check(Number.isSafeInteger(extra)&&extra>=0&&extra<=options.maximum,'Invalid or unaffordable advanced jump recharge');
 check(!extra||jump?.extraRechargeTurn!==turn,'Advanced jump recharge already purchased this turn');
 if(!extra)return {jump,payment:0};
 const previous=jump.extraRechargePoints??0;
 check(Number.isSafeInteger(previous)&&previous>=0,'Invalid saved jump recharge');
 return {jump:{...jump,readyTurn:jump.readyTurn-extra,extraRechargePoints:previous+extra,extraRechargeTurn:turn},payment:cost*extra};
}
export function advancedJumpDetonationRisk(marked,boxes,extraRechargePoints=0){
 check(Number.isSafeInteger(marked)&&marked>=0&&Number.isSafeInteger(boxes)&&boxes>0&&marked<=boxes&&Number.isSafeInteger(extraRechargePoints)&&extraRechargePoints>=0,'Invalid jump engine condition');
 // Source says multiply by number of extra recharge points across the
 // arming period. Zero and one both retain the normal base probability.
 return Math.min(100,Math.floor(marked*100/boxes*Math.max(1,extraRechargePoints)));
}
