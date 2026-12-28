import {build} from 'esbuild'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
export async function bundle(entry='src/game.js',prod=false){
 const code=await build({entryPoints:[entry],bundle:true,format:'iife',platform:'browser',
   target:['safari16','chrome107'],legalComments:'inline',minify:prod,
   charset:'utf8',write:false,define:{__DEV__:String(!prod)}})
 return code.outputFiles[0].contents
}
if(process.argv[1]?.endsWith('build.mjs')){
 await mkdir('docs',{recursive:true})
 const app=await bundle('src/game.js',true)
 await writeFile('docs/frontier.js',app)
 console.log('Browser code '+app.byteLength+' bytes')
}
