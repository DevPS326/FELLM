// the test bench: the real engine on prepared minds, with a clock that only moves when everybody is waiting
import { createRequire } from 'node:module'; import { run } from '../run.mjs';
const req = createRequire(import.meta.url);
export const M = req('../site/core.js'), K = req('../site/state.js'), G = req('../site/deep.js'), W = req('../site/prompts.js'), A = req('../site/answer.js'), C = req('../site/engine.js'), N = req('../site/demo.js');
export const J = o => ({ text: JSON.stringify(o) });
export function clock(start) { // virtual time: nothing here waits for real
  let t = start || Date.parse('2026-12-16T05:30:00Z'), q = [], n = 0; const now = () => t, later = (f, ms) => { const y = { at: t + ms, n: n++, f }; q.push(y); return () => { q = q.filter(z => z !== y); }; }, calm = async () => { for (let i = 0; i < 6; i++) await new Promise(r => setImmediate(r)); };
  async function drain(p, max) { let done = false, out, err; p.then(v => { done = true; out = v; }, e => { done = true; err = e; }); for (let i = 0; i < (max || 200000); i++) { await calm(); if (done) { if (err) throw err; return out; } if (!q.length) { await calm(); if (done) continue; throw Error('everybody waits and nothing is due'); } q.sort((a, b) => a.at - b.at || a.n - b.n); const y = q.shift(); t = Math.max(t, y.at); y.f(); } throw Error('too long'); }
  return { now, later, drain, calm, set: v => { t = v; }, pending: () => q.length };
}
const SLOW = N.TAKES;
export function minds(base, over, opt) { // base: stage -> reply; over: stage -> (o, plain) => reply. Replies take time, may be cut off, and arrive in pieces
  opt = opt || {}; const ck = opt.clock || clock(opt.at ? Date.parse(opt.at) : undefined), log = [];
  const ask = o => new Promise((ok, no) => {
    const rec = { entity: o.entity, stage: o.stage, at: ck.now(), prompt: o.prompt, model: o.model, effort: o.effort, web: o.web, task: o.meta && o.meta.t && o.meta.t.id }; log.push(rec); let over1 = false; const f = (over || {})[o.stage], plain = () => base[o.stage](o), ms = (opt.slow && opt.slow(o)) || SLOW[o.stage] || 5000; const offs = [];
    const end = (g, v) => { if (over1) return; over1 = true; offs.forEach(x => x()); rec.end = ck.now(); g(v); }; if (o.signal) { if (o.signal.aborted) return end(no, { code: 'cancelled' }); o.signal.addEventListener('abort', () => end(no, { code: 'cancelled' })); }
    Promise.resolve().then(() => (f ? f(o, plain) : plain())).then(a => { if (a === undefined) a = plain(); if (typeof a === 'string') a = { text: a }; if (a && !a.text && !a.sources && typeof a === 'object') a = J(a); rec.text = a && a.text;
      if (o.onText && a && a.text && !opt.silent) for (const p of [0.35, 0.6, 0.85]) offs.push(ck.later(() => { if (!over1) o.onText(a.text.slice(0, Math.floor(a.text.length * p))); }, Math.round(ms * p))); offs.push(ck.later(() => { if (o.onText && a && a.text && !opt.silent && !over1) o.onText(a.text); end(ok, a && Object.assign({ model: o.model, tier: o.tier, sources: [] }, a)); }, ms)); }).catch(e => { offs.push(ck.later(() => end(no, e), opt.failFast ? 10 : Math.round(ms / 2))); });
  });
  return { ask, log, ck, run };
}
export function bench(base, over, opt) { opt = opt || {}; const p = minds(base, over, opt), h = C.create({ ask: p.ask, run: opt.noCode ? null : run, now: p.ck.now, later: p.ck.later, onEvent: opt.onEvent, pkg: opt.pkg, host: Object.assign({ model: true, stream: true, cancel: true, storage: true, web: !!opt.web, sourceText: false, background: false }, opt.host) }); return Object.assign(p, { h }); }
export async function go(demo, over, opt) { // the whole way: map, yes, run
  opt = Object.assign({ web: demo.web, at: demo.at, zone: demo.zone, depth: demo.depth }, opt); const p = bench(demo.say, over, opt), s = await p.ck.drain(p.h.map(opt.q || demo.q, { zone: opt.zone, depth: opt.depth })); (opt.pick || demo.pick || []).forEach((k, i) => { if (s.asks[i] && k != null) { s.asks[i].pick = k; s.asks[i].guessed = false; } }); if (opt.edit) opt.edit(s); K.approve(s);
  const R = p.h.solve(s, Object.assign({ pkgId: 'PKG-PIUVM', demo: true }, opt.run)); if (opt.during) opt.during(R, p); await p.ck.drain(R.done); if (R.crash && !opt.crashOk) throw R.crash; return Object.assign(p, { s, R, S: R.S, D: R.D, x: id => R.D.nodes[id], n: id => K.nodeBy(R.S, id) });
}
