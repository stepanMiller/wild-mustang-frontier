// Independent, cacheable groups. No base64 overhead on the network.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
const audio=process.argv.includes('--sound')
async function make(group,files,manifest){
 let head=0,part=0
 const buffers=[],list=[]
 for(const file of files){
   const data=await readFile('docs/'+file)
   list.push([file,head,head+data.length]);buffers.push(data);head+=data.length
 }
 const buffer=Buffer.concat(buffers),max=865000
 const length=Math.ceil(head/Math.ceil(head/max))
 for(let i=0;i<head;i+=length){
   const data=buffer.subarray(i,i+length)
   const digest=createHash('sha256').update(data).digest('hex').slice(0,10)
   const url='assets/'+group+'-'+String(++part)+'.'+digest+'.bin'
   for(const [key,start,end] of list){
     if(start>=i+length||end<=i)continue
     const from=Math.max(start-i,0),to=Math.min(end-i,data.length)
     ;(manifest[key]??=[]).push([url,from,to,data.length])
   }
   await writeFile('docs/'+url,data)
   console.log(url,data.length)
 }
}
const manifest={}
await mkdir('docs/assets',{recursive:true})
if(audio){
 const {readdir}=await import('node:fs/promises')
 const files=(await readdir('docs/audio')).filter(f=>f.endsWith('.mp3')).sort().map(f=>'audio/'+f)
 if(!files.length)throw Error('No source takes found. The released manifest has been kept.')
 await mkdir('docs/sound',{recursive:true})
 for(const key of files){
   const data=await readFile('docs/'+key)
   const id=key.slice(6,-4)
   const digest=createHash('sha256').update(data).digest('hex').slice(0,10)
   const url='sound/'+id+'.'+digest+'.mp3'
   manifest[key]=[[url,0,data.length,data.length]]
   await writeFile('docs/'+url,data)
 }
 console.log('Sound cues',files.length)
 await writeFile('src/sound.json',JSON.stringify(manifest,null,2)+'\n')
}else{
 for(const [group,items] of [
   ['sky',['earth.webp','skies.webp','surface.webp','leaves.webp']],
   ['trail',['silver','rider','granite','outcrop']],
   ['town',['coach','keg','rancher']],
   ['people',['porter','foreman','grower','hay']],
   ['plain',['dun','bay','black','bison','deer','eagle','sage']]
 ]){
   await make(group,items.map(n=>'assets/'+n+(n.includes('.')?'':'.glb')),manifest)
 }
 await writeFile('src/art.json',JSON.stringify(manifest,null,2)+'\n')
}
