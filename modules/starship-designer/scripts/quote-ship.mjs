#!/usr/bin/env node
import {readFileSync} from 'node:fs';
import {quoteShip,quoteChurio} from '../valuation/valuation-quote.mjs';
const [command,arg]=process.argv.slice(2);
try{
 let output;
 if(command==='--official'&&arg)output=quoteShip({mode:'official',hullId:arg});
 else if(command==='--churio'&&!arg)output=quoteChurio();
 else if(command==='--file'&&arg)output=quoteShip(JSON.parse(readFileSync(arg,'utf8')));
 else {console.error('Usage: node scripts/quote-ship.mjs --official HULL_ID | --churio | --file REQUEST.json');process.exitCode=2;}
 if(output)console.log(JSON.stringify(output,null,2));
}catch(e){console.error('Valuation request rejected: '+e.message);process.exitCode=1;}
