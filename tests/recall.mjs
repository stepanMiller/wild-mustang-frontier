import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
import {out,launch} from './browser.mjs'
const {server,url}=await serve(0,'src/game.js')
let browser
try{
 const a=await launch({viewport:{width:1024,height:768}})
 const {page,errors}=a;browser=a.browser
 await page.goto(url+'?manual',{timeout:160000})
 await page.waitForFunction(()=>window.frontier?.ready||window.failure,null,{timeout:180000})
 if(await page.evaluate(()=>window.failure))throw Error(await page.evaluate(()=>window.failure))
 const tap=async selector=>page.locator(selector).tap({timeout:5000})
 const inside=what=>tap('#page [data-do="'+what+'"]')
 const back=()=>tap('#overlay header button')
 await tap('#start')
 await page.waitForFunction(()=>window.frontier.started&&!window.frontier.busy)
 const state=()=>page.evaluate(()=>{
   const a=window.frontier,s=a.story,c=s.chat,au=a.audio
   return {scene:s.id,t:s.time,line:c.id,voiceTime:c.time,dialog:a.dialog,active:a.input.active,photo:a.photo,
      engine:au.media?au.media.paused?'suspended':'running':au.ctx.state,
      review:au.review?.id||'',cursor:au.review?.clock?.()||0,subtitle:document.querySelector('#phrase').innerText}
 })
 await page.evaluate(()=>{const a=window.frontier;for(let i=0;i<28;i++)a.frame(.187)})
 await tap('#letterbox [data-do=pause]')
 await inside('journal')
 await inside('lines')
 const before=await state()
 assert.equal(before.line,'warm')
 const row=id=>'#page .history[data-value="'+id+'"]'
 await tap(row('scent'))
 await page.waitForTimeout(475)
 const listen=await state()
 console.log(before,listen)
 assert.equal(listen.dialog,'lines')
 assert.equal(listen.review,'scent')
 assert.ok(listen.cursor>0)
 assert.equal(listen.engine,'suspended')
 assert.equal(listen.t,before.t);assert.equal(listen.voiceTime,before.voiceTime)
 await page.screenshot({path:out+'/voices-'+(process.env.WEBKIT?'wk':'cr')+'.jpg',quality:92})
 await tap(row('warm'))
 await page.waitForTimeout(280)
 assert.equal((await state()).review,'warm')
 await tap(row('warm'))
 assert.equal((await state()).review,'')
 await tap(row('scent'))
 await back()
 assert.equal((await state()).review,'')
 await back()
 await page.waitForTimeout(250)
 const resumed=await state()
 console.log('after',resumed)
 assert.equal(resumed.engine,'running');assert.equal(resumed.line,before.line);assert.equal(resumed.voiceTime,before.voiceTime)
 await tap('#skip')
 await page.evaluate(()=>window.frontier.frame(.038))
 await tap('#gameplay [data-do=photo]')
 await tap('#photoTools [data-do=shoot]')
 await inside('back')
 await page.waitForTimeout(150)
 assert.ok((await state()).photo)
 assert.equal((await state()).engine,'suspended')
 await tap('#photoTools [data-do=back]')
 await page.waitForTimeout(180)
 assert.equal((await state()).engine,'running')
 assert.ok((await state()).active)
 assert.deepEqual(errors,[])
 console.log('scene, journal, resume, photo and playback OK')
}finally{await browser?.close();server.close()}
