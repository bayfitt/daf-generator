'use strict';
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {chromium}=require('playwright');
const env=process.env, port=env.PORT||'18080', url='http://127.0.0.1:'+port;
const child=spawn(process.execPath,['pdf-server.cjs'],{env:{...env,PORT:port},stdio:'inherit'});
const delay=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 let browser;
 try{
  for(let i=0;i<30;i++){if(await fetch(url).then(r=>r.ok,()=>false))break; if(i===29)throw Error('Server not ready'); await delay(50);}
  browser=await chromium.launch({chromiumSandbox:true,...(env.CHROMIUM_PATH?{executablePath:env.CHROMIUM_PATH}:{})});
  const page=await browser.newPage();
  await page.goto(url); await page.waitForFunction(()=>window.receipt?.pages>0,null,{timeout:8000});
  await page.locator('#v-commentary').uncheck(); await page.waitForFunction(()=>window.receipt?.pages>0);
  assert.equal(await page.locator('#v-main').isChecked(),true);
  const [dl]=await Promise.all([page.waitForEvent('download',{timeout:35000}),page.locator('#generate').click()]);
  assert.match(dl.suggestedFilename(),/\.pdf$/);
  const fp=await dl.path();assert.equal(require('fs').readFileSync(fp).subarray(0,5).toString(),'%PDF-');
 }finally{await browser?.close();child.kill();}
})().catch(e=>{console.error(e);process.exitCode=1});
