import {serve} from '../tools/serve.mjs'
import {out,launch} from './browser.mjs'
import {writeFile} from 'node:fs/promises'
const {server,url}=await serve(0,'tests/studio.js','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>@font-face{font-family:Rye;src:url(fonts/rye-latin-400-normal.woff2)}@font-face{font-family:Oswald;src:url(fonts/oswald-latin-wght-normal.woff2);font-weight:100 900}</style><body style="margin:0"><span style="font-family:Rye;position:fixed;opacity:0">F</span><span style="font-family:Oswald;position:fixed;opacity:0">F</span><script src="frontier.js"></script>')
let browser
try{
 const active=await launch()
 browser=active.browser;const {page,errors}=active
 await page.goto(url+'?q='+(process.env.Q||1),{timeout:120000})
 await page.waitForFunction(()=>window.ready||window.failure,null,{timeout:180000})
 const fail=await page.evaluate(()=>window.failure)
 if(fail)throw Error(fail)
 const list=JSON.parse(process.env.SHOTS||'null')||{
   prairie:{yaw:1.31,course:.02,n:14,up:1.38,fov:35},
   gold:{yaw:.67,course:2.32,hour:17.45,d:5.5,up:1.36},
   valley:{yaw:0,course:3.14,d:8,up:3.6,aim:1.6,fov:55},
   river:{x:112,z:37,yaw:-1.56,d:8,up:3,course:1.45,hour:13.4},
   pine:{x:321,z:-370,yaw:3.35,hour:14,course:.09,d:7,up:2},
   mesa:{x:-399,z:-200,yaw:-1.37,hour:16.1,course:1.87,d:7,up:2.1}
 }
 for(const [label,state] of Object.entries(list)){
   const metrics=await page.evaluate(s=>window.shot(s),state)
   const image=await page.evaluate(()=>window.image())
   await writeFile(out+'/'+label+'.jpg',Buffer.from(image,'base64'))
   console.log(label,metrics.ms,metrics.calls,metrics.triangles,metrics.mem.geometries)
   if(errors.length)break
 }
 if(errors.length)process.exitCode=1
}finally{await browser?.close();server.close()}
