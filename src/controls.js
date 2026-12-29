import {clamp} from './core.js'
export class Controls{
 constructor(app){
  this.app=app;this.joy=null;this.drag=new Map();this.keys=new Set()
  this.dx=0;this.dy=0;this.fast=false;this.active=false;this.basis=null
  const pad=this.pad=document.querySelector('#pad')
  const knob=this.knob=document.querySelector('#knob')
  pad.addEventListener('pointerdown',e=>{
    if(this.joy!==null||!this.active)return
    e.preventDefault();e.stopPropagation()
    this.joy=e.pointerId;pad.setPointerCapture(e.pointerId)
    const rect=pad.getBoundingClientRect()
    this.originX=rect.left+rect.width*.5;this.originY=rect.top+rect.height*.5
    this.range=rect.width*.342;this.basis=app.lens.yaw
    pad.classList.add('held')
    this.move(e)
  })
  pad.addEventListener('pointermove',e=>this.move(e))
  const stop=e=>{if(e.pointerId===this.joy)this.release()}
  for(const k of ['lostpointercapture','pointercancel','pointerup'])pad.addEventListener(k,stop)
  const canvas=app.renderer.domElement
  canvas.addEventListener('pointerdown',e=>{
    if(!this.active&&!app.photo&&!app.story?.visit)return
    e.preventDefault();canvas.setPointerCapture(e.pointerId)
    this.drag.set(e.pointerId,{x:e.clientX,y:e.clientY})
  })
  canvas.addEventListener('pointermove',e=>{
    const entry=this.drag.get(e.pointerId)
    if(!entry||!this.active&&!app.photo&&!app.story?.visit)return
    const dx=e.clientX-entry.x,dy=e.clientY-entry.y
    const view=app.story?.visit
    if(view){
       view.touched=true
       view.yaw=clamp(view.yaw-dx*.0059,-1.17,1.17)
       view.pitch=clamp(view.pitch+dy*.0046,-.61,.685)
    }else if(this.drag.size>1){
      const other=Array.from(this.drag.values()).find(q=>q!==entry)
      const a=Math.hypot(entry.x-other.x,entry.y-other.y)
      const b=Math.hypot(e.clientX-other.x,e.clientY-other.y)
      if(b>8)app.lens.zoom(a/b)
    }else{
      app.lens.drag(dx,dy)
      if(this.joy!==null&&this.dy>.47)this.basis=app.lens.yaw
    }
    entry.x=e.clientX;entry.y=e.clientY
  })
  for(const k of ['lostpointercapture','pointercancel','pointerup'])canvas.addEventListener(k,e=>this.drag.delete(e.pointerId))
  canvas.addEventListener('wheel',e=>{
    if(this.active||app.photo){e.preventDefault();app.lens.zoom(Math.exp(e.deltaY*.001))}
  },{passive:false})
  const hotkeys={KeyM:'map',KeyJ:'journal',KeyH:'help',KeyP:'photo',KeyF:'call',Space:'jump',KeyC:'camera',KeyE:'action',KeyQ:'bow',KeyR:'repeat',KeyB:'fast',Escape:'back',KeyV:'sound',KeyG:'guide'}
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return
    if(e.code==='Enter'&&!e.repeat&&e.target===document.body){app.handle(app.started?'action':'play');return}
    if(hotkeys[e.code]){
      if(e.repeat)return
      if(e.code==='Space'&&document.activeElement?.tagName==='BUTTON')return
      e.preventDefault();app.handle(hotkeys[e.code])
    }
    if(this.active&&['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','ControlLeft'].includes(e.code)){
      e.preventDefault()
      if(this.basis===null)this.basis=app.lens.yaw
      this.keys.add(e.code)
    }
  })
  window.addEventListener('keyup',e=>{
    this.keys.delete(e.code)
    if(!this.keys.size&&this.joy===null)this.basis=null
  })
  window.addEventListener('blur',()=>this.reset())
  document.addEventListener('visibilitychange',()=>{if(document.hidden)this.reset()})
  document.addEventListener('contextmenu',e=>e.preventDefault())
  document.addEventListener('gesturestart',e=>e.preventDefault())
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-do]')
    if(!b||b.disabled)return
    if(e.detail>0)b.blur()
    app.handle(b.dataset.do,b.dataset.value,b)
  })
 }
 move(e){
   if(e.pointerId!==this.joy)return
   let dx=(e.clientX-this.originX)/this.range,dy=(this.originY-e.clientY)/this.range
   const norm=Math.max(1,Math.hypot(dx,dy))
   this.dx=dx/norm;this.dy=dy/norm
   this.knob.style.transform='translate('+this.dx*this.range+'px,'+(-this.dy*this.range)+'px)'
 }
 release(){
   this.joy=null;this.basis=null;this.dx=0;this.dy=0;this.pad.classList.remove('held')
   this.knob.style.transform=''
 }
 reset(){
   this.keys.clear();this.release();this.drag.clear()
 }
 get input(){
   if(!this.active)return {power:0}
   const key=(a,b)=>this.keys.has(a)||this.keys.has(b)?1:0
   const x=this.dx+key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')
   const y=this.dy+key('KeyW','ArrowUp')-key('KeyS','ArrowDown')
   let norm=Math.hypot(x,y)
   const power=clamp((norm-.096)/.904)
   const base=this.basis??this.app.lens.yaw
   return {power,heading:base-Math.atan2(x,y),fast:this.fast||!!key('ShiftLeft','ShiftRight'),slow:this.keys.has('ControlLeft')}
 }
}
