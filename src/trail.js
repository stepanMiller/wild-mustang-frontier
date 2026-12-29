import {sq,dist,clamp,mix,nearestPoint} from './core.js'
import {trails,sites,ground,wet,bridgeAt,shore,BORDER} from './land.js'
const graph=[],lookup=new Map(),edges=[]
function vertex(x,z){
  const key=x+':'+z
  if(lookup.has(key))return lookup.get(key)
  const id=graph.length
  graph.push({x,z,id,links:[]});lookup.set(key,id);return id
}
function link(a,b){
 const dx=dist(graph[a],graph[b])
 graph[a].links.push([b,dx]);graph[b].links.push([a,dx]);edges.push([a,b])
}
const paths=[...trails.map(p=>p.points),[[0,-40],[0,0],[0,45]],[[0,45],[-1.5,32],[-2,18],[0,0]],[[0,0],[2,18],[1.5,32],[0,45]]]
for(const points of paths)for(let i=1;i<points.length;i++)link(vertex(...points[i-1]),vertex(...points[i]))
const trailAt=p=>{
 let best=Infinity,which=null
 for(const [a,b] of edges){
  const nearest=nearestPoint(graph[a],graph[b],p.x,p.z)
  const d=dist(p,nearest)
  if(d<best){best=d;which={a,b,nearest,d}}
 }
 return which
}
export function plan(p,target){
 const begin=trailAt(p),end=trailAt(target)
 if(dist(p,target)<10||begin.a===end.a&&begin.b===end.b)return [target]
 const costs=new Float32Array(graph.length).fill(Infinity),seen=new Uint8Array(graph.length),parent=new Int16Array(graph.length).fill(-1)
 for(const u of [begin.a,begin.b])costs[u]=dist(begin.nearest,graph[u])
 while(true){
   let best=Infinity,pick=-1
   for(let i=0;i<graph.length;i++)if(!seen[i]&&costs[i]<best){best=costs[i];pick=i}
   if(pick<0)break
   seen[pick]=1
   for(const [j,len] of graph[pick].links){
     const c=best+len
     if(costs[j]>c){costs[j]=c;parent[j]=pick}
   }
 }
 const sum=k=>costs[k]+dist(graph[k],end.nearest)
 let i=sum(end.a)<sum(end.b)?end.a:end.b
 if(!Number.isFinite(sum(i)))return [target]
 const pts=[end.nearest,target]
 while(i>=0){pts.unshift({x:graph[i].x,z:graph[i].z});i=parent[i]}
 pts.unshift(begin.nearest)
 const filtered=[]
 for(const pt of pts)if(!filtered.length||dist(filtered.at(-1),pt)>1.85)filtered.push(pt)
 filtered[filtered.length-1]=target
 if(filtered.length>1&&dist(filtered[0],p)<2.4)filtered.shift()
 if(dist(p,target)<72&&dist(p,filtered[0])>dist(p,target)*.55)return [target]
 return filtered
}
export function remaining(p,points){
 let len=0,a=p
 for(const b of points){len+=dist(a,b);a=b}
 return len
}
export function straight(space,p,q,mounted=true,loose=false){
 const d=dist(p,q),steps=Math.ceil(d/.62)
 let y=p.y??ground(p.x,p.z)
 for(let i=1;i<=steps;i++){
   const x=mix(p.x,q.x,i/steps),z=mix(p.z,q.z,i/steps)
   const result=space.solve({x,z},y,mounted,mounted?.706:.316)
   if(sq(result.x-x,result.z-z)>.034||Math.abs(result.y-y)>(loose?1.45:.673)||(!mounted&&!loose&&wet(x,z)>.7))return false
   y=result.y
 }
 return true
}
// Local detours are computed only for a blocked ride. Each edge is checked against
// the same wall, fence, bridge and terrain contacts as manual movement.
export function detour(space,p,q,mounted=true){
 const side=29,mid=side>>1,scale=mounted?1.68:.851
 const n=side*side,start=mid*side+mid,prev=new Int16Array(n).fill(-1)
 const g=new Float32Array(n).fill(Infinity),closed=new Uint8Array(n),open=[]
 const points=new Array(n),safety=new Int8Array(n)
 for(let i=0;i<n;i++){
   const x=p.x+((i%side)-mid)*scale,z=p.z+(Math.floor(i/side)-mid)*scale
   points[i]={x,z,y:ground(x,z)}
 }
 const can=i=>{
   if(safety[i]!==0)return safety[i]===1
   const {x,z,y}=points[i],result=space.solve({x,z},y,mounted,mounted?.77:.31)
   safety[i]=sq(result.x-x,result.z-z)<.008&&(mounted||wet(x,z)<.7)&&sq(x,z)<BORDER**2?1:-1
   return safety[i]===1
 }
 g[start]=0;open.push(start)
 let nearest=start,best=Infinity,tests=0
 while(open.length&&tests++<660){
   let j=0,score=Infinity
   for(let k=0;k<open.length;k++){
     const i=open[k],f=g[i]+1.22*dist(points[i],q)
     if(score>f){score=f;j=k}
   }
   const i=open[j];open.splice(j,1)
   if(closed[i])continue
   const a=points[i],d=dist(a,q)
   if(d<best){nearest=i;best=d}
   if(d<scale*1.21)break
   closed[i]=1
   for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
     if(i%side+dx<0||i%side+dx>=side||(!dx&&!dz))continue
     const k=i+dx+dz*side
     if(k<0||k>=n||closed[k]||!can(k))continue
     const b=points[k],cost=g[i]+scale*(dx&&dz?1.414:1)+Math.abs(a.y-b.y)*.63
     if(g[k]<=cost||Math.abs(a.y-b.y)>scale*.818||!straight(space,a,b,mounted))continue
     prev[k]=i;g[k]=cost;open.push(k)
   }
 }
 if(nearest===start)return []
 const result=[]
 let i=nearest
 while(i!==start&&i>=0){
   result.unshift(points[i])
   let j=prev[i]
   while(j!==start&&j>=0&&straight(space,points[prev[j]],points[i],mounted))j=prev[j]
   i=j
 }
 return result
}
export class Guide{
 constructor(space){this.space=space;this.clear()}
 clear(){this.target=null;this.path=[];this.auto=false;this.stalled=0;this.attempt=0;this.tick=0}
 set(p,goal,auto=false){
  this.clear();this.target=goal;this.auto=auto;this.path=plan(p,goal);this.initial=remaining(p,this.path)
 }
 update(p,dt,mounted){
   if(!this.target)return null
   while(this.path.length>1&&dist(p,this.path[0])<(this.path[0].y!==undefined?1.21:Math.max(2.4,Math.abs(p.speed)*.46)))this.path.shift()
   this.goal=this.path[0]||this.target
   this.distance=dist(p,this.target)
   if(this.distance<(this.target.radius||3.25)){
     const end=this.target
     this.clear()
     return {arrived:end}
   }
   if(!this.auto)return null
   this.tick-=dt
   const d=dist(this.goal,p)
   const v=clamp(this.path.length===1?(d-.9)*.135:(d+.22)*.126,this.path.length===1?.358:.51,1)
   const delta=Math.atan2(this.goal.x-p.x,this.goal.z-p.z)
   const h=p.heading-delta
   const facing=Math.cos(h)
   if(facing>.67&&p.speed<.24)this.stalled+=dt
   else this.stalled=0
   if(this.tick<0&&facing>.728||this.stalled>.79){
     this.tick=.54
     const point={x:p.x+Math.sin(delta)*Math.min(d,13),z:p.z+Math.cos(delta)*Math.min(d,13)}
     if(this.stalled>.79||!straight(this.space,p,point,mounted)){
       const route=this.path.length<32?detour(this.space,p,this.goal,mounted):[]
       if(route.length){
         if(dist(this.goal,route.at(-1))<=2.4&&this.path.length>1)this.path.shift()
         this.path.unshift(...route);this.goal=route[0];this.tick=.91
       }
       if(this.stalled>.79||!route.length)this.attempt++
       this.stalled=0
       if(this.attempt>5){this.auto=false;this.attempt=0;return {stopped:true}}
     }else this.attempt=0
   }
   const urban=Math.abs(p.x)<58&&Math.abs(p.z)<62
   return {heading:Math.atan2(this.goal.x-p.x,this.goal.z-p.z),power:Math.max(.079,clamp((facing+.18)*.98,.09,1)*Math.min(urban?.815:.97,v)),fast:!urban&&v>.95&&facing>.94}
 }
}
