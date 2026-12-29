// A deterministic rider for touch tests. Only reads landmarks and actor poses.
// The same instructions can drive a model test or real touch events in Playwright.
export function steerByHand(s,log){
 const {p,id}=s
 const dist=q=>Math.hypot(q.x-p.x,q.z-p.z)
 if(s.free)return {done:true}
 if(s.choices)return {tap:'choice'}
 if(s.movie||s.work)return {}
 if(s.pull){
   const a=s.pull.at
   return {heading:Math.atan2(a.x-p.x,a.z-p.z)+(s.id==='push'?0:Math.PI),power:1}
 }
 const task=s.describe()
 if(task.ready&&id!=='dash'){
    if(['lead','draw','cross','journey'].includes(id)||id==='meadow'&&s.farthest()>=22){
      if(!s.callAgain&&!s.recall)return {tap:'call'}
    }else return {tap:'act'}
 }
 let q=task.target
 if(!q)return {}
 if(log.stage!==id){log.stage=id;log.index=0}
 // Follow the roads through town and go around the corral posts. These are
 // ordinary steering targets. Crossing each corner still requires travel.
 const turns={
    out:[[-157,-112,1]],dash:[[-138,-114,3]],
    town:[[24.9,-94.7,4.5],[-3.21,-74.9,4.8],[.37,-39.9,4.1],[.24,.42,2.34]],
    yard:[[-78,1.23,2.65]],join:[[-79.04,18,1.67]],lead:[[-79.06,18.7,1.716]],
    cross:[[-77.12,1.42,2.627]],
    journey:s.flags.route==='town'?[[.34,.68,2.74]]:[]
 }
 const lane=turns[id]
 while(lane&&log.index<lane.length){
   const [x,z,r]=lane[log.index]
   if(dist({x,z})>r){q={x,z,corner:true,r};break}
   log.index++
 }
 const d=dist(q)
 if(id==='dash'&&!p.jump&&!s.ride.cooldown){
    const next=[-89,-6].find(x=>x>p.x)
    if(next&&next-p.x>.12&&next-p.x<p.speed*.58)return {tap:'jump'}
 }
 const heading=Math.atan2(q.x-p.x,q.z-p.z)
 const facing=Math.cos(heading-p.heading)
 if(!q.corner&&d<Math.max(.564,Math.min(2,q.radius*.615)))return {}
 const full=['dash','trail','town','journey'].includes(id)&&!q.corner
 const quiet=['apple','lull','rest','gate','push','nose','latch','join','bell','out'].includes(id)
 let power=Math.min(full?1:quiet?.737:.902,Math.max(.342,.257+d*.095))
 if(id==='dash')power=1
 if(facing<.87)power=Math.min(power,facing<.28?.34:.59)
 if(id==='trail'&&d<3.1)power=0
 if(id==='lead'||id==='cross')power=Math.min(.724,power)
 if(id==='draw'||id==='guideMay')power=Math.min(power,.76)
 return {power,heading}
}
