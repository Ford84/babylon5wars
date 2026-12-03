export function rollDie(sides){
 if(!Number.isInteger(sides)||sides<2||sides>1000)throw new RangeError('Invalid die');
 const b=new Uint32Array(1),limit=Math.floor(4294967296/sides)*sides;
 do crypto.getRandomValues(b);while(b[0]>=limit);return b[0]%sides+1;
}
// Shared dice port. Rules describe a roll; the battle runner owns interaction,
// persistence and randomness. Plain injected die functions still work in tests.
export function rollDice(die,sides,count=1,context={}){
 if(!Number.isInteger(sides)||sides<2||sides>1000||!Number.isInteger(count)||count<1||count>100)throw new RangeError('Invalid dice');
 const values=die.roll?die.roll(sides,count,context):Array.from({length:count},()=>die(sides,context));
 if(values.length!==count||values.some(n=>!Number.isInteger(n)||n<1||n>sides))throw new RangeError('Invalid dice result');
 return values;
}
export function scopedDice(die,context){
 const scoped=sides=>rollDice(die,sides,1,context)[0];scoped.interactive=die.interactive;
 scoped.roll=(sides,count,extra={})=>rollDice(die,sides,count,{...context,...extra});
 return scoped;
}
