import assert from 'node:assert/strict';
// Normal setup now owns AI participant creation. Keep the former passive
// smoke fixtures passive instead of relying on the Basic AI UI default.
export async function createPassiveBrowserBattle(page){
 const created=page.waitForResponse(r=>r.url().endsWith('/api/games')&&r.request().method()==='POST');
 await page.getByRole('button',{name:'Create Battle',exact:true}).click();
 const response=await created;assert.equal(response.status(),201);const {id}=await response.json();
 const selector=page.getByLabel('AI Behaviour',{exact:true});
 await selector.selectOption('passive');
 const admitted=page.waitForResponse(r=>r.url().endsWith('/api/games/'+id+'/ai-player')&&r.request().method()==='POST');
 await page.getByRole('button',{name:'Add AI Player',exact:true}).click();
 assert.equal((await admitted).status(),201);
 await page.getByRole('heading',{name:'Fleet Selection And Deployment'}).waitFor();
 return id;
}
