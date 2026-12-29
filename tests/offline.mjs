import {serve} from '../tools/serve.mjs'
import {launch,out} from './browser.mjs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {stat,readFile} from 'node:fs/promises'
const {server,url}=await serve()
let browser
try{
 const a=await launch({viewport:{width:1024,height:768}})
 const {page,errors}=a;browser=a.browser
 const ctx=page.context(),remote=process.env.URL
 const base=remote||url,origin=new URL(base).origin
 const outside=[]
 page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(origin+'/'))outside.push(r.url().split('?')[0])})
 const first=async target=>{
   const start=Date.now()
   if(target)await page.goto(target,{timeout:180000})
   else await page.reload({timeout:190000})
   await page.waitForFunction(()=>document.querySelector('#problem')||!document.querySelector('#launch')?.hidden,null,{timeout:240000})
   if(await page.locator('#problem').count())throw Error(await page.locator('#problem').textContent())
   console.log('Loaded',target?.slice(0,39)||'offline reload',Date.now()-start,'ms')
   assert.equal(await page.evaluate(()=>typeof window.frontier),'undefined')
   assert.equal(await page.locator('canvas').count(),1)
 }
 const go=async()=>{
   await page.locator('#start').tap()
   await page.locator('#skip').waitFor({timeout:80000})
   await page.waitForFunction(()=>!document.querySelector('#speech').hidden,null,{timeout:25000})
   console.log('Narration',await page.locator('#phrase').innerText())
   await page.locator('#skip').tap()
   await page.locator('#act').waitFor({timeout:20000})
   assert.equal(await page.locator('#act').innerText(),'Коснуться')
   await page.locator('#act').tap()
   await page.waitForFunction(()=>document.querySelector('#headTitle')?.textContent==='Вслед за Ивой',null,{timeout:45000})
   await page.locator('.topLeft [data-do=pause]').tap()
   await page.locator('#overlay [data-do=settings]').tap()
   const sub=page.locator('[data-key=subtitles]')
   await sub.uncheck()
   assert.equal(await sub.isChecked(),false)
   await page.locator('#overlay header button').tap()
   await page.locator('.topLeft [data-do=pause]').tap()
   await page.locator('[data-do=cover]').tap()
   await page.waitForFunction(()=>document.querySelector('#playText').textContent.startsWith('Продолжить'))
   await page.locator('#start').tap()
   await page.waitForFunction(()=>!document.querySelector('#gameplay').hidden&&document.querySelector('#headTitle')?.textContent==='Вслед за Ивой')
   console.log('Resumed',await page.locator('#headTitle').innerText())
 }
 if(!process.env.ONLY_FILE){
   await first(base)
   const offline=await page.locator('#offline').isVisible({timeout:18000})
   if(!offline)await page.locator('#offline').waitFor({timeout:120000})
   const files=await page.evaluate(async()=>{
     const [key]=(await caches.keys()).filter(n=>n.startsWith('wmf-assets-'))
     return (await (await caches.open(key)).keys()).length
   })
   assert.ok(files>=120)
   console.log('Cached',files)
   await ctx.setOffline(true)
   await first()
   const prior=errors.length
   const ranges=await page.evaluate(async()=>{
     const id=(await caches.keys()).find(k=>k.startsWith('wmf-assets-'))
     const file=(await (await caches.open(id)).keys()).find(r=>r.url.includes('/sound/isaacWait.'))
     const source=new Uint8Array(await (await fetch(file.url)).arrayBuffer()),n=source.length
     const results=[]
     for(const [range,start,end] of [['0-1',0,2],['148-251',148,252],['-157',n-157,n],['1725-',1725,n],[n+'-',n,n]]){
       const resp=await fetch(file.url,{headers:{Range:'bytes='+range}})
       const data=new Uint8Array(await resp.arrayBuffer())
       results.push(resp.status===(start===n?416:206)&&data.length===end-start&&data.every((v,i)=>v===source[start+i]))
     }
     return results
   })
   console.log('Offline audio range requests',ranges)
   assert.ok(ranges.every(Boolean))
   // Chromium reports our intentional out-of-bounds request in the console.
   // Ignore that one 416 only after checking the actual bytes and status.
   const expected=errors.findIndex((s,i)=>i>=prior&&s.includes('Failed to load resource')&&s.includes('416'))
   if(expected>=0)errors.splice(expected,1)
   await go()
 }
 if(!remote&&!process.env.NO_FILE){
   await ctx.setOffline(true)
   await first(pathToFileURL(process.env.STANDALONE||'test-results/Standalone.html').href)
   await go()
 }
 console.log('External requests',outside.length,'errors',errors.length)
 assert.equal(outside.length,0)
 assert.equal(errors.length,0)
}finally{await browser?.close();server.close()}
