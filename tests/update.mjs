// Switch from a previous Pages worker while a ride is in progress.
// Optional PREVIOUS is an unpacked docs tree for the preceding release.
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
import {launch} from './browser.mjs'
const {url,server}=await serve()
let browser,prior=true
try{
 const prev=process.env.PREVIOUS
 const worker=await readFile('docs/sw.js','utf8')
 const old=prev?await readFile(join(prev,'sw.js'),'utf8'):worker.replace(/wmf-assets-[a-f0-9]+/,'wmf-assets-previous')
 const readVersion=s=>s.match(/wmf-assets-[a-z0-9]+/)[0]
 const before=readVersion(old),after=readVersion(worker)
 assert.notEqual(before,after)
 const code=prev?await readFile(join(prev,'frontier.js')):null
 const [normal]=server.listeners('request')
 server.off('request',normal)
 server.on('request',(req,res)=>{
    const data=prior&&(req.url==='/sw.js'?old:req.url==='/frontier.js'?code:null)
    if(!data){normal(req,res);return}
    res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-cache'})
    res.end(data)
 })
 const a=await launch({viewport:{width:1024,height:768}})
 const {page,errors}=a;browser=a.browser
 const ctx=page.context()
 const wait=async()=>page.locator('#offline').waitFor({timeout:160000})
 const tap=selector=>page.locator(selector).tap({timeout:25000})
 const keys=()=>page.evaluate(async()=>(await caches.keys()).filter(k=>k.startsWith('wmf-assets-')))
 await page.goto(url,{timeout:190000})
 await wait()
 assert.deepEqual(await keys(),[before])
 await page.reload({timeout:140000})
 await wait()
 await tap('#start')
 await tap('#skip')
 await tap('#act')
 const trail=async()=>page.waitForFunction(()=>document.querySelector('#headTitle').textContent==='Вслед за Ивой',null,{timeout:45000})
 await trail()
 await tap('.topLeft [data-do=pause]')
 await page.evaluate(()=>{
   window.originalTab=true
   navigator.serviceWorker.addEventListener('controllerchange',()=>{window.switched=true},{once:true})
 })
 prior=false
 await page.evaluate(async()=>{
    const reg=await navigator.serviceWorker.ready
    await reg.update()
 })
 // controllerchange can fire before activate.waitUntil has settled.
 await page.waitForFunction(()=>window.switched&&navigator.serviceWorker.controller?.state==='activated',null,{timeout:120000})
 assert.deepEqual(await keys(),[after])
 assert.ok(await page.evaluate(()=>window.originalTab&&!document.querySelector('#overlay').hidden))
 console.log('New cache ready without interrupting the ride',before,after)
 await ctx.setOffline(true)
 await tap('#page [data-do=cover]')
 await page.waitForFunction(()=>!window.originalTab&&!document.querySelector('#launch')?.hidden,null,{timeout:190000})
 assert.equal(await page.locator('#playText').textContent(),'Продолжить историю')
 await tap('#start')
 await trail()
 assert.deepEqual(errors,[])
 console.log('Offline after update',await page.locator('#headTitle').textContent())
}finally{await browser?.close();server.close()}
