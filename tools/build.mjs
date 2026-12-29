import {build} from 'esbuild'
import {createHash} from 'node:crypto'
import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises'
export async function bundle(entry='src/game.js',prod=false){
 const code=await build({entryPoints:[entry],bundle:true,format:'iife',platform:'browser',
   target:['safari16','chrome107'],legalComments:'inline',minify:prod,
   charset:'utf8',write:false,define:{__DEV__:String(!prod)}})
 return code.outputFiles[0].contents
}
export async function delivery(){
 const get=async dir=>(await readdir('docs/'+dir)).sort().map(file=>dir+'/'+file)
 const packs=await Promise.all(['art','sound'].map(async id=>JSON.parse(await readFile('src/'+id+'.json','utf8'))))
 const resources=new Set(packs.flatMap(pack=>Object.values(pack).flat().map(row=>row[0])))
 const list=['index.html','frontier.js','interface.css','brand.svg','touch.png','frontier.webmanifest',
   ...await get('fonts'),...await get('licenses'),...[...resources].sort()]
 const template=await readFile('tools/worker.js','utf8')
 const hash=createHash('sha256').update(template)
 for(const file of list)hash.update(await readFile('docs/'+file))
 const version=hash.digest('hex').slice(0,14)
 const worker=template.replace('__KEY__',version).replace('__FILES__',JSON.stringify(list))
 await writeFile('docs/sw.js',worker)
 await writeFile('docs/.nojekyll','')
 console.log('Offline cache',version,list.length,'files')
 return list
}
export async function single(dest,list){
 const read=name=>readFile('docs/'+name,'utf8')
 const type={woff2:'font/woff2',svg:'image/svg+xml',png:'image/png',mp3:'audio/mpeg',bin:'application/octet-stream'}
 const data={}
 for(const file of list){
    const mime=type[file.split('.').pop()]
    if(!mime)continue
    data[file]='data:'+mime+';base64,'+(await readFile('docs/'+file)).toString('base64')
 }
 const css=(await read('interface.css')).replace(/url\((fonts\/[^)]+)\)/g,(_,path)=>'url('+data[path]+')')
 const code=(await read('frontier.js')).replace(/<\/script/gi,'<\\/script')
 const packed=Object.fromEntries(Object.entries(data).filter(([file])=>file.endsWith('.bin')||file.endsWith('.mp3')))
 const notices=await Promise.all(list.filter(file=>file.endsWith('.txt')).map(async file=>[file,await read(file)]))
 // The single-file build travels without the fonts and licenses folders.
 const embedded=JSON.stringify(Object.fromEntries(notices)).replaceAll('<','\\u003c')
 const html=(await read('index.html')).replace(/<link rel="manifest".*\n/,'')
  .replace('</head>',()=>'<script type="application/json" id="frontier-licenses">'+embedded+'</script>\n</head>')
  .replace('href="brand.svg"','href="'+data['brand.svg']+'"').replace('href="touch.png"','href="'+data['touch.png']+'"')
  .replace('<link rel="stylesheet" href="interface.css">',()=>'<style>'+css+'</style>')
  .replace('<script src="frontier.js" defer></script>',()=>'<script>globalThis.FRONTIER_FILES='+JSON.stringify(packed)+'<\/script><script>'+code+'</script>')
 await writeFile(dest,html)
 console.log('Single file',Buffer.byteLength(html),'bytes')
}
if(process.argv[1]?.endsWith('build.mjs')){
 await mkdir('docs',{recursive:true})
 const app=await bundle('src/game.js',true)
 await writeFile('docs/frontier.js',app)
 console.log('Browser code '+app.byteLength+' bytes')
 const list=await delivery()
 const ix=process.argv.indexOf('--offline')
 if(ix>=0)await mkdir('test-results',{recursive:true})
 if(ix>=0)await single(process.argv[ix+1]||'test-results/Frontier.html',list)
}
