import {ground,WATER} from './land.js'
import {ease,mix,smooth,clamp,turn,dist} from './core.js'
import {bearing} from './dialogue.js'
const midpoint=(a,b,k=.5)=>({x:mix(a.x,b.x,k),y:mix(a.y,b.y,k),z:mix(a.z,b.z,k)})
const anchor=(x,z)=>({x,y:ground(x,z),z})
const faceY=a=>a.riding?2.733:a.kind==='person'?(a.size||1)*(a.id==='nora'||a.id==='rose'||a.id==='may'?1.391:1.46):a.id==='mist'?.885:1.39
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
   this.place(p,.162,portrait?7.63:7.47,1.37,portrait?1.209:1.089,portrait?22:25.86,-.822,.416,.193)
   cam.setViewOffset(innerWidth,innerHeight,portrait?0:-innerWidth*.194,portrait?-innerHeight*.134:0,innerWidth,innerHeight)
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
     case 'pair':this.place(a,.095,5.726,1.35,1.141,24.76,-.889,.365,.171);break
     case 'willow':this.place(a,-.272,7.61,1.576,1.318,27,-.462,.143);break
     case 'rainwide':this.place(a,1.12,15.42,5.16,1.69,45,-4.54,0,-.257);break
     case 'arrive':this.portrait(w,n,.423,5.713,32);break
     case 'nedWet':this.portrait(n,a,-.467,4.813,29);break
     case 'river':this.pair(w,a,-1.98,8,.97,37,.435,2);break
     case 'circle':this.pair(a,n,1.37,7.83,.938,36,.64,2.286);break
     case 'family':this.pair(a,f,1.8,6.87,1,29.73);this.black=smooth(.43,1,ratio);break
     case 'dark':this.black=1;break
     case 'fort':this.place(a,.449,10.17,5.68,1.42,39,2.46,-4.97,.153);this.black=1-smooth(0,.237,ratio);break
     case 'order':this.pair(w,n,.853,4.81,.982,25.2,.31,1.627);break
     case 'rattle':this.portrait(n,w,.75,3.352,24.67);break
     case 'foal':this.place(f,-.811,5.348,1.196,.829,27.28,-.17,0,.177);break
     case 'chase':this.pair(n,w,1.3,8.64,1,36,.316,1.93);break
     case 'stand':this.portrait(w,n,-.531,5.18,29.466);break
     case 'camp':this.place(a,-1.86,5.897,2.855,1.281,43,7.518,.615);break
     case 'seen':this.pair(g,r,1.23,5.96,1,24,.38,1.452);break
     case 'women':this.pair(g,r,1.69,5.67,1,24,.6,1.39);break
     case 'reach':this.portrait(g,a,.58,3.65,22.358);break
     case 'close':this.portrait(r,g,.361,3.89,24.163);break
     case 'hello':this.pair(a,g,-1.24,5.574,.92,25.714,.61,1.286);break
     case 'fruit':this.pair(g,a,1.04,4.748,.842,25.36,.31,1.413);break
     case 'looking':this.pair(g,r,1.24,6.5,1,26,.65,1.45);break
     case 'nora':this.portrait(g,a,-.52,4.735,23.77);break
     case 'valley':case 'road':this.pair(a,g,-1.62,7,.967,31,.59,1.714);break
     case 'engine':this.place(e,.895,15.21,2.972,2.42,47.762,0,.467,-.23);break
     case 'visitor':this.portrait(h,a,.649,3.31,25);break
     case 'signal':this.pair(i,h,1.07,6.36,1,26,.54,1.58);break
     case 'brass':this.place(anchor(-52.6,1.7),2.591,3.811,1.643,2.12,35,0,.039,.131);break
     case 'time':this.portrait(i,a,.62,4.089,23.791);break
     case 'fence':this.portrait(i,h,-.38,3.876,27.66);break
     case 'flag':this.place(anchor(-62.19,3.495),1.99,7.933,1.666,4.243,36,1.421,-2.29,-.156);break
     case 'brake':this.place(e,.633,13.561,1.41,2.476,48,0,2.415);break
     case 'corral':this.pair(b,k,-1.89,5.736,1.05,27,.37,1.37);break
     case 'count':this.portrait(c.actor,b===c.actor?k:b,.631,3.8,25.633);break
     case 'calf':this.pair(f,b,1.946,6.89,.91,31,.517,1.453);break
     case 'rope':this.portrait(g,a,-.663,3.82,24.632);break
     case 'lock':this.portrait(b,a,-.116,4.39,26.77);break
     case 'swing':this.place(anchor(-78.996,16),3.39,8.884,1.93,1.566,33,-.847,.279,-.184);break
     case 'willowGate':this.place(v,3.42,6.439,1.323,1.245,24.71,.014,.15,-.171);break
     case 'run':this.portrait(g,a,.698,3.924,25.693);break
     case 'mother':this.pair(a,v,1.338,5.298,.869,25.56,.559,1.567);break
     case 'greeting':this.pair(a,v,1.041,3.828,.719,22.64,.52,1.516);break
     case 'motherWide':this.pair(a,v,1.962,8.113,1,26,.523,1.336);break
     case 'overlook':this.pair(w,n,-1.879,8.127,1,26,.523,2.11);break
     case 'goodbye':this.portrait(n,w,.911,5.835,31.16);break
     case 'nest':this.place(a,.203,5.267,1.34,1.441,21.4,-.873,.558,-.12);break
     case 'sunset':this.place(a,-.951,9.86+ratio*3.263,1.44+ratio*1.438,1.173,32,-.485,.472,-.178);break
     default:if(c.film==='race')this.pair(b,k,1.742,7.78,1,31,.632,1.776)
     else this.place(a,.51,6.358,1.55,1.134,36)
   }
   return view
 }
}
