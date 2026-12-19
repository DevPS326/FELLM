/* Prayog: the laboratory. The same fresh questions go through different systems, every answer is graded by code against a key that code worked out, and instructions are tried on pairs.
   What is compared differs in one thing only. What it cost is written beside what it brought, and a difference that could be luck is called that. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./core.js'), require('./state.js'), require('./engine.js'), require('./prompts.js'), require('./problems.js'));
  else root.Prayog = factory(root.Mool, root.Khata, root.Chaar, root.Shabd, root.Sawaal);
})(typeof self !== 'undefined' ? self : this, function (M, K, C, W, S) {
  'use strict';
  const { signTest, wilson, parseJSON, programs, str, arr, norm, numbers, cost, est, hash, mid } = M, { ENT } = K;
  const SYS = {
    A: { name: 'Center akela, ek call', short: 'Akela Center' },
    B: { name: 'Center akela, utni hi calls, sabse zyada baar aaya jawab', short: 'Center, baar-baar' },
    B2: { name: 'Mazboot akela Center: utni hi calls, program chalana, apna jawab sudhaarna', short: 'Mazboot Center' },
    C: { name: 'Chaaron, seedhe nirdesh, Deep ke faislon ke bina', short: 'Chaaron, bina Deep' },
    D: { name: 'Chaaron, Deep apne faisle leta hai, par purani yaad nahi', short: 'Deep ke saath' },
    E: { name: 'Poora V2.1: Deep aur yaaddasht dono', short: 'Poora V2.1' },
    F: { name: 'V2.1, par ek seekha hua ishaara band', short: 'Ek ishaara band' }
  };
  const ASKS = [['A', 'E', 'Kul fayda: akele Center se poore V2.1 tak'], ['B2', 'E', 'Dhaanche ka asli fayda: mazboot akele Center ke muqable, barabar kharch par'], ['B', 'E', 'Baar-baar poochne ke muqable'], ['C', 'D', 'Deep ke faislon ka fayda'], ['D', 'E', 'Yaaddasht ka fayda'], ['F', 'E', 'Us ek ishaare ka fayda']];
  const ONLY = { 'C|D': 'sirf Deep ke ishaare, baant aur ranneeti', 'D|E': 'sirf yaaddasht', 'F|E': 'sirf wo ek ishaara', 'B2|E': 'ek dimaag ya chaar; calls barabar, baaki farak neeche likha hai' }; // what alone differs between two systems

  function create({ ask, run, now, pkg, onEvent }) {
    const models = Object.assign({}, C.PACKAGE, pkg || {}), clock = now || (() => Date.now()), say = (t, d) => { try { onEvent && onEvent(Object.assign({ t }, d)); } catch (e) { /* the view never stops the work */ } };
    const one = async (entity, prompt, o) => { const at = clock(), a = await ask({ entity, stage: 'solo', model: models[entity].model, tier: models[entity].tier, effort: (o && o.effort) || 'medium', prompt, web: false, signal: o && o.signal, fresh: !!(o && o.fresh), meta: (o && o.meta) || {} }); return { text: String((a && a.text) || ''), cost: cost(models[entity].tier, est(prompt), est(a && a.text)), tokens: est(prompt) + est(a && a.text), ms: clock() - at, drift: !!(a && a.drift) }; };
    const key = t => { const s = S.short(t), n = numbers(s); return n.length === 1 ? 'n' + n[0] : norm(s).replace(/[^\p{L}\p{N} ]/gu, ''); }, sum = (L, k) => L.reduce((a, y) => a + y[k], 0);
    async function single(p, o) { const a = await one('Center', p.q + S.ASK, o); return { ok: S.grade(p, a.text), said: S.short(a.text), calls: 1, cost: a.cost, tokens: a.tokens, ms: a.ms }; }
    async function many(p, k, o) { // the same head asked again and again: what it says most often is taken
      const G = new Map(), all = [], t0 = clock(); for (let i = 0; i < k; i += 2) { const L = await Promise.all([0, 1].slice(0, Math.min(2, k - i)).map(() => one('Center', p.q + S.ASK, Object.assign({}, o, { fresh: true })))); for (const a of L) { const y = key(a.text), g = G.get(y) || { n: 0, text: a.text }; g.n++; G.set(y, g); all.push(a); } say('many', { n: all.length, k }); }
      const best = [...G.values()].sort((a, b) => b.n - a.n)[0]; return { ok: S.grade(p, best.text), said: S.short(best.text), calls: all.length, cost: sum(all, 'cost'), tokens: sum(all, 'tokens'), ms: clock() - t0, votes: best.n, first: S.grade(p, all[0].text) };
    }
    const TOOL = '\n\nIf it helps, write one plain JavaScript program in a block that starts with ```js d1 and ends with return and the value. It will be run and you will see the result before you finish.';
    async function strong(p, k, o) { // one head with what the four have: a machine for its sums, and as many chances to go over its own work
      const all = [], t0 = clock(); let text = '', said = [], first = null, runs = 0; for (let i = 0; i < k; i++) {
        const a = await one('Center', (i ? W.redo('Center', p.q, text, TOOL + S.ASK) : p.q + TOOL + S.ASK), Object.assign({}, o, { fresh: true })); all.push(a); text = a.text; const code = Object.values(programs(text).found)[0]; if (code && run) { const r = await Promise.resolve(run(C._.bodyOf(code, {}))).catch(e => ({ ok: false, error: str(e && e.message, 100) })); runs++; text += `\n\nThe program returned: ${r.ok ? JSON.stringify(r.value) : 'an error: ' + str(r.error, 100)}`; } if (first == null) first = S.grade(p, a.text); said.push(key(a.text)); say('many', { n: all.length, k }); if (said.length >= 3 && said.slice(-3).every(y => y === said[said.length - 1])) break; } // three times the same after going over it: more of it would only cost
      const last = all[all.length - 1].text; return { ok: S.grade(p, last), said: S.short(last), calls: all.length, cost: sum(all, 'cost'), tokens: sum(all, 'tokens'), ms: clock() - t0, first, runs };
    }
    async function full(p, o) { // the whole machine, without anybody at the bridge: what the question leaves open stays open
      const t0 = clock(), h = C.create({ ask: m => ask(Object.assign({}, m, { exam: true })), run, now, pkg, host: { model: true, stream: true, cancel: true, web: false }, onEvent: o && o.onEvent }), s = await h.map(p.q, { signal: o && o.signal, depth: 'live', zone: (o && o.zone) || 'UTC', web: false }); if (s.error) throw s.error; if (s.kind === 'chat') s.kind = 'task'; K.approve(s);
      const R = h.solve(s, { tail: S.TAIL, neutral: !!(o && o.neutral), memory: (o && o.memory) || null, pkgId: (o && o.pkgId) || '' }); if (o && o.signal) o.signal.addEventListener('abort', () => R.halt(), { once: true }); await R.done; if (R.S.closed.error) throw R.S.closed.error; return Object.assign(grade(p, R), { ms: clock() - t0, run: R });
    }
    function grade(p, R) { // several measures, never one score: what was covered, what stands on proof, what was honestly left open, what was put right and what was spoiled
      const { D } = R, S1 = R.S, a = K.last(S1), text = a ? a.text : '', N = K.active(S1), top = N.filter(n => D.nodes[n.id].valued && n.ends.length).pop(), c0 = top && D.nodes[top.id].looks.Center, v0 = c0 && (c0.mine || Object.values(c0.vals)[0]), first = v0 ? S.grade(p, 'JAWAB: ' + M.say(v0)) : null, ok = S.grade(p, text);
      return { ok, said: S.short(text), calls: S1.calls.length, cost: S1.calls.reduce((z, c) => z + (c.cost || 0), 0), tokens: S1.calls.reduce((z, c) => z + c.in + c.out, 0), first, cover: D.score.ends ? D.score.done / D.score.ends : 0, backed: D.proof.claims ? D.proof.backed / D.proof.claims : null, firm: D.tally.total ? D.tally.firm / D.tally.total : 0, open: N.filter(n => D.nodes[n.id].status === 'unknown').length, fixed: first === false && ok, broke: first === true && !ok, extra: S1.tasks.filter(t => t.pool === 'extra' && t.effect).length };
    }
    async function system(id, p, o) { o = o || {}; const k = Math.max(3, Math.min(40, o.k || 18)); if (id === 'A') return single(p, o); if (id === 'B') return many(p, k, o); if (id === 'B2') return strong(p, k, o); if (id === 'C') return full(p, { ...o, neutral: true, memory: null }); if (id === 'D') return full(p, { ...o, memory: null }); return full(p, { ...o, memory: id === 'F' && o.memory ? Object.assign({}, o.memory, { lessons: arr(o.memory.lessons).filter(l => l.id !== o.off) }) : o.memory || null }); }

    // ---------- learning: where is an entity weak, what instruction might help, does it ---------
    const keyOf = p => `${p.fam}:${p.drawer || ''}:${hash(p.q)}`;
    async function practice(e, P, o) { const out = []; for (let i = 0; i < P.length; i += 2) { if (o && o.signal && o.signal.aborted) break; out.push(...await Promise.all(P.slice(i, i + 2).map(async p => { const a = await one(e, W.solo(e, p.q, (o && o.look) || '', S.ASK), o); return { key: keyOf(p), fam: p.fam, trait: p.trait, n: p.n, q: p.q, want: p.key, trap: p.trap, ok: S.grade(p, a.text), said: S.short(a.text).slice(0, 160), drift: a.drift }; }))); say('practice', { done: out.length, of: P.length, rows: out }); } return out; }
    async function lesson(e, rows, tried, o) { // Deep sees only the mistakes; the instruction may hold no answer
      const bad = rows.filter(y => !y.ok).slice(0, 4).map(y => ({ q: y.q, said: y.said, key: y.want, trap: y.trap })), a = await one('Deep', W.lesson(e, bad, tried), o), y = parseJSON(a.text) || {}, t = str(y.text, 260), nums = numbers(bad.map(b => b.q + ' ' + b.key).join(' ')).filter(n => n > 2); if (t.length < 12 || numbers(t).some(n => nums.includes(n))) return null; return { text: t, when: str(y.when, 80) };
    }
    async function pairs(e, look, list, o) { // every question twice, with and without the instruction, in a drawn order; list: [{p, own}]
      const rows = []; for (const { p, own } of list) { if (o && o.signal && o.signal.aborted) break; const flip = parseInt(hash(p.q).slice(0, 3), 36) % 2, two = await Promise.all((flip ? ['', look] : [look, '']).map(k => one(e, W.solo(e, p.q, k, S.ASK), Object.assign({}, o, { fresh: true })))), [a, b] = flip ? two.slice().reverse() : two; rows.push({ key: keyOf(p), fam: p.fam, own: !!own, with: S.grade(p, a.text), without: S.grade(p, b.text), q: p.q, want: p.key, a: S.short(a.text).slice(0, 80), b: S.short(b.text).slice(0, 80) }); say('pairs', { done: rows.length, of: list.length, rows }); } return rows;
    }
    return { system, single, many, strong, full, grade, practice, lesson, pairs, models };
  }

  // ---------- which questions a lesson is tried on: first its own kind, then kinds it has never met ----------
  function draw(stage, les, from, n) { // from: how many of each family have been used before
    const used = f => (from[f] = (from[f] || 0) + 1) - 1, own = S.F.filter(f => f.id === les.fam || (!les.fam && les.traits.includes(f.trait))), kin = S.F.filter(f => !own.includes(f) && les.traits.includes(f.trait)), far = S.F.filter(f => !own.includes(f) && !kin.includes(f)), out = [];
    if (stage === 'cert') { const L = kin.length ? [...kin, ...far.slice(0, Math.max(1, 4 - kin.length))] : far; for (let i = 0; i < n; i++) { const f = i % 3 === 2 && far.length ? far[(i * 5) % far.length] : L[i % L.length]; out.push({ p: S.make(f.id, 'trial', used(f.id)), own: true }); } return out; }
    for (let i = 0; i < n; i++) { const mine = i % 4 !== 3 || !far.length, f = mine ? own[i % Math.max(1, own.length)] : far[(i * 3) % far.length]; if (f) out.push({ p: S.make(f.id, 'trial', used(f.id)), own: mine }); } return out;
  }

  // ---------- what a comparison is worth ----------
  function compare(rows, x, y) { // rows: {sys: {A: {ok}, E: {ok}}}; only questions that both have answered count
    const R = rows.filter(r => r.sys[x] && r.sys[y]), n = R.length, win = R.filter(r => !r.sys[x].ok && r.sys[y].ok).length, loss = R.filter(r => r.sys[x].ok && !r.sys[y].ok).length, p = signTest(win, loss), d = win + loss, gain = n ? (win - loss) / n : 0, w = wilson(win, d), range = n && d ? w.map(v => (2 * v - 1) * d / n) : [0, 0], share = n ? d / n : 0;
    const need = gain ? Math.ceil(7.85 * Math.max(share, 0.02) / (gain * gain)) : 0, more = k => { const a = mid(R.map(r => r.sys[x][k]).filter(v => v != null)), b = mid(R.map(r => r.sys[y][k]).filter(v => v != null)); return a != null && b != null ? { x: a, y: b, times: a ? b / a : null } : null; }; // the rest of the difference: calls, words and time
    const text = !n ? 'Abhi tulna nahi hui' : n < 10 ? `Sirf ${n} sawaal: abhi kuch kehna jaldi hai (${win} ke muqable ${loss})` : p < 0.05 ? `${win > loss ? SYS[y].short : SYS[x].short} aage: ${Math.max(win, loss)} sawaal sirf usne sahi kiye, ${Math.min(win, loss)} sirf doosre ne` : d === 0 ? `Koi farak nahi dikha (${n} sawaal, dono har baar ek jaise)` : `Saaf nahi: ${win} ke muqable ${loss}. Aisa farak ittefaq se bhi aata hai`;
    return { x, y, n, win, loss, p, gain, range, sure: n >= 10 && p < 0.05, need, text, only: ONLY[`${x}|${y}`] || '', calls: more('calls'), tokens: more('tokens'), ms: more('ms'), cost: more('cost') };
  }
  function measures(rows, id) { // one system, several measures side by side
    const L = rows.map(r => r.sys[id]).filter(Boolean), share = (f, B) => { const A = L.filter(B || (() => true)); return A.length ? { k: A.filter(f).length, n: A.length, range: wilson(A.filter(f).length, A.length) } : null; }, avg = k => { const V = L.map(y => y[k]).filter(v => v != null); return V.length ? V.reduce((a, b) => a + b, 0) / V.length : null; };
    return { n: L.length, right: share(y => y.ok), fixed: share(y => y.fixed, y => y.first === false), broke: share(y => y.broke || (y.first === true && !y.ok), y => y.first === true), cover: avg('cover'), firm: avg('firm'), backed: avg('backed'), calls: mid(L.map(y => y.calls)), tokens: mid(L.map(y => y.tokens).filter(v => v != null)), ms: mid(L.map(y => y.ms).filter(v => v != null)), cost: mid(L.map(y => y.cost)) };
  }
  const plan = (ids, n, k) => ids.reduce((a, id) => a + n * (id === 'A' ? 1 : k || 20), 0); // roughly how many calls a comparison will take
  return { create, compare, measures, draw, plan, SYS, ASKS, ONLY };
});
