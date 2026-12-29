import {launch} from './browser.mjs'
import {serve} from '../tools/serve.mjs'
import {readFile} from 'node:fs/promises'
import packed from '../src/sound.json' with {type:'json'}
const {server,url}=await serve(0,null,'<!DOCTYPE html><button>Start</button>')
const {page,browser}=await launch()
try{
 const chunks=await Promise.all(packed['audio/names.mp3'].map(async ([file,a,b])=>(await readFile('docs/'+file)).subarray(a,b)))
 const bytes=Buffer.concat(chunks)
 await page.route('**/sample.mp3',route=>route.fulfill({body:bytes,contentType:'audio/mpeg'}))
 await page.goto(url)
 await page.evaluate(({data,path})=>{
   const keys=['AudioContext','webkitAudioContext','OfflineAudioContext','Audio','HTMLAudioElement','indexedDB','caches','navigator','WebGL2RenderingContext']
   window.features=Object.fromEntries(keys.map(k=>[k,typeof window[k]]))
   features.sw='serviceWorker' in navigator
   const ab=Uint8Array.from(atob(data),c=>c.charCodeAt(0))
   const urls={test:path,http:'./sample.mp3',data:'data:audio/mpeg;base64,'+data,blob:URL.createObjectURL(new Blob([ab],{type:'audio/mpeg'})),file:URL.createObjectURL(new File([ab],'names.mp3',{type:'audio/mpeg'}))}
   window.channels={}
   document.querySelector('button').onclick=()=>{
    for(const [kind,url] of Object.entries(urls)){
      const a=channels[kind]=new Audio()
      features[kind]={}
      features[kind].can=a.canPlayType('audio/mpeg')
      a.src=url
      a.onloadedmetadata=()=>features[kind].duration=a.duration
      a.onplaying=()=>features[kind].played=true
      a.onerror=()=>features[kind].err=[a.error.code,a.error.message]
      a.play().catch(e=>features[kind].msg=e.message)
    }
   }
 },{data:bytes.toString('base64'),path:packed['audio/names.mp3'][0][0]})
 await page.locator('button').tap()
 await page.waitForTimeout(2400)
 console.log(await page.evaluate(()=>{for(const [k,a] of Object.entries(channels))features[k].time=a.currentTime;return features}))
}finally{await browser.close();server.close()}
