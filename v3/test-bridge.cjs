const assert = require('node:assert/strict');
global.window = {};
global.prompt = () => 'https://unit-test.hf.space/';
const requests = [];
global.fetch = async (url, options) => { requests.push({url, options}); return options ? {ok:true, json:async()=>({event_id:'e1'})} : {ok:true}; };
class MockEventSource {
    constructor(url) { this.url=url; this.listeners={}; MockEventSource.last=this; }
    addEventListener(name, fn) { this.listeners[name]=fn; if (name==='complete') queueMicrotask(()=>fn({data:'["answer"]'})); }
    close() { this.closed=true; }
}
global.EventSource=MockEventSource;
require('./FELLM-HF-bridge.js');
(async()=>{ const d=new window.HFDevice(); await d.load(); const r=await d.ask({system:'sys',user:'test',tokens:42}); assert.equal(r.text,'answer'); assert.equal(requests[0].url,'https://unit-test.hf.space/config'); assert.deepEqual(JSON.parse(requests[1].options.body),{data:['sys','test',42]}); assert.equal(MockEventSource.last.url,'https://unit-test.hf.space/gradio_api/call/infer/e1'); assert.ok(MockEventSource.last.closed); console.log('Mock protocol pass'); })().catch(e=>{console.error(e); process.exitCode=1;});
