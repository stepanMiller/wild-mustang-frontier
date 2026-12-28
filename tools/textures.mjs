import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {FloatType} from 'three'
const base=process.argv[2]
if(!base)throw new Error('Specify Poly Haven source directory')
const input=name=>path.resolve(base,name)
const out='docs/assets/'
const ids=['withered_grass','forest_ground_04','dry_river_pebbles','gravel_road',
 'rough_wood','brown_planks_03','weathered_brown_planks','weathered_plank_siding',
 'weathered_peeling_timber','rusty_corrugated_iron','red_plaster_weathered','bark_brown_01',
 'dark_wooden_planks','red_sand','sparse_grass','dry_ground_01']
const skies=['kloofendal_48d_partly_cloudy_puresky','qwantani_sunset_puresky','qwantani_night_puresky','kloofendal_overcast_puresky']
if(!process.argv.includes('--leaves')){
for(const normal of [false,true]){
 const side=normal?384:512,margin=normal?6:8
 const layers=[]
 for(const [i,id] of ids.entries()){
  const n=side-margin*2
  const raw=await sharp(input(id+(normal?'-nor_gl':'-Diffuse')+'.jpg')).toColourspace('srgb').removeAlpha().resize(n,n).raw().toBuffer()
  if(normal){
    const rough=await sharp(input(id+'-Rough.jpg')).resize(n,n).greyscale().raw().toBuffer()
    for(let j=0;j<n*n;j++)raw[j*3+2]=rough[j]
  }
  // Wrap rather than clamp each edge so the mipmaps remain tileable.
  const padded=Buffer.alloc(side*side*3)
  for(let y=0;y<side;y++)for(let x=0;x<side;x++){
   const from=(((y-margin+n)%n)*n+(x-margin+n)%n)*3,to=(y*side+x)*3
   padded[to]=raw[from];padded[to+1]=raw[from+1];padded[to+2]=raw[from+2]
  }
  layers.push({input:padded,raw:{width:side,height:side,channels:3},left:i%4*side,top:Math.floor(i/4)*side})
 }
 const info=await sharp({create:{width:side*4,height:side*4,channels:3,background:'#000'}}).composite(layers).removeAlpha().webp({quality:normal?85:90,effort:5,smartSubsample:true}).toFile(out+(normal?'surface':'earth')+'.webp')
 console.log(info.size)
}
const hdr=new HDRLoader().setDataType(FloatType)
const panoramas=[],meta=[]
for(const [i,id] of skies.entries()){
 const raw=await fs.readFile(input(id+'.hdr'))
 const {width,height,data}=hdr.parse(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength))
 const h=height/2,n=h*width
 const sample=[]
 let peak=0,px=0,py=0
 for(let j=0;j<n;j++){
  const l=data[j*4]*.2126+data[j*4+1]*.7152+data[j*4+2]*.0722
  if(l>peak){peak=l;px=j%width;py=Math.floor(j/width)}
  if(j%79===0)sample.push(l)
 }
 sample.sort((a,b)=>a-b)
 const exposure=[1.05,.78,.27,.92][i]/Math.max(1e-7,sample[Math.floor(sample.length*.60)])
 const rgb=Buffer.alloc(n*3)
 for(let j=0;j<n;j++)for(let k=0;k<3;k++){
   const x=Math.max(data[j*4+k]*exposure,0)
   rgb[j*3+k]=Math.round(255*Math.pow(x/(1+x),1/2.2))
 }
 meta.push([id,px/width,py/h,peak,exposure])
 const img=await sharp(rgb,{raw:{width,height:h,channels:3}}).resize(2048,512,{fit:'fill'}).png().toBuffer()
 panoramas.push({input:img,left:0,top:i*512})
}
await sharp({create:{width:2048,height:2048,channels:3,background:'#000'}}).composite(panoramas).webp({quality:91}).toFile(out+'skies.webp')
console.log(meta)
await fs.writeFile('design/textures.json',JSON.stringify({ids,skies,panoramas:meta},null,2)+'\n')
}
const plants=[['fir_tree_01','twig_diff','twig_alpha'],['jacaranda_tree','leaves_diff','leaves_alpha'],['grass_medium_01','dry_diff','Alpha'],['grass_medium_01','Diffuse','Alpha']]
const foliage=[]
for(const [i,[id,color,alpha]] of plants.entries()){
 const m=await sharp(input(id+'-'+alpha+'.jpg')).greyscale().resize(768,768).raw().toBuffer()
 const rgb=await sharp(input(id+'-'+color+'.jpg')).toColourspace('srgb').removeAlpha().resize(768,768).raw().toBuffer()
 const data=Buffer.alloc(768*768*4)
 for(let j=0;j<m.length;j++){
   for(let k=0;k<3;k++)data[j*4+k]=rgb[j*3+k]
   data[j*4+3]=m[j]
 }
 const img=await sharp(data,{raw:{width:768,height:768,channels:4}}).png().toBuffer()
 foliage.push({input:img,left:i%2*768,top:i>=2?768:0})
}
await sharp({create:{width:1536,height:1536,channels:4,background:'#00000000'}}).composite(foliage).webp({quality:86,alphaQuality:87}).toFile(out+'leaves.webp')
console.log('Foliage atlas',plants.map(p=>p[0]))
