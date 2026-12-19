window.HFDevice = class {
    constructor() { this.ready = false; this.queue = Promise.resolve(); }
    async load(onProgress = () => {}) {
        const raw = prompt("Public Hugging Face Space URL (https://...hf.space). Prompts will be sent there; do not use sensitive data.");
        if (!raw) throw Error("Connection cancelled.");
        const u = new URL(raw);
        if (u.protocol !== "https:" || !/^[a-z0-9-]+\.hf\.space$/i.test(u.hostname) || u.pathname !== "/" || u.search || u.hash || u.username || u.password || u.port) throw Error("Use the public https://...hf.space root URL.");
        const response = await fetch(u.origin + "/config");
        if (!response.ok) throw Error("Space unavailable: " + response.status);
        this.base = u.origin; this.ready = true; onProgress(100);
    }
    ask(req) { const task = () => this.run(req); const p = this.queue.then(task, task); this.queue = p.catch(() => {}); return p; }
    async run(req) {
        if (!this.ready) throw Error("Connect to a Space first.");
        if (req.signal?.aborted) throw Error("Cancelled");
        req.onStart?.();
        const r = await fetch(this.base + "/gradio_api/call/infer", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({data:[req.system, req.user, req.tokens || 160]}), signal:req.signal});
        if (!r.ok) throw Error("Space request failed: " + r.status);
        const {event_id} = await r.json();
        if (!event_id) throw Error("No event ID received.");
        return this.events(event_id, req.signal);
    }
    events(id, signal) {
        return new Promise((resolve, reject) => {
            const es = new EventSource(this.base + "/gradio_api/call/infer/" + encodeURIComponent(id));
            const timer = setTimeout(() => finish(Error("Space timed out.")), 300000);
            const finish = (err, value) => { clearTimeout(timer); es.close(); signal?.removeEventListener("abort", abort); err ? reject(err) : resolve(value); };
            const abort = () => finish(Error("Cancelled"));
            signal?.addEventListener("abort", abort, {once:true});
            if (signal?.aborted) return abort();
            es.addEventListener("complete", e => { try { const data = JSON.parse(e.data); if (typeof data[0] !== "string") throw Error("Invalid Space response."); finish(null, {text:data[0], model:"Qwen/Qwen3-4B-Instruct-2507 (unverified)", revision:"HF Space"}); } catch (err) { finish(err); } });
            es.addEventListener("error", e => finish(Error(e.data || "Space stream failed.")));
        })
    }
    close() { this.ready = false; this.base = null; }
}