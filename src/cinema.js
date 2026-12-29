import {ground,WATER} from './land.js'
import {ease,mix,smooth,clamp,turn,dist} from './core.js'
import {bearing} from './dialogue.js'
const midpoint=(a,b,k=.5)=>({x:mix(a.x,b.x,k),y:mix(a.y,b.y,k),z:mix(a.z,b.z,k)})
const anchor=(x,z)=>({x,y:ground(x,z),z})
const faceY=a=>a.riding?2.019:a.kind==='person'?(a.size||1)*(a.id==='nora'||a.id==='rose'||a.id==='may'?1.391:1.46):a.id==='mist'?.885:1.39
const axis=(a,b)=>bearing(a,b)+Math.PI/2
const view={hideHorse:false,inside:false}
export class Cinema{
 constructor(camera){
   this.camera=camera
   this.cut='';this.black=0
 }
 place(at,yaw,range,eye,high,angle,dx=0,dz=0,arc=.105){
   const t=this.drift,cam=this.camera
   yaw+=t*arc
   range*=1.031-t*.046
   const x=at.x+Math.sin(yaw)*range,z=at.z+Math.cos(yaw)*range
   const y=Math.max(at.y+eye+.057*Math.sin(t*2.961),ground(x,z)+.29,WATER+.34)
   cam.position.set(x,y,z)
   cam.lookAt(at.x+dx,at.y+high,at.z+dz)
   const scale=clamp(Math.pow(1.31/cam.aspect,.85),1,1.878)
   cam.fov=2*Math.atan(Math.tan(angle*Math.PI/360)*scale)*180/Math.PI
   cam.updateProjectionMatrix()
 }
 portrait(a,b,side=.53,d=3.72,fov=24.74){
   const h=faceY(a),angle=b?bearing(a,b):a.heading
   const offset=clamp(turn(a.heading,angle),-.721,.721)
   const look=a.heading+offset*.64
   const lead=a.riding?.16:.147
   this.place(a,look+side,d,h-.067,h-.036,fov,Math.sin(look)*lead,Math.cos(look)*lead,side<0?.126:-.133)
 }
 pair(a,b,side=1,d=5.17,w=1,angle=32,bias=.5,eye=0){
   const central=midpoint(a,b,bias)
   const y=(faceY(a)+faceY(b))*.5
   const range=Math.max(d,(dist(a,b)*.751+1.23)*w/Math.tan(angle*Math.PI/360)/Math.min(1.6,Math.max(1.24,this.camera.aspect)))
   this.place(central,axis(a,b)+(side<0?Math.PI:0)+(Math.abs(side)-1)*.247,range,eye||y+.035,y-.17,angle,0,0,.122)
 }
 intro(p,t){
   const cam=this.camera
   this.drift=Math.sin(.113*t)*.503
   const portrait=cam.aspect<1
   this.place(p,.162,portrait?8.01:7.96,1.37,portrait?1.209:1.089,portrait?22:25.86,-.822,.416,.193)
   cam.setViewOffset(innerWidth,innerHeight,portrait?0:-innerWidth*.194,portrait?innerHeight*.027:0,innerWidth,innerHeight)
   cam.updateProjectionMatrix()
   return view
 }
 frame(story,front){
   const cam=this.camera,c=story.chat,m=story.roles,a=story.p
   if(cam.view?.enabled)cam.clearViewOffset()
   const {ward:w,ned:n,nora:g,rose:r,ben:b,clay:k,may:h,isaac:i,mist:f,willow:v}=m
   const shot=c.cue?.shot||''
   const e=front.train,ratio=c.ratio
   this.cut=shot;this.drift=smooth(-.23,1.24,ratio)-.5
   this.black=0
   switch(shot){
     case 'field':this.place(a,.278,12.231,2.346,1.224,27.63,-.67,.234,.214);this.black=1-smooth(0,.226,ratio);break
     case 'muzzle':this.place(a,.245,4.77,1.289,1.411,18.68,-.899,.622,.053);break
     case 'pair':this.place(a,.095,6.847,1.35,.983,26.56,-.889,.365,.171);break
     case 'willow':this.place(a,-.272,7.61,1.576,1.318,27,-.462,.143);break
     case 'rainwide':this.place(a,-.321,13.42,4.43,1.482,44,-5.63,0,-.173);break
     case 'arrive':this.portrait(w,n,.424,5.387,33);break
     case 'nedWet':this.portrait(n,a,-.467,4.813,29);break
     case 'river':this.pair(w,a,-1.98,8,.97,37,.435,2);break
     case 'circle':this.pair(a,n,1.37,7.83,.938,36,.64,2.286);break
     case 'family':this.pair(a,f,1.8,6.87,1,29.73);this.black=smooth(.43,1,ratio);break
     case 'dark':this.black=1;break
     case 'fort':this.place(a,.449,10.17,5.68,1.42,39,2.46,-4.97,.153);this.black=1-smooth(0,.237,ratio);break
     case 'order':this.place(anchor(-155.37,-113.66),3.398,4.684,1.377,1.241,27.66,-.013,-.038);break
     case 'rattle':this.place(n,-2.43,3.19,1.476,1.332,24.4,-.161,0,-.09);break
     case 'foal':this.place(f,-.811,5.348,1.196,.829,27.28,-.17,0,.177);break
     case 'chase':this.place(n,1.092,6.214,2.264,1.592,32.91,0,-.319,.159);break
     case 'stand':this.portrait(w,n,-.531,5.18,29.466);break
     case 'camp':this.place(a,-1.86,5.897,2.855,1.281,43,7.518,.615);break
     case 'seen':this.pair(g,r,1.23,5.96,1,24,.38,1.452);break
     case 'women':this.pair(g,r,1.69,5.67,1,24,.6,1.39);break
     case 'reach':this.portrait(g,a,.58,3.65,22.358);break
     case 'close':this.portrait(r,g,.361,3.89,24.163);break
     case 'orchardWide':case 'orchard':case 'orchardBite':{
       // The player can approach the moving girl from any direction.
       const center=midpoint(a,g,shot==='orchardWide'?.45:.668)
       const start=axis(g,a),reach=shot==='orchardWide'?6.7:shot==='orchard'?4.31:3.54
       const focus={...midpoint(a,g,.56),y:center.y+1.31}
       const clearance=(yaw,r)=>{
         const ux=Math.sin(yaw),uz=Math.cos(yaw)
         const ray={x:focus.x+ux*r,y:focus.y+.13,z:focus.z+uz*r}
         const free=story.ride.space.camera(focus,ray)
         const {x,z}=front.fire
         const t=clamp((x-focus.x)*ux+(z-focus.z)*uz,0,r)
         const fire=Math.hypot(focus.x+ux*t-x,focus.z+uz*t-z)
         return Math.min(free,fire<1.07?Math.max(.24,(t-.851)/r):1)
       }
       // Choose a side against the widest shot. Keep the eyeline consistent
       // across cuts, even when the player stopped beside a tent or a fire.
       let yaw=start-.15
       if(clearance(yaw+Math.PI,6.7)>clearance(yaw,6.7)+.036)yaw+=Math.PI
       const extent=Math.max(.47,clearance(yaw,reach))
       const angle=shot==='orchardWide'?32:shot==='orchard'?24.1:21.5
       this.place(center,yaw,reach*extent,1.47,shot==='orchardWide'?1.02:1.286,angle/extent,0,0,shot==='orchardBite'?-.165:.109)
       break
     }
     case 'hello':this.place(midpoint(a,g),-.137,4.871,1.283,1.277,24.34,.17,0,.131);break
     case 'fruit':this.place(midpoint(a,g),-.399,3.72,1.27,1.362,20.88,.32,.046,-.129);break
     case 'looking':this.pair(g,r,1.24,6.5,1,26,.65,1.45);break
     case 'nora':this.portrait(g,a,-.52,4.735,23.77);break
     case 'valley':case 'road':this.pair(a,g,-1.62,7,.967,31,.59,1.714);break
     case 'engine':this.place(e,-.84,14.35,2.13,2.161,39.34,0,-.662,.14);break
     case 'visitor':this.place(h,-.481,3.852,1.438,1.329,22.611,.036,.045);break
     case 'signal':this.place(midpoint(i,h),-.317,4.843,1.515,1.265,27.66,.088,-.054,.139);break
     case 'brass':this.place(anchor(-52.6,1.7),2.591,3.811,1.643,2.12,35,0,.039,.131);break
     case 'time':this.place(i,.576,3.34,1.32,1.312,24.68,0,.153);break
     case 'fence':this.place(i,.703,4.233,1.62,1.291,24.484,.26,.104,-.124);break
     case 'flag':this.place(anchor(-62.19,3.495),-.562,7.83,4.767,3.746,33,.548,0,.175);break
     case 'brake':this.place(e,-.847,12.977,1.637,2.024,44.5,0,1.439,-.195);break
     case 'corral':this.place(midpoint(b,k),1.986,4.187,1.51,1.383,27,0,.12,-.098);break
     case 'count':this.place(c.actor,2.152,3.212,1.469,1.358,23.448,0,.115,.073);break
     case 'calf':this.place(f,1.566,5.677,1.158,.963,23.34,.073,.127,-.152);break
     case 'rope':this.portrait(g,a,-.663,3.82,24.632);break
     case 'lock':this.portrait(b,a,-.116,4.39,26.77);break
     case 'swing':this.place(anchor(-78.996,16),2.994,8.679,2.827,1.406,37,-.148,.437,-.144);break
     case 'willowGate':this.place(v,3.42,6.439,1.323,1.245,24.71,.014,.15,-.171);break
     case 'run':this.portrait(g,a,.698,3.924,25.693);break
     case 'mother':this.place(a,.221,6.731,1.135,1.04,25.87,-.894,.362,.112);break
     case 'greeting':this.place(a,-.102,4.736,1.483,1.426,18.952,-.929,.648,-.076);break
     case 'motherWide':this.place(a,.59,8.113,1.27,1.012,27.53,-.362,.413,.074);break
     case 'overlook':this.place(midpoint(w,n),-1.154,9.428,1.74,1.531,27.023,0,.19,.087);break
     case 'goodbye':this.portrait(n,w,-.311,5.633,28.86);break
     case 'nest':this.place(a,.203,5.267,1.34,1.441,21.4,-.873,.558,-.12);break
     case 'sunset':this.place(a,-.951,9.86+ratio*3.263,1.44+ratio*1.438,1.173,32,-.485,.472,-.178);break
     default:if(c.film==='race')this.pair(b,k,1.742,7.78,1,31,.632,1.776)
     else this.place(a,.51,6.358,1.55,1.134,36)
   }
   return view
 }
}
