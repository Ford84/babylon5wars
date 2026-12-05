export const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
export const fail=(msg,status=400)=>json({error:msg},status);
export const readBody=async req=>{const b=await req.text();if(b.length>30000)throw Error('Request too large');return JSON.parse(b||'{}');};
export const originOk=req=>{const origin=req.headers.get('origin');return !origin||origin===new URL(req.url).origin;};
