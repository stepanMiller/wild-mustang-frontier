import {chromium,webkit} from 'playwright'
import {existsSync} from 'node:fs'
import {mkdir} from 'node:fs/promises'
export const out=process.env.ARTIFACTS||'test-results'
export async function launch(config={}){
 await mkdir(out,{recursive:true})
 const system='C:/Program Files/Google/Chrome/Application/chrome.exe'
 const engine=process.env.WEBKIT?webkit:chromium
 const browser=await engine.launch(engine===webkit?{}:{
   executablePath:process.env.BROWSER||(existsSync(system)?system:undefined),
   args:['--use-gl=angle',...(process.platform==='win32'?['--use-angle=d3d11']:[]),'--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']
 })
 const page=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:1,...config})
 const errors=[]
 page.on('pageerror',err=>{errors.push(err.message);console.error('PAGE ERROR',err.stack?.slice(0,1550))})
 page.on('console',m=>{
   const msg=m.text()
   if(m.type()==='error')errors.push(msg)
   if(!msg.includes('ReadPixels')&&!msg.includes('GPU stall'))console.log('WEB',msg.slice(0,2500))
 })
 page.on('requestfailed',r=>{console.error('REQUEST',r.url(),r.failure()?.errorText)})
 return {page,browser,errors}
}
