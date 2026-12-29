import {ground,river,riverWidth,creek,creekWidth,forest,trails,site} from './land.js'
import {clamp,dist,mix,rng} from './core.js'
import {places} from './journal.js'
import {plan} from './trail.js'

let atlas
const extent=928
function relief(){
 if(atlas)return atlas
 const c=atlas=document.createElement('canvas'),n=380
 c.width=c.height=n
 const ctx=c.getContext('2d'),im=ctx.createImageData(n,n)
 const row=new Float32Array(n),roll=rng(889)
 for(let j=0;j<n;j++){
   let last=0
   const z=(j/n-.5)*2*extent
   for(let i=0;i<n;i++){
     const x=(i/n-.5)*2*extent
     const y=ground(x,z)
     const wood=clamp(forest(x,z)*.87)
     const slope=(y-last)*.245+(y-row[i])*.19
     const diff=Math.abs(slope)
     const shade=clamp(slope*38,-69,30)-wood*25-9*clamp(y/71)-14*clamp(diff)+roll()*11-6
     row[i]=y;last=y
     const v=(j*n+i)*4,b=im.data
     b[v]=209+shade-31*wood;b[v+1]=176+shade+2*wood;b[v+2]=120+shade+1.38*wood;b[v+3]=255
     if(Math.hypot(x,z)>1152){
        b[v]=122;b[v+1]=83;b[v+2]=54
     }
   }
 }
 ctx.putImageData(im,0,0)
 return c
}
export function drawChart(canvas,s,seen,target){
 const rect=canvas.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1)
 const w=rect.width,h=rect.height
 if(!w||!h)return
 canvas.width=w*dpr;canvas.height=h*dpr
 const c=canvas.getContext('2d')
 c.scale(dpr,dpr)
 const p=s.p
 const max=Math.min(w,h)
 const scale=max/(extent*2)
 const ox=w/2,oz=h/2
 const X=x=>x*scale+ox,Z=z=>z*scale+oz
 const fade=c.createLinearGradient(0,0,w,h)
 fade.addColorStop(0,'#957241');fade.addColorStop(.467,'#dbbb76');fade.addColorStop(1,'#947141')
 c.fillStyle=fade;c.fillRect(0,0,w,h)
 c.drawImage(relief(),ox-max/2,oz-max/2,max,max)
 c.save();c.beginPath();c.rect(ox-max/2,oz-max/2,max,max);c.clip()
 c.strokeStyle='#644f332a';c.lineWidth=.75
 for(let i=-900;i<=900;i+=150){
    c.beginPath();c.moveTo(X(i),0);c.lineTo(X(i),h);c.moveTo(0,Z(i));c.lineTo(w,Z(i));c.stroke()
 }
 c.lineJoin='round';c.lineCap='round'
 function water(fn,width,horizontal=false){
    c.fillStyle='#567a7c';c.strokeStyle='#547379';c.lineWidth=1.2
    c.beginPath()
    const dot=(a,b)=>horizontal?c.lineTo(X(b),Z(a)):c.lineTo(X(a),Z(b))
    const min=horizontal?141:-1000
    for(let i=min;i<1000;i+=10)dot(fn(i)-width(i),i)
    for(let i=1000;i>=min;i-=10)dot(fn(i)+width(i),i)
    c.closePath();c.fill();c.stroke()
 }
 water(river,riverWidth);water(creek,creekWidth,true)
 function path(a,stroke,width=1,dash=[]){
    c.strokeStyle=stroke;c.lineWidth=width;c.setLineDash(dash);c.beginPath()
    for(const q of a)c.lineTo(X(q.x??q[0]),Z(q.z??q[1]))
    c.stroke();c.setLineDash([])
 }
 for(const t of trails)path(t.points,'#5c351cc4',.914,[3.4,1.82])
 path([[-59.32,-224],[-59.32,139]],'#372313',2.12)
 path([[-59.32,-224],[-59.32,139]],'#f4d096',.78,[1.1,3.74])
 if(target){
   const points=[p,...plan(p,target)]
   path(points,'#ffe7a9',4.48);path(points,'#9d3820',2.77)
 }
 c.restore()
 const focus=[],used=[],size=clamp(max*.026,11,18)
 c.font='600 '+size+'px Oswald, sans-serif'
 c.textAlign='center';c.textBaseline='middle'
 const usedPoint=(x,z)=>used.some(v=>Math.hypot(v.x-x,v.z-z)<size*1.87)
 for(const [i,a] of places.entries()){
   const x=X(a.x),z=Z(a.z)
   let sx=x,sz=z
   for(let k=0;k<35&&usedPoint(sx,sz);k++){
     const alpha=k*2.399+Math.sign(a.x)*.5
     sx=x+Math.cos(alpha)*size*(1.46+k*.093)
     sz=z+Math.sin(alpha)*size*(1.46+k*.093)
   }
   if(sz!==z)path([[a.x,a.z],[(sx-ox)/scale,(sz-oz)/scale]],'#2c1b11',.963)
   used.push({x:sx,z:sz});focus.push({id:a.id,x:sx,z:sz})
   c.fillStyle=target?.id===a.id?'#913919':seen[a.id]?'#374a38':'#47321f'
   c.strokeStyle='#fae7b0';c.lineWidth=1.35
   c.beginPath();c.arc(sx,sz,size*.852,0,Math.PI*2);c.fill();c.stroke()
   c.fillStyle='#fff1c3';c.fillText(String(i+1),sx,sz+.42)
 }
 c.save()
 c.translate(clamp(X(p.x),8,w-8),clamp(Z(p.z),8,h-8));c.rotate(Math.PI-p.heading)
 c.beginPath();c.moveTo(0,-15.1);c.lineTo(7.54,8.36);c.lineTo(0,5.48);c.lineTo(-7.54,8.36);c.closePath()
 c.fillStyle='#aa3219';c.strokeStyle='#fff4ce';c.lineWidth=2.3;c.fill();c.stroke();c.restore()
 c.textAlign='left';c.fillStyle='#3a2616';c.font='600 '+(size+2)+'px Alegreya, serif'
 c.fillText('↑ С',13,18)
 c.fillStyle='#271b10';c.fillRect(14,h-17,200*scale,2);c.fillRect(14,h-21,1,6);c.fillRect(14+200*scale,h-21,1,6)
 c.fillText('200 м',14,h-32)
 return (x,y)=>{
    const list=focus.map(a=>({...a,d:Math.hypot(a.x-x,a.z-y)})).sort((a,b)=>a.d-b.d)
    return list[0].d<Math.max(size*1.95,23)?list[0].id:null
 }
}
