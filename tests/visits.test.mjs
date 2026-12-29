import test from 'node:test'
import assert from 'node:assert/strict'
import {map,start} from './road.mjs'
import {railBell} from '../src/frontier.js'
import {dist} from '../src/core.js'
const geo=map()
const stay=(s,n)=>{for(let i=0;i<n*30;i++)s.step(1/30)}

test('A visit in free exploration earns trust without changing the original decision',()=>{
 const s=start('wild',null,geo),n=s.roles.nora,w=s.roles.willow
 s.ride.moveTo(n.x-3,n.z,1.47)
 w.x=s.p.x-3.51;w.z=s.p.z
 s.flags.follow=true
 assert.equal(s.describe().kind,'nora')
 s.interact()
 assert.equal(s.chat.id,'noraTrust')
 assert.equal(s.meetings.friend,true)
 stay(s,5.8)
 assert.equal(s.describe().kind,'snack')
 s.interact()
 assert.ok(s.work.gift)
 stay(s,2.7)
 assert.equal(s.movie,'orchard')
 assert.equal(s.chat.id,'roseFeed')
 assert.ok(n.apple&&n.offer>.99)
 assert.ok(Math.abs(dist(s.p,n)-1.455)<.04)
 assert.equal(s.snapshot(),null)
 stay(s,13.6)
 assert.ok(!s.movie&&!s.work)
 assert.equal(s.meetings.shares,1)
 assert.ok(!s.flags.trust)
 assert.ok(!n.apple&&s.chat.history.includes('noraApple'))
 const t=start('wild',JSON.parse(JSON.stringify(s.snapshot())),geo)
 assert.ok(t.meetings.friend)
 assert.equal(t.describe().kind,'nora')
 t.climate.rain=1;t.time+=232
 assert.notEqual(t.describe().kind,'snack')
 t.climate.rain=0
 assert.equal(t.describe().kind,'snack')
 t.interact()
 stay(t,2.41)
 assert.equal(t.movie,'orchard')
 t.interact('skip')
 stay(t,.36)
 assert.equal(t.meetings.shares,2)
 assert.ok(!t.roles.nora.apple&&!t.movie)
})

test('Unfamiliar soldiers do not recognise the horse, and nearby taps do not cut a line',()=>{
 const s=start('wild',null,geo)
 s.ride.moveTo(-156,-116)
 s.interact()
 assert.equal(s.chat.id,'wardReport')
 stay(s,.93)
 const t=s.chat.time
 s.interact()
 assert.equal(s.chat.time,t)
 assert.equal(s.chat.id,'wardReport')
 stay(s,14)
 s.interact()
 assert.equal(s.chat.id,'wardWatch')
 assert.equal(s.chat.cue.to,'ned')
 assert.equal(s.chat.lines[1].to,'ward')
})

test('The bell is accessible while the herd follows. Isaac remembers the first ring',()=>{
 const s=start('wild',null,geo)
 s.ride.moveTo(railBell.x+1.89,railBell.z)
 const m=s.roles
 Object.assign(m.willow,{x:s.p.x+3.11,z:s.p.z})
 Object.assign(m.isaac,{x:s.p.x+5,z:s.p.z,active:true})
 s.flags.follow=true
 assert.equal(s.describe().kind,'bell')
 s.interact()
 assert.equal(s.chat.id,'isaacWait')
 s.chat.end()
 s.interact()
 assert.equal(s.chat.id,'isaacHi')
 assert.equal(s.flags.bell,undefined)
 s.chat.end()
 s.interact()
 assert.equal(s.chat.busy,false)
})
