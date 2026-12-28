import http from 'node:http'
import {readFile} from 'node:fs/promises'
import path from 'node:path'
import {bundle} from './build.mjs'
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.woff2':'font/woff2','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg','.webmanifest':'application/manifest+json'}
export async function serve(port=0,entry=null,html=null){
 const root=path.resolve('docs')
 const script=entry?await bundle(entry):null
 const server=http.createServer(async(req,res)=>{
   try{
     const url=new URL(req.url,'http://localhost/')
     const file=decodeURIComponent(url.pathname).slice(1)||'index.html'
     const full=path.resolve(root,file)
     if(!full.startsWith(root+path.sep))throw Error('path')
     if(file==='favicon.ico'){res.writeHead(204);res.end();return}
     const data=file==='frontier.js'&&script?script:file==='index.html'&&html?Buffer.from(html):await readFile(full)
     res.writeHead(200,{'Content-Type':types[path.extname(full)]||'application/octet-stream','Content-Length':data.byteLength,'Cache-Control':'no-cache'})
     res.end(data)
   }catch(err){res.writeHead(404);res.end('Not found')}
 })
 await new Promise((ok,bad)=>server.once('error',bad).listen(port,'127.0.0.1',ok))
 return {server,url:'http://127.0.0.1:'+server.address().port+'/'}
}
if(process.argv[1]?.endsWith('serve.mjs')){
 const instance=await serve(Number(process.env.PORT||4173),process.argv.includes('--dev')?'src/game.js':null)
 console.log(instance.url)
}
