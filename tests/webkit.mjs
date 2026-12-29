import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
import {out,launch} from './browser.mjs'
import {writeFile} from 'node:fs/promises'
const {server,url}=await serve(0,'src/game.js')
let browser
try{
 const a=await launch({viewport:{width:998,height:724}})
 const {page,errors}=a;browser=a.browser
 await page.goto(url+'?manual',{timeout:170000})
 await page.waitForFunction(()=>window.frontier?.ready||window.failure,null,{timeout:190000})
 if(await page.evaluate(()=>window.failure))throw Error(await page.evaluate(()=>window.failure))
 for(let i=0;i<3;i++){
   if(i===1){
     await page.locator('#start').tap()
     await page.waitForFunction(()=>window.frontier.started&&!window.frontier.busy)
   }
   if(i===2)await page.locator('#skip').tap()
   const result=await page.evaluate(i=>{
      const a=window.frontier
      for(let k=0;k<8;k++)a.frame(.15)
      const gl=a.renderer.getContext(),c=a.renderer.domElement
      const mask=new Uint8Array(4*4*4)
      gl.readPixels(450,340,4,4,gl.RGBA,gl.UNSIGNED_BYTE,mask)
      const dbg=gl.getExtension('WEBGL_debug_renderer_info')
      const meta={renderer:dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):'',power:gl.getContextAttributes().powerPreference,buf:Array.from(mask.slice(0,16)),err:gl.getError(),lost:gl.isContextLost(),box:c.getBoundingClientRect().toJSON(),op:getComputedStyle(c).opacity}
      return {meta,img:c.toDataURL('image/jpeg',.92).split(',')[1]}
   },i)
   // Cold media startup can exceed a single fixed sleep. Require the
   // actual clocks of all three tracks to advance together before skipping.
   if(i===1){
      await page.waitForFunction(()=>{
        const a=window.frontier.audio
        if(!a.media)return a.ctx?.state==='running'&&a.ctx.currentTime>0
        return ['voices','music','air'].every(k=>{
           const el=a.media.ch[k]
           return !el.paused&&el.currentTime>.075&&!el.error
        })
      },null,{timeout:9000})
   }else await page.waitForTimeout(350)
   await writeFile(out+'/wk-'+i+'.jpg',Buffer.from(result.img,'base64'))
   await page.screenshot({path:out+'/wk-ui'+i+'.jpg',quality:90})
   const state=await page.evaluate(()=>{const a=window.frontier.audio;return a.media?Object.values(a.media.ch).map(c=>[c.paused,c.currentTime,c.error?.code]):a.ctx?.state})
   console.log('Image',i,result.img.length,'audio',state)
   assert.ok(result.img.length>65000&&result.meta.buf.some((b,i)=>i%4!==3&&b>5))
   assert.ok(!result.meta.lost&&result.meta.err===0)
   if(i===1&&Array.isArray(state))assert.ok(state.slice(0,3).every(([,t,e])=>t>0&&!e),'Expected narration, score and ambient playback')
 }
 if(errors.length)process.exitCode=1
}finally{await browser?.close();server.close()}
