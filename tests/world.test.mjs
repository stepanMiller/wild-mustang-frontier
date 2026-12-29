import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile,stat} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {start,simulate,map} from './road.mjs'
import {speech,cast} from '../src/dialogue.js'
import sounds from '../src/sound.json' with {type:'json'}
import art from '../src/art.json' with {type:'json'}
import {START,ground,height,BORDER} from '../src/land.js'
import {dist} from '../src/core.js'
import {Riding} from '../src/riding.js'
import {Space} from '../src/space.js'

test('All models, textures and recordings resolve to local release assets',async()=>{
  const files=new Set()
  for(const [key,slices] of Object.entries({...art,...sounds})){
    assert.ok(slices.length>0,key)
    for(const [path,a,b,n] of slices){
      assert.ok(a>=0&&b<=n&&b>a,key)
      assert.match(path,/^(assets|sound)\/[\w-]+\.[0-9a-f]{10}\.(bin|mp3)$/)
      if(files.has(path))continue
      files.add(path)
      assert.equal((await stat('docs/'+path)).size,n,path)
      const digest=createHash('sha256').update(await readFile('docs/'+path)).digest('hex')
      assert.equal(digest.slice(0,10),path.split('.')[1])
    }
  }
})
test('Each speaking role has subtitles, local audio and a matching mouth curve',()=>{
  const voices=new Set()
  for(const [id,line] of Object.entries(speech)){
    assert.ok(cast[line.who]&&line.text.trim().length>0,id)
    assert.ok(sounds['audio/'+id+'.mp3']?.length,id)
    assert.ok(line.length>0&&Math.abs(line.env.length-line.length*25)<2,id)
    assert.match(line.env,/^[a-f0-9]+$/i)
    voices.add(line.who)
  }
  assert.deepEqual(voices,new Set(Object.keys(cast)))
  assert.equal(voices.size,9)
})
test('Repeating a memory does not add meetings, replay plot events or skip the shot',()=>{
  const s=start(),c=s.chat
  const first=c.id
  assert.ok(c.film&&first)
  c.cycle(.47)
  const hits=JSON.stringify(c.meet),history=JSON.stringify(c.history)
  c.repeat()
  assert.equal(c.id,first)
  assert.equal(c.time,0)
  assert.equal(JSON.stringify(c.meet),hits)
  assert.equal(JSON.stringify(c.history),history)
  c.skip()
  assert.equal(s.id,'touch')
  c.repeat(first)
  assert.equal(c.film,'')
  assert.equal(JSON.stringify(c.meet),hits)
})
test('Unusable positions fall back to the meadow and never leave the world',()=>{
  const space=new Space()
  for(const x of [NaN,1e6,Infinity,null]){
    const ride=new Riding(space,{horse:{x,z:2,y:0,heading:0}})
    assert.equal(ride.p.x,START.x)
    assert.ok(ride.child)
  }
  const p=space.solve({x:2000,z:-123},0,true)
  assert.ok(Math.hypot(p.x,p.z)<=BORDER+.001)
  assert.ok(Number.isFinite(ground(p.x,p.z)))
})
test('The westbound trail leaves the rail yard without a vertical step',()=>{
 for(let z=5;z<55;z+=.5)for(let x=-100;x<-60;x+=.25){
    assert.ok(Math.abs(height(x-.003,z)-height(x+.003,z))<.02,[x,z].join(','))
 }
})
test('An engine travelling in either direction yields to the herd and resumes',()=>{
  const {front}=map(),engine=front.train
  const clock={elapsed:0},p={x:100,z:-30}
  for(const d of [1,-1]){
    engine.clock=d>0?39:67
    engine.z=d>0?-49:44;engine.speed=d*6.75
    const foal={x:engine.x,z:0,active:true}
    for(let i=0;i<375;i++){
      clock.elapsed+=1/30
      engine.step(1/30,p,clock,undefined,[foal])
      assert.ok(d===1?engine.body.z1<foal.z-1:engine.body.z0>foal.z+1)
    }
    assert.ok(Math.abs(engine.speed)<.34)
    const z=engine.z
    foal.x+=11
    for(let i=0;i<90;i++)engine.step(1/30,p,clock,undefined,[foal])
    assert.ok((engine.z-z)*d>6)
  }
})
test('A critical last-second side approach cannot put a foal under the pilot',()=>{
 const {front}=map(),engine=front.train
 const clock={elapsed:0}
 for(const d of [1,-1]){
   engine.clock=d===1?39:67
   engine.z=d===1?-9.78:16.5;engine.speed=d*6.75
   const p={x:engine.x+6.4,z:0}
   for(let i=0;i<80;i++){
     clock.elapsed+=1/30
     p.x=Math.max(engine.x,p.x-13.6/30)
     engine.step(1/30,p,clock,undefined,[])
     const clearance=d===1?p.z-engine.body.z1:engine.body.z0-p.z
     assert.ok(clearance>=1,'clearance '+clearance.toFixed(3))
   }
 }
})
test('A full assisted ride, chapter resumes, race and epilogue',()=>{
 const {s,history}=simulate({checkpoints:true,race:true})
 for(const phase of ['draw','rain','bars','gate','dash','trust','apple','bell','hold','free','cross','last','wild'])assert.ok(history.includes(phase),phase)
 assert.ok(s.flags.returned)
 assert.ok(dist(START,s.p)>100)
})
