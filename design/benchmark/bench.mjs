import {build} from 'esbuild'
import {chromium,webkit} from 'playwright'
import {gzipSync} from 'node:zlib'
import fs from 'node:fs'
import http from 'node:http'
const init = `
const canvas=document.querySelector("canvas"),w=canvas.width,h=canvas.height
const boxes=[], count=41
for(let i=-20;i<=20;i++)for(let j=-20;j<=20;j++){
 let y=1.4+Math.sin(i*.32)*Math.cos(j*.3)+.4*Math.sin(i+j*2.6);
 boxes.push([i,y*.5,j,.95,y,.95])
}
const n=boxes.length
const mx=new Float32Array(n*16)
boxes.forEach(([x,y,z,a,b,c],i)=>mx.set([a,0,0,0,0,b,0,0,0,0,c,0,x,y,z,1],16*i))
async function sample(render){
 const gl=canvas.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info')
 const browserRenderer=ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
 const wait=()=>new Promise(resolve=>requestAnimationFrame(resolve))
 const times=[],cpu=[]
 let t=performance.now(),ready=0
 for(let i=0;i<72;i++){
   await wait()
   const now=performance.now()
   render(12*Math.sin(i*.018),14,30*Math.cos(i*.018))
   const elapsed=performance.now()-now
   if(i===1)ready=performance.now()
   if(i>=12){times.push(now-t);cpu.push(elapsed)}
   t=now
 }
 const quant=(arr,p=.5)=>+arr.sort((a,b)=>a-b)[Math.floor(p*arr.length)].toFixed(2)
 window.result={n,width:w,height:h,cpuMs:quant(cpu),startMs:Math.round(ready),medianMs:quant(times),p95Ms:quant(times,.95),browserRenderer}
}
`
const examples={
 three:`import * as T from 'three'
 const engine=new T.WebGLRenderer({canvas,antialias:false})
 engine.setSize(w,h,false);engine.setClearColor(0xaad0ea)
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(52,w/h,.1,150)
 const light=new T.DirectionalLight(0xfff1da,2.2)
 light.position.set(3,7,2);scene.add(light,new T.AmbientLight(0xffffff,.34))
 const mesh=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:0xc19456,roughness:.83}),n)
 mesh.instanceMatrix.array.set(mx);mesh.instanceMatrix.needsUpdate=true;mesh.frustumCulled=false
 scene.add(mesh)
 await sample((x,y,z)=>{cam.position.set(x,y,z);cam.lookAt(0,0,0);engine.render(scene,cam)})
 `,
 babylon:`import {Engine,Scene,FreeCamera,Vector3,Color3,Color4,DirectionalLight,HemisphericLight,PBRMaterial,CreateBox,Mesh} from '@babylonjs/core'
 const engine=new Engine(canvas,false,{stencil:false,preserveDrawingBuffer:false},false)
 const scene=new Scene(engine);scene.useRightHandedSystem=true
 scene.clearColor=new Color4(.66,.81,.92,1)
 const cam=new FreeCamera("camera",new Vector3(0,14,30),scene)
 cam.fov=52*Math.PI/180;cam.minZ=.1;cam.maxZ=150
 const light=new DirectionalLight("sun",new Vector3(-3,-7,-2),scene);light.intensity=2.2
 new HemisphericLight("sky",new Vector3(0,1,0),scene).intensity=.34
 const m=new PBRMaterial("clay",scene);m.metallic=0;m.roughness=.83;m.albedoColor=Color3.FromHexString('#c19456').toLinearSpace()
 const box=CreateBox("field",{size:1},scene);box.material=m
 box.thinInstanceSetBuffer('matrix',mx,16,true)
 await scene.whenReadyAsync()
 await sample((x,y,z)=>{cam.position.set(x,y,z);cam.setTarget(Vector3.Zero());scene.render()})
 `,
 playcanvas:`import * as pc from 'playcanvas'
 const app=new pc.Application(canvas,{graphicsDeviceOptions:{antialias:false}})
 app.setCanvasResolution(pc.RESOLUTION_FIXED,w,h);app.scene.ambientLight=new pc.Color(.12,.12,.12)
 const cam=new pc.Entity();cam.addComponent("camera",{fov:52,nearClip:.1,farClip:150,clearColor:new pc.Color(.66,.81,.92)})
 app.root.addChild(cam)
 const sun=new pc.Entity();sun.addComponent("light",{type:"directional",intensity:2.2,color:new pc.Color(1,.94,.85)})
 sun.setEulerAngles(21,0,-16);app.root.addChild(sun)
 const p=new pc.Entity();p.addComponent("render",{type:"box"});app.root.addChild(p)
 const mat=new pc.StandardMaterial();mat.diffuse.fromString('#c19456');mat.gloss=.17;mat.update()
 const mesh=p.render.meshInstances[0];mesh.material=mat
 const buf=new pc.VertexBuffer(app.graphicsDevice,pc.VertexFormat.getDefaultInstancingFormat(app.graphicsDevice),n,{usage:pc.BUFFER_STATIC,data:mx.buffer})
 mesh.setInstancing(buf);mesh.cull=false
 await sample((x,y,z)=>{cam.setPosition(x,y,z);cam.lookAt(0,0,0);app.render()})
 `
}
const compiled={}, results=[]
for(const [name,code] of Object.entries(examples)){
 try{const b=await build({stdin:{contents:init+code,resolveDir:process.cwd(),loader:'js'},format:'esm',bundle:true,platform:'browser',minify:true,write:false})
 compiled[name]=b.outputFiles[0].contents
 console.log(name,compiled[name].length)}catch(e){console.error(name,e.message)}
}
const server=http.createServer((req,res)=>{
 let k=req.url.split('/').pop()
 if(k.endsWith('.js')){res.setHeader('Content-Type','text/javascript');res.end(compiled[k.slice(0,-3)])}
 else{res.setHeader('Content-Type','text/html');res.end('<!doctype html><meta name="viewport" content="width=device-width"><body style="margin:0"><canvas width="800" height="500"></canvas><script type=module src="/'+k+'.js"></script>')}
}).listen(0,'127.0.0.1')
try{
 const web=process.argv.includes('webkit')
 const b=await (web?webkit:chromium).launch(web?{}:{executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--use-gl=angle','--use-angle=d3d11','--enable-unsafe-swiftshader']})
 try{
 for(const k of Object.keys(compiled)){
 const p=await b.newPage({viewport:{width:800,height:500},hasTouch:true,deviceScaleFactor:1})
 try{
 p.on('console',m=>{if(m.type()==='error')console.log('console',m.text().slice(0,220))})
 p.on('pageerror',e=>console.log(k,'error',e.message.slice(0,220)))
 await p.goto('http://127.0.0.1:'+server.address().port+'/'+k,{timeout:90000})
 await p.waitForFunction(()=>window.result,null,{timeout:90000})
 const row={k,version:b.version(),jsBytes:compiled[k].length,gzip:gzipSync(compiled[k]).length,...await p.evaluate(()=>window.result)}
 console.log(row);results.push(row)
 await p.screenshot({path:'bench-'+k+(web?'-wk':'')+'.png'})
 }catch(e){console.log('failed',e.message.slice(0,240))}finally{await p.close()}
 }
 }finally{await b.close()}
 fs.writeFileSync(web?'bench-webkit.json':'bench.json',JSON.stringify(results,null,2))
}finally{server.close()}
