import {serve} from '../tools/serve.mjs'
import {out,launch} from './browser.mjs'
const {server,url}=await serve(0,'src/game.js')
let browser
try{
 const a=await launch()
 const {page,errors}=a;browser=a.browser
 await page.goto(url+'?manual')
 await page.waitForFunction(()=>window?.frontier?.ready||window.failure,null,{timeout:160000})
 if(await page.evaluate(()=>window.failure))throw Error(await page.evaluate(()=>window.failure))
 const pic=async(label)=>{
   if(process.env.WEBKIT)await page.waitForTimeout(650)
   await page.screenshot({path:out+'/'+label+'.jpg',quality:94})
   console.log(label,await page.evaluate(()=>{const a=window.frontier,b=a.renderer.info;return [a.story.id,a.story.chat.id,b.render.calls,b.render.triangles,a.audio.ctx?.state,a.audio.failed]}))
 }
 const size=async(width,height)=>{
    await page.setViewportSize({width,height})
    await page.evaluate(()=>{window.frontier.resize();window.frontier.frame(.038,true)})
 }
 await pic('start')
 await size(852,393);await pic('phoneStart')
 await size(390,844);await pic('vertStart')
 await size(1194,834)
 await page.locator('#start').tap()
 await page.waitForFunction(()=>window.frontier.started&&!window.frontier.busy,null,{timeout:80000})
 await pic('first')
 for(const [n,frames] of [['scent',13],['warm',49],['pair',58],['touch',48]]){
   await page.evaluate(count=>{const a=window.frontier;for(let i=1;i<=count;i++){if(i%10===0||i===count)a.frame(.1);else a.story.advance(.1)}},frames)
   await pic(n)
 }
 await size(852,393);await pic('phoneHud')
 await size(390,844);await pic('vertHud')
 if(errors.length)process.exitCode=1
}finally{await browser?.close();server.close()}
