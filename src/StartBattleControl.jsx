import React from 'react';
export default function StartBattleControl({reasons=[],error='',onStart,label='Start Battle With Saved Fleets'}){
 const id=React.useId();
 return <div className="battle-start-control"><button type="button" disabled={reasons.length>0} aria-describedby={id} onClick={onStart}>{label}</button><div id={id} aria-live="polite">{reasons.length>0&&<><p className="hint"><strong>Battle Cannot Start:</strong></p><ul>{reasons.map(reason=><li key={reason}>{reason}</li>)}</ul></>}{error&&<p className="error" role="alert"><strong>Start Battle Failed:</strong> {error}</p>}</div></div>;
}
