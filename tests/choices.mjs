import {simulate} from './road.mjs'
const failures=[]
const heard=new Set()
for(let n=0;n<16;n++){
 const branch=[1,2,4,8].map(bit=>n&bit?1:0)
 try{
   const {lines}=simulate({branch,hz:n%3===1?24:n%3===2?60:30,checkpoints:n%5<2,race:n===5})
   for(const id of lines)heard.add(id)
 }catch(e){failures.push([n,e.message]);console.error('FAIL',n,e.message)}
}
console.log('Voices in campaign',heard.size,'failed',failures.length)
if(failures.length)process.exitCode=1
