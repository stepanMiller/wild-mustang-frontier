import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {map,start} from './road.mjs'
import {Resident} from '../src/people.js'
import {byId,local} from '../src/land.js'
import {dist} from '../src/core.js'

const geo=map(),out={x:575,y:0,z:-432}
function person(id,lot,index,street,hour){
 const a=byId[lot]
 const resident=Object.assign(Object.create(Resident.prototype),{id,lot:a,index,space:geo.space,remote:false,
   house:local(a,id==='clay'?-1.15:.09,id==='clay'?.533:1.029),street:{x:street[0],z:street[1]},
   porch:local(a,0,a.hd+1.197),door:local(a,0,a.hd+3.992),dir:a.face*Math.PI/2,heading:a.face*Math.PI/2,phase:index*.739,
   speed:0,wait:0,gesture:0,lastVoice:-1e3,time:0,jammed:0,lastSchedule:null,shadow:new T.Group(),node:new T.Group()})
 resident.schedule(hour,true)
 return resident
}
function encounter(hour,buddy,sentences){
 const s=start('wild',null,geo)
 const may=person('may','post',0,[-3.31,18.5],hour)
 const clay=person('clay','forge',1,[-3.31,-17],hour)
 const isaac=person('isaac','depot',4,[-45,.47],hour)
 const all=[may,clay,isaac]
 const friend=buddy==='clay'?clay:isaac
 const step=(seconds)=>{
    for(let i=0;i<seconds*24;i++){
      s.climate.elapsed+=1/24
      s.climate.hour=hour+s.climate.elapsed/60
      for(const c of all)c.step(1/24,s.climate,out,all)
    }
 }
 step(74)
 const report=[may,friend].map(c=>[c.id,c.lastSchedule,c.x.toFixed(1),c.z.toFixed(1),c.path.length].join(',')).join(' | ')
 assert.ok(dist(may,friend)<4.7,report)
 s.ride.moveTo(-2.11,18)
 s.residents={all}
 s.time=100;s.age=100;s.chat.quiet=22
 s.overhear()
 const c=s.chat
 assert.deepEqual(c.lines.map(l=>l.id),sentences,report)
 assert.ok(c.ambient)
 assert.ok(c.cue.to!==c.who)
 c.pose(.12)
 assert.ok(may.conversation&&friend.conversation)
 const seen=c.id,log=c.snapshot()
 c.end();c.quiet=21;s.time+=22;s.overhear()
 assert.notEqual(c.id,seen)
 assert.ok(log.memory[seen]>s.time)
 c.end();c.pose(1/24)
 assert.ok(!may.conversation&&!friend.conversation)
 step(165)
 assert.ok(dist(friend,friend.house)<7,friend.id+' returned '+[friend.x,friend.z,friend.path.length].join(','))
}
test('The smith walks to the post office and May tells him about her step',()=>encounter(11.62,'clay',['mayWork','claySteps']))
test('The station keeper brings the mail and May answers, with a cooldown',()=>encounter(16.01,'isaac',['isaacMail','mayMail']))
test('The captain remembers the horse after the return to the herd',()=>{
 const s=start('wild',null,geo)
 s.ride.moveTo(-156,-116)
 s.chat.quiet=21;s.time=21;s.age=21;s.climate.rain=0
 s.overhear()
 assert.equal(s.chat.id,'wardReport')
 s.chat.end();s.chat.quiet=21;s.flags.returned=true
 s.overhear()
 assert.equal(s.chat.id,'wardWatch')
})
