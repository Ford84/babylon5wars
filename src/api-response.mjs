// A platform timeout or proxy error can be HTML rather than the Worker JSON.
export async function readApiResponse(response){
 let value;
 try{value=await response.json();}catch{
  const e=new Error('The battle server returned an unexpected response (HTTP '+response.status+'). Refresh the battle to check its saved state before retrying.');
  e.status=response.status;throw e;
 }
 if(!response.ok){const e=new Error(value?.error||'Request Failed');e.status=response.status;throw e;}
 return value;
}
