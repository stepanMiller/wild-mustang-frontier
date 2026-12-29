import {serve} from '../tools/serve.mjs'
import {out,launch} from './browser.mjs'
import {addresses,porch} from '../src/land.js'
import assert from 'node:assert/strict'
const {server,url}=await serve(0,'src/game.js')
let browser
try{
 const active=await launch({viewport:{width:1088,height:716}})
 browser=active.browser
 const {page,errors}=active
 await page.goto(url+'?manual',{timeout:120000})
 await page.waitForFunction(()=>window.frontier?.ready||window.failure,null,{timeout:200000})
 if(await page.evaluate(()=>window.failure))throw Error(await page.evaluate(()=>window.failure))
 await page.locator('#walk').tap()
 await page.waitForFunction(()=>window.frontier.started&&!window.frontier.busy,null,{timeout:140000})
 for(const a of addresses){
    const pt=porch(a,4.39)
    const state=await page.evaluate(({pt,id})=>{
      const a=window.frontier,s=a.story,c=a.climate
      const warp=Math.hypot(pt.x-s.p.x,pt.z-s.p.z)>58
      a.ride.moveTo(pt.x,pt.z,0)
      c.hour=10.1
      c.changeWeather(0,true)
      if(warp)a.warm()
      a.frame(.022,true)
      return s.describe().kind
    },{pt,id:a.id})
    assert.equal(state,'door',a.id)
    await page.locator('#act').tap()
    const view=await page.evaluate(()=>{
      const a=window.frontier
      for(let j=0;j<13;j++)a.frame(.118)
      const room=a.town.houses.find(h=>h.a===a.story.visit?.house)
      return {view:room?.a.id,inside:a.town.inside?.id,angle:Math.abs(room?.doors[0]?.door.rotation.y),hidden:!a.hero.horse.body.visible,frozen:a.input.active===false}
    })
    assert.equal(view.view,a.id)
    assert.equal(view.inside,a.id)
    assert.ok(view.angle>1&&view.hidden&&view.frozen,JSON.stringify(view))
    await page.screenshot({path:out+'/'+(process.env.PREFIX||'room')+'-'+a.id+'.jpg',quality:92})
    if(a.id==='post'){
       await page.mouse.move(524,385)
       await page.mouse.down()
       await page.mouse.move(452,382,{steps:5})
       await page.mouse.up()
       assert.ok(await page.evaluate(()=>Math.abs(window.frontier.story.visit?.yaw)>.33))
    }
    await page.locator('#street').tap()
    const leave=await page.evaluate(pt=>{
       const a=window.frontier
       a.frame(.123)
       return !a.story.visit&&a.input.active&&a.hero.horse.body.visible&&Math.hypot(pt.x-a.story.p.x,pt.z-a.story.p.z)<.05
    },pt)
    assert.ok(leave,a.id)
    console.log('room',a.id,view.angle.toFixed(2))
    if(errors.length)break
 }
 const log=await page.evaluate(()=>window.frontier.journal.data)
 assert.equal(Object.keys(log.rooms).length,addresses.length)
 assert.ok(log.medals.guest)
 assert.equal(errors.length,0)
}finally{await browser?.close();server.close()}
