/* One local inference worker. No keys, chat history, server-side calls or model switching. */
(() => {
  'use strict'
  const model = 'onnx-community/Qwen2.5-1.5B-Instruct'
  const revision = 'd54957e3af1be04546436e874a60fe386041b244'
  const runtime = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2/dist/'
  const size = 1578954293
  const manifest = Object.freeze({model,revision, runtime, dtype:'q8', engine:'3.0.0', prompts:3, policy:3, grader:3})
  // This function is bundled into a blob worker so the HTML also works without a web server.
  function inference() {
    let pipe, config
    self.onmessage = async ({data}) => {
      const {id,task}=data
      try {
        if(task==='init'){
          config=data.config
          const {env,pipeline}=await import(config.runtime+'transformers.min.js')
          env.allowLocalModels=false
          env.useBrowserCache=typeof caches!=='undefined'
          env.backends.onnx.wasm.numThreads=self.crossOriginIsolated?Math.min(4,self.navigator.hardwareConcurrency||1):1
          env.backends.onnx.wasm.proxy=false
          env.backends.onnx.wasm.wasmPaths=config.runtime
          if(config.local){
            env.remoteHost=config.local
            env.remotePathTemplate='qwen/'
            env.useBrowserCache=false
          }
          let sent=0
          pipe=await pipeline('text-generation',config.model,{
            revision:config.revision,device:'wasm',dtype:config.dtype,
            progress_callback(x){
              if(!x.file?.endsWith('.onnx')||x.status!=='progress')return
              const progress=Math.floor(100*x.loaded/(x.total||config.size))
              if(progress<=sent)return
              sent=progress
              self.postMessage({id,progress:Math.min(100,progress)})
            }
          })
          self.postMessage({id,ready:true})
          return
        }
        if(!pipe)throw Error('The device model is not loaded.')
        const clean=s=>String(s).replace(/<\|[^>]*\|>/g,'').replace(/\0/g,'')
        const p='<|im_start|>system\n'+clean(data.system)+'<|im_end|>\n<|im_start|>user\n'+clean(data.user)+'<|im_end|>\n<|im_start|>assistant\n'
        const ans=await pipe(p,{max_new_tokens:data.tokens,do_sample:false,return_full_text:false,repetition_penalty:1.08})
        const value=ans?.[0]?.generated_text
        if(typeof value!=='string'||!value.trim())throw Error('No answer received.')
        self.postMessage({id,text:value.trim(),model:config.model,revision:config.revision})
      } catch(err) {
        self.postMessage({id,error:String(err?.message||err).slice(0,260)})
      }
    }
  }
  class Device {
    constructor(){
      this.jobs=new Map()
      this.seq=0
      this.ready=false
      this.queue=Promise.resolve()
    }
    send(data,ms){
      return new Promise((resolve,reject)=>{
        const id=++this.seq
        const timer=setTimeout(()=>this.close('Timed out. Reload the local model to try again.'),ms)
        this.jobs.set(id,{resolve,reject,timer})
        this.worker.postMessage({...data,id})
      })
    }
    async load(onProgress=()=>{}){
      if(this.ready)return
      if(this.starting)return this.starting
      this.starting=this.init(onProgress)
      try{await this.starting}finally{this.starting=null}
    }
    async init(onProgress){
      const config={...manifest,size}
      // The optional static launcher serves a fully cached copy on loopback.
      if(['localhost','127.0.0.1','[::1]'].includes(location.hostname)){
        try {
          const url=new URL('weights/',location.href)
          const check=await fetch(url+'ready.json',{cache:'no-store'})
          if(check.ok&&(await check.json()).revision===revision){
            config.local=url.href
            config.runtime=url+'runtime/'
          }
        }catch{}
      }
      const url=URL.createObjectURL(new Blob(['('+inference.toString()+')()'],{type:'text/javascript'}))
      const w=this.worker=new Worker(url,{type:'module'})
      URL.revokeObjectURL(url)
      w.onmessage=({data})=>{
        if(w!==this.worker)return
        const pending=this.jobs.get(data.id)
        if(!pending)return
        if(data.progress!=null){onProgress(data.progress);return}
        clearTimeout(pending.timer)
        this.jobs.delete(data.id)
        if(data.error)pending.reject(Error(data.error))
        else pending.resolve(data)
      }
      w.onerror=e=>{if(w===this.worker)this.close(e.message||'Browser could not start the worker.')}
      try{await this.send({task:'init',config},45*60*1000);this.ready=true}
      catch(e){if(w===this.worker)this.close();throw e}
    }
    ask(req){
      const task=async()=>{
        if(req.signal?.aborted)throw Error('Cancelled')
        if(!this.ready)throw Error('Local model unavailable. Load it in Device settings.')
        const stop=()=>this.close('Cancelled')
        req.signal?.addEventListener('abort',stop,{once:true})
        req.onStart?.()
        try{return await this.send({task:'generate',system:req.system,user:req.user,tokens:req.tokens||160},300000)}
        finally{req.signal?.removeEventListener('abort',stop)}
      }
      const p=this.queue.then(task,task)
      this.queue=p.catch(()=>{})
      return p
    }
    close(reason='Model unloaded'){
      this.worker?.terminate()
      this.worker=null
      this.ready=false
      for(const p of this.jobs.values()){clearTimeout(p.timer);p.reject(Error(reason))}
      this.jobs.clear()
    }
  }
  const api={Device,manifest,size}
  if(typeof module!=='undefined')module.exports=api
  else globalThis.LocalInference=api
})()
