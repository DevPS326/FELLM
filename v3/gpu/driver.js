/* JSON Lines protocol. The notebook never executes generated text. */
'use strict'
const readline=require('node:readline')
if (!globalThis.crypto) globalThis.crypto=require('node:crypto').webcrypto
const manifest=require('./manifest.json')
const engine=require('./engine.js').withPackage(manifest)
const lab=require('./lab.js').withEngine(engine)
const input=readline.createInterface({input:process.stdin,crlfDelay:Infinity})[Symbol.asyncIterator]()
async function recv(){
  const line=await input.next()
  if(line.done)throw Error('Notebook disconnected')
  return JSON.parse(line.value)
}
const send=msg=>process.stdout.write(JSON.stringify(msg)+'\n')
let queue=Promise.resolve()
const device={ready:true,ask(req){
  const one=async()=>{
    req.onStart?.()
    send({type:'generate',system:req.system,user:req.user,tokens:req.tokens})
    const reply=await recv()
    if(reply.error)throw Error(reply.error)
    return reply
  }
  const p=queue.then(one,one)
  queue=p.catch(()=>{})
  return p
}}
async function main(){
  const {action,map,question,source,depth,scores=[],ratings={},seed=0,approved}=await recv()
  const profile=engine.profileFor(lab.profile(scores),ratings)
  if(action==='plan'){
    const m=await engine.plan(question,source,depth,device,null,profile)
    return {...m,planner:'Deep · GPU'}
  }
  if(action==='lab')return await lab.evaluate(seed,device,new AbortController().signal)
  if(action!=='run'||!approved)throw Error('Approve the intent map before running.')
  if(map.example||map.mode!=='device')throw Error('Use an original question for the GPU package.')
  if(map.approved&&!engine.okMap(map))throw Error('Edited approval. Review the new map and approve it again.')
  const m=map.approved?map:engine.approve(map)
  const run=engine.runFor(m,profile)
  let count=0
  await engine.execute(run,{device,change:r=>{
    while(count<r.events.length)send({type:'event',event:r.events[count++]})
  }})
  return {run,scores,report:engine.packageReport(run)}
}
main().then(result=>{send({type:'result',result});process.stdin.destroy()}).catch(e=>{send({type:'error',error:e.message});process.exitCode=1;process.stdin.destroy()})
