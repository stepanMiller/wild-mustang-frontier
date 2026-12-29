import * as T from 'three'
import {Settlement} from '../src/town.js'
import {Riding} from '../src/riding.js'
import {Frontier} from '../src/frontier.js'
import {Story} from '../src/story.js'
import {Space} from '../src/space.js'
import assert from 'node:assert/strict'
import {dist} from '../src/core.js'

// Keep the real buildings, fences, signal gates and moving train. Only the
// font and texture rasterizer are unnecessary in this headless simulation.
export function map(){
 const ctx=new Proxy({measureText:()=>({width:500}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>k in o?o[k]:()=>{}})
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 const space=new Space()
 const town=new Settlement(new T.Group(),{shadowSpot:()=>new T.Group(),library:{prop:()=>new T.Group()}},space)
 const front=new Frontier(town)
 delete globalThis.document
 return {space,front}
}
export function start(level='dawn',saved=null,geo=map()){
 const {space,front}=geo
 const climate={day:1,elapsed:0,hour:8,haze:0,rain:0,mode:-1,uniforms:{wind:{value:1}},changeWeather(n){this.mode=n}}
 const ride=new Riding(space)
 const s=new Story(ride,climate)
 s.open(level,saved)
 front.step(0,s.p,climate,s.walls,s.ensemble,true)
 s.step=(dt,input={power:0})=>{
    climate.elapsed+=dt;climate.hour=(climate.hour+dt/60)%24
    s.advance(dt,input)
    front.step(dt,s.p,climate,s.walls,s.ensemble)
    assert.ok(Number.isFinite(s.p.x+s.p.y+s.p.z+s.p.speed))
    s.events.length=0;ride.notices.length=0
 }
 return s
}
const pos=a=>[a?.x?.toFixed(1),a?.z?.toFixed(1)].join(',')
export function info(s){
 const g=s.ride.guide
 return [s.id,pos(s.p),s.describe().title,'guide',s.guided,g.auto,g.attempt,g.path.slice(0,3).map(pos).join('/'),'goal',pos(s.describe().target),...['mist','willow','jet','copper','may','nora','clay'].map(k=>k+'='+pos(s.roles[k]))].join(' ')
}
export function next(s,branch=0){
 const t=s.describe()
 if(s.movie||s.work)return
 if(s.choices){
   const n=typeof branch==='number'?branch:branch[['pen','decide','plan','way'].indexOf(s.id)]
   s.chain(s.choices[n]?.[0]||s.choices[0][0]);return
 }
 if(s.pull){s.interact();return}
 if(t.ready&&!['draw','lead','cross','journey','dash'].includes(s.id)){
   if(s.id!=='meadow'||s.farthest()<22)s.interact()
   else if(!s.callAgain)s.interact()
   return
 }
 if(t.target&&!s.guided&&!s.ride.guide.auto&&dist(t.target,s.p)>t.target.radius+.01)s.guide()
 if(t.ready&&t.icon==='call'&&!s.callAgain&&!s.recall)s.interact()
}
export function simulate(options={}){
 const {branch=0,hz=30,checkpoints=false,trace=false,verbose=false,race=false}=options
 const geo=map()
 let s=start('dawn',null,geo),old='',auto=0,stage=0
 const history=[],lines=new Set()
 let voice='',until=0
 for(let i=0;i<hz*800;i++){
   if(s.id!==old){
     if(verbose)console.log(s.id,Math.round(s.time),pos(s.p))
     old=s.id;stage=i
     const data=s.snapshot()
     if(checkpoints&&data){
       s=start('dawn',JSON.parse(JSON.stringify(data)),geo)
       assert.equal(s.id,old)
     }
     history.push(old)
   }
   if(trace&&i%(hz*4)===0)console.log(info(s))
   if(s.chat.id!==voice){
     if(!checkpoints&&voice)assert.ok(s.time+.034>=until,voice+' cut short by '+(until-s.time).toFixed(3)+' in '+s.id)
     voice=s.chat.id
     if(voice)until=s.time+s.chat.clip.length-s.chat.time
   }
   if(s.chat.id)lines.add(s.chat.id)
   if(s.free&&!race)break
   if(s.free&&race&&!s.race&&!s.movie&&!s.choices){
      if(s.flags.races)break
      s.proposeRace()
   }
   if(i-stage>hz*(s.free?160:95))throw Error('stalled '+info(s))
   if(i%Math.max(1,Math.round(hz*.25))===0){
     if(s.free&&s.choices)s.chain('run')
     else next(s,branch)
   }
   s.step(1/hz)
 }
 assert.equal(s.id,'wild');assert.ok(s.flags.returned)
 const [a,b,c,d]=Array.isArray(branch)?branch:[branch,branch,branch,branch]
 assert.equal(!!s.flags.together,a===0)
 assert.equal(s.flags.bell,c===0)
 assert.equal(s.flags.trust,b===0)
 assert.equal(s.flags.route,d===0?'town':'river')
 assert.ok(lines.has(b?'clayClear':'clayGate'))
 if(race)assert.ok(s.flags.races>0)
 const before={...s.p}
 for(let i=0;i<3*hz;i++)s.step(1/hz,{power:1,heading:1.17})
 assert.ok(dist(s.p,before)>3)
 console.log('home',branch,hz,history.length,lines.size,Math.round(s.time),race?'race '+s.flags.fastest:'')
 return {s,history,lines}
}
if(process.argv[1]?.endsWith('road.mjs')){
 const mode=Number(process.argv[2]||0)
 simulate({branch:mode%2,hz:mode===2?60:30,checkpoints:mode>1,verbose:true,trace:process.argv.includes('-t'),race:mode===2})
}
