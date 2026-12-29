// Prepare FFmpeg input from one uninterrupted recording. The small edit
// uses the same game frames and stereo samples, with cuts between sentences.
import {readFile,writeFile,stat,readdir,open,mkdir} from 'node:fs/promises'
import {chapters} from '../src/story.js'
import {cast,speech} from '../src/dialogue.js'
import assert from 'node:assert/strict'
const src=process.argv[2]||'test-results/cinema'
const dir=process.argv[3]||'test-results/edit'
const t=JSON.parse(await readFile(src+'/timeline.json','utf8'))
assert.ok(t.finished&&!t.error&&!t.gl&&!t.lost)
const fps=t.fps,bytes=t.hz/fps*4
assert.equal((await stat(src+'/sound.s16le')).size,t.n*bytes)
const frames=new Set(await readdir(src))
const name=i=>String(i).padStart(6,'0')+'.jpg'
if(!process.env.TIMINGS_ONLY)for(let i=0;i<t.n;i++)assert.ok(frames.has(name(i)),name(i))
const events=t.voices.filter(o=>o.clip).map(({clip,t})=>{
  const line=speech[clip],speaker=line.who==='narr'?'Голос воспоминаний':cast[line.who][0]
  return {start:t,end:t+line.length,speaker,text:line.text,key:clip}
})
await mkdir(dir,{recursive:true})
function srtTime(value){
 const ms=Math.round(value*1000)
 return new Date(ms).toISOString().slice(11,23).replace('.',',')
}
function subtitles(items){
 return items.map(({start,end,speaker,text},i)=>(i+1)+'\n'+srtTime(start)+' --> '+srtTime(end)+'\n'+speaker+'\n'+text+'\n').join('\n')
}
const sections=['dawn','bars','dash','meet','town','yard','way','wild'].map((id,i)=>{
 const m=t.marks.find(o=>o.id===id)
 return {frame:m.frame,caption:(i<7?(i+1)+'. ':'Эпилог · ')+chapters[i][0]}
})
const metadata=[';FFMETADATA1','title=Wild Mustang · Frontier — Зов Ивы','artist=Wild Mustang · Frontier','comment=Для Луки. Проект Степана Миллера.']
for(const [i,m] of sections.entries())metadata.push('[CHAPTER]','TIMEBASE=1/'+fps,'START='+m.frame,'END='+(sections[i+1]?.frame??t.n),'title='+m.caption)
await writeFile(dir+'/full.ffmeta',metadata.join('\n')+'\n')
await writeFile(dir+'/full.ru.srt',subtitles(events))
console.log('Full film',t.n,t.time,events.length,'voices',sections.length,'chapters')
if(process.env.FULL_ONLY)process.exit(0)
// The following cuts are specific to the 30 fps recording through Copper Bend.
// Reject a different route or timing rather than clipping a spoken sentence.
assert.equal(fps,30)
assert.ok(t.flags.together&&t.flags.bell&&t.flags.trust&&t.flags.route==='town')
assert.equal(t.n,12389)
const cuts=[
 [0,444], [1121,1287], [1512,1822], [2220,2571], [2656,2719], [2870,2954],
 [3150,3558], [4394,4519], [4776,5099], [5237,5387], [6090,6183],
 [6629,6697], [7170,7219], [7481,7616], [8685,8823], [9408,9573],
 // Return to the actual title screen with a few seconds of prairie ambience.
 [12003,12087,'title.jpg']
]
const sound=await readFile(src+'/sound.s16le')
const parts=[],short=[],edits=[]
let cursor=0
for(const [start,end,still] of cuts){
 for(const row of events){
   const a=row.start*fps,b=row.end*fps
   if(b<start+.01||a>end-.01)continue
   assert.ok(a>=start-.01&&b<=end+.01,'Clipped '+row.key)
   const offset=(cursor-start)/fps
   short.push({...row,start:row.start+offset,end:row.end+offset})
 }
 const buffer=Buffer.from(sound.subarray(start*bytes,end*bytes))
 // Apply short ramps to avoid clicks at edit points. Leave dialogue intact.
 const ramp=Math.round(t.hz*.024)
 for(let i=0;i<ramp;i++){
   const gain=Math.sin(Math.PI*.5*i/ramp)**2
   for(let j=0;j<4;j+=2)for(const n of [4*i+j,buffer.length-4*(i+1)+j]){
      buffer.writeInt16LE(Math.round(buffer.readInt16LE(n)*gain),n)
   }
 }
 parts.push(buffer)
 edits.push({cursor,start,end,still})
 cursor+=end-start
}
await writeFile(dir+'/short.ru.srt',subtitles(short))
await writeFile(dir+'/short.s16le',Buffer.concat(parts))
await writeFile(dir+'/cuts.json',JSON.stringify({fps,frames:cursor,time:cursor/fps,edits},null,1))
console.log('Short edit',cursor,cursor/fps,short.length,'voices')
if(!process.env.TIMINGS_ONLY){
 const f=await open(dir+'/short.mjpeg','w')
 try{
   for(const {start,end,still} of edits){
      const title=still&&await readFile(src+'/'+still)
      for(let i=start;i<end;i++)await f.writeFile(title||await readFile(src+'/'+name(i)))
   }
 }finally{await f.close()}
}
