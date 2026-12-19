/* Chaar-entity harness, v2.1: Deep's quick mind. Pure rules over the book: they read the state and say what is worth doing, by whom, and when to stop.
   This is one of Deep's three sides, and they do not see the same things. The quick side (here) sees states, versions, counts and the trail of pages, and needs no model.
   The strategic side (prompt "strategy") sees results and what was tried, and chooses methods. The independent side (prompt "first") sees only the approved map, like everybody else.
   Every number called an estimate is one: a rule of thumb that orders the work. It is never shown as a probability or as a benefit that was measured. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./core.js'), require('./state.js'));
  else root.Gehra = factory(root.Mool, root.Khata);
})(typeof self !== 'undefined' ? self : this, function (M, K) {
  'use strict';
  const { str, arr, norm, has, uniq, like, hash, stable, numbers, agree, canon, words, AND } = M, { ENT, THREE, KINDS, FIRM, nodeBy, claimBy, subsOf, active, above, below, admit, ends, open, isLive, spot } = K;

  const DEPTH = { live: { calls: 48, extra: 10, steps: 9, all: 14, floor: 0.16, strategy: 2, ladder: 2, revs: 3, rounds: 2, effort: { map: 'medium', plan: 'medium', first: 'medium', strategy: 'medium', final: 'medium', search: 'medium' } },
    research: { calls: 96, extra: 26, steps: 12, all: 22, floor: 0.07, strategy: 5, ladder: 4, revs: 4, rounds: 3, effort: { map: 'medium', plan: 'high', first: 'high', strategy: 'high', final: 'high', search: 'high', review: 'medium', counter: 'medium', match: 'medium', other: 'high', check: 'high', simulate: 'high' } } };
  const SLOTS = 4, RESERVE = 4; // calls at once; calls always kept back for writing, checking and mending the answer

  // =====================================================================  where the extra effort should go
  const EVEN = { Center: 34, Left: 33, Right: 33 };
  const LEAN = { saboot: { Left: 15, Center: 20, Right: 65 }, hisaab: { Left: 65, Center: 20, Right: 15 }, hal: { Left: 20, Center: 60, Right: 20 }, khatra: { Left: 20, Center: 25, Right: 55 }, aakhri: { Left: 40, Center: 30, Right: 30 } };
  const WHY = { saboot: 'saboot nahi mila', hisaab: 'hisaab ya tark mein takraav hai', hal: 'ek se zyada hal khade hain', khatra: 'asli duniya mein bigadne ka khatra hai', aakhri: 'aakhri jaanch ka waqt hai' };
  const servesMust = (S, n) => { const up = above(S, [n.id]), E = new Set(up.flatMap(u => u.ends)); return S.scope.ends.filter(e => isLive(e) && E.has(e.id)); };
  const contested = (n, x) => !!x && x.valued && n.kind !== 'fact' && x.groups.length > 1 && x.own === 'consensus' && !x.seconds.length; // a sum on which they first differed and then merely agreed
  const closed = (S, id) => S.notes.some(y => y.kind === 'bounded' && y.node === id && y.at >= ((nodeBy(S, id) || {}).hist || []).reduce((a, h) => Math.max(a, h.at), 0));
  const needsTest = (S, n) => ['logic', 'choice'].includes(n.kind) && (S.run.depth === 'research' || S.scope.stakes !== 'low') && (n.key || n.ends.length > 0);
  function owes(S, D, n) { // a weighty statement in words that carries a required result and that nobody has tried to break yet
    const y = D.nodes[n.id], c = y && y.main && claimBy(S, y.main); return !!c && !y.valued && needsTest(S, n) && !arr(c.tried).length && !['supported', 'verified'].includes(y.status) && !closed(S, n.id) && ends(S.scope).some(e => e.must && arr((D.ends[e.id] || {}).tops).includes(n.id));
  }
  const unshaken = (S, D, n, lim) => { const x = D.nodes[n.id]; return arr(x && x.shaken).filter(h => !h.checked) .length && S.tasks.filter(t => t.kind === 'sense' && t.state !== 'void' && t.nodes.includes(n.id)).length < (lim || DEPTH[S.run.depth]).rounds + 1 ? x.shaken.filter(h => !h.checked) : []; }; // a changed optional support whose effect here nobody has checked yet, within the checks allowed
  function impact(S, D, n) { const E = servesMust(S, n), c = contested(n, D.nodes[n.id]) || owes(S, D, n), must = E.filter(e => e.must && (c || !(D.ends[e.id] || {}).ready)).length, nice = E.length - E.filter(e => e.must).length; return Math.min(1, 0.2 + 0.3 * must + 0.1 * nice + (n.key ? 0.15 : 0)); }
  function situation(S, D) { // what stands in the way right now, weighed by how much hangs on it
    const P = [], add = (key, L) => { if (L.length) P.push({ key, w: +L.reduce((a, n) => a + impact(S, D, n), 0).toFixed(2), on: L.map(n => n.id), why: WHY[key] }); }, N = active(S).filter(n => D.nodes[n.id].barrier);
    add('saboot', N.filter(n => n.kind === 'fact' && ['unknown', 'consensus', 'disputed'].includes(D.nodes[n.id].own)));
    add('hisaab', N.filter(n => D.nodes[n.id].valued && D.nodes[n.id].own === 'disputed'));
    add('hal', N.filter(n => !D.nodes[n.id].valued && n.kind !== 'fact' && D.nodes[n.id].sides.length > 1 && !FIRM.has(D.nodes[n.id].status)));
    add('khatra', N.filter(n => n.kind === 'choice' && D.nodes[n.id].main && !arr((claimBy(S, D.nodes[n.id].main) || {}).tried).length));
    return P.sort((a, b) => b.w - a.w);
  }
  function split(P) { // the shares of the situations that apply, mixed by their weight, as whole percent
    if (!P.length) return { ...EVEN }; const T = P.reduce((a, p) => a + p.w, 0) || 1, raw = THREE.map(e => P.reduce((a, p) => a + LEAN[p.key][e] * p.w, 0) / T), out = {}; let left = 100;
    THREE.forEach((e, i) => { out[e] = i === 2 ? left : Math.round(raw[i]); left -= out[e]; }); return out;
  }
  function tidyShare(y) { const v = THREE.map(e => Math.min(80, Math.max(10, +((y || {})[e.toLowerCase()]) || 0))), t = v[0] + v[1] + v[2]; if (!y || THREE.some(e => !Number.isFinite(+y[e.toLowerCase()]))) return null; const a = Math.round(v[0] / t * 100), b = Math.round(v[1] / t * 100); return { Center: a, Left: b, Right: 100 - a - b }; }

  // =====================================================================  how much a piece of work seems worth
  const DOUBT = { disputed: 1, stale: 1, pending: 1, unknown: 0.9, invalid: 0.8, consensus: 0.55, ready: 0.35, conditional: 0.25, supported: 0.12, verified: 0.04 };
  const GAIN = { search: 0.6, check: 0.55, other: 0.45, review: 0.4, counter: 0.35, simulate: 0.35, sense: 0.3, split: 0.5, add: 0.4 }, SLOW = { search: 0.35, simulate: 0.25, other: 0.2, check: 0.15, counter: 0.15, review: 0.1, sense: 0.1, split: 0.1, add: 0.2 };
  function gain(kind, memo) { const g = GAIN[kind] || 0.3, m = memo && memo.ops && memo.ops[kind]; return m && m.n >= 5 ? { v: (g * 6 + m.good) / (6 + m.n), learned: m.n } : { v: g, learned: 0 }; } // below five measured uses nothing is known about how well it works here
  const evver = (S, D, ids) => hash(stable(ids.map(id => { const n = nodeBy(S, id), x = D.nodes[id]; return [id, n ? n.rev : 0, x ? x.claims.flatMap(c => D.claims[c].accepted.concat(D.claims[c].against)).sort() : [], x ? x.seconds.length : 0]; }))); // what counts as new evidence: an accepted page, another derivation, a new version. A new wording does not
  const sigOf = (S, D, o) => [o.kind, o.nodes.slice().sort().join('+'), (o.claims || []).slice().sort().join('+'), evver(S, D, o.nodes), norm(o.key || o.method || '').slice(0, 120)].join('|');
  function estimate(S, D, o, memo) {
    const N = o.nodes.map(id => nodeBy(S, id)).filter(Boolean); if (!N.length) return null; const top = N.map(n => ({ n, i: impact(S, D, n) })).sort((a, b) => b.i - a.i)[0], x = D.nodes[top.n.id] || { status: 'pending' };
    const past = S.tasks.filter(t => t.pool === 'extra' && t.nodes.some(id => o.nodes.includes(id)) && t.state !== 'retired'), same = past.filter(t => t.kind === o.kind).length, g = gain(o.kind, memo);
    const e = { impact: +top.i.toFixed(2), doubt: o.doubt != null ? o.doubt : DOUBT[x.own] || 0.3, gain: +(g.v * (o.boost || 1)).toFixed(2), reach: +Math.min(2, 1 + 0.25 * (above(S, [top.n.id]).length - 1)).toFixed(2), again: +(same + 0.3 * (past.length - same)).toFixed(1), slow: SLOW[o.kind] || 0.2, learned: g.learned };
    e.total = +(e.impact * e.doubt * e.gain * e.reach / (1 + e.again + e.slow)).toFixed(3); return e;
  }

  // =====================================================================  looking for a page in another way, not once more in the same way
  const LADDER = {
    issuer: { say: 'jaari karne wale ka apna page, theek tareekh ke saath', en: n => `go to the site of the body that issues this (${n.issuer || 'first find out which body that is'}) and look in its news, schedule, notices or records for the page with the exact date` },
    identity: { say: 'pehle pakka karna ki baat isi cheez ki ho rahi hai', en: () => 'first establish exactly which event, product or version is meant (full name, date, place, format, season), then look for the record of precisely that one' },
    version: { say: 'purane aur naye page ko alag karna', en: () => 'look for what came after the page that is known: later notices, corrections, the current version against the archived one, and state which is the latest and when it was published' },
    independent: { say: 'ek azaad, alag record', en: () => 'look for an independent record that does not copy the first one: an edited report, a scorecard, a register, a second body' }
  };
  function ladder(S, D, n) { // why did the last attempt fail? That decides the next way. null: every way has been used
    const tried = new Set(S.tasks.filter(t => t.kind === 'search' && t.nodes.includes(n.id)).flatMap(t => t.keys || [t.key]).filter(Boolean)), x = D.nodes[n.id], C = S.claims.filter(c => c.node === n.id && c.rev === n.rev), Y = S.sources.filter(y => y.node === n.id), A = Y.flatMap(y => C.map(c => ({ y, a: admit(S, y, c) }))), flag = k => Y.some(y => y.flag === k), order = [];
    if (flag('wrong_event')) order.push('identity'); if (flag('old') || flag('placeholder') || flag('undated')) order.push('version'); if (A.some(z => z.a.ok)) order.push('independent');
    order.push('issuer', 'identity', 'version', 'independent'); const key = uniq(order).find(k => !tried.has(k)); if (!key) return null;
    const reason = !Y.length ? 'koi page nahi mila' : flag('wrong_event') ? 'mila hua page kisi aur cheez ka tha' : flag('live') ? 'mila hua page ghatna ke baad ka tha' : A.some(z => z.a.at === 'gina' && z.y.grade === 'C') ? 'sirf kamzor site mili' : A.some(z => z.a.at === 'ansh') ? 'sirf link mila, page ki baat nahi' : A.some(z => z.a.ok) ? 'ek hi record hai' : 'mile hue page is baat ko nahi uthate'; return { key, reason, say: LADDER[key].say, en: LADDER[key].en(n), status: x ? x.own : '' };
  }

  // =====================================================================  what could be done next
  const ROLES = { search: ['Right', 'Center', 'Left'], check: ['Left', 'Center', 'Right'], counter: ['Left', 'Right', 'Center'], other: ['Center', 'Left', 'Right'], simulate: ['Left', 'Center'], sense: ['Center', 'Left', 'Right'] }, FIT = [1, 0.9, 0.8]; // any of the three can take any of these; who does it is decided by the shares
  function options(S, D, ctx) { // every useful extra task that is allowed now, best estimate first
    const reach = S.run.from && arr(S.run.from.on).length ? new Set(above(S, S.run.from.on, true).map(n => n.id)) : null, L = [], N = active(S).filter(n => D.nodes[n.id].barrier && !closed(S, n.id) && (!reach || reach.has(n.id))), lim = DEPTH[S.run.depth], liveT = S.tasks.filter(t => ['ready', 'running', 'blocked'].includes(t.state)), busy = (kind, id) => liveT.some(t => (['check', 'other', 'simulate'].includes(kind) ? ['check', 'other', 'simulate'].includes(t.kind) : t.kind === kind) && t.nodes.includes(id)), chain = id => liveT.some(t => ['clerk', 'match', 'review', 'held', 'first', 'recover'].includes(t.kind) && t.nodes.includes(id)); // a replay re-examines what its change reaches, and nothing else
    const put = (o, roles) => { const done = new Set(S.tasks.filter(t => t.sig && t.state !== 'retired').map(t => t.sig)), est0 = estimate(S, D, o, ctx.memo); if (!est0) return; const sig = sigOf(S, D, o); if (done.has(sig)) return; (roles || ROLES[o.kind]).forEach((role, i) => { if (o.notBy && o.notBy.includes(role)) return; L.push(Object.assign({}, o, { role, sig, est: Object.assign({}, est0, { fit: FIT[i], total: +(est0.total * FIT[i]).toFixed(3) }) })); }); };
    if (ctx.web) { // facts without an accepted record
      const open1 = N.filter(n => n.kind === 'fact' && !n.mine && ['unknown', 'consensus', 'disputed', 'invalid'].includes(D.nodes[n.id].own) && D.nodes[n.id].basis !== 'user' && !busy('search', n.id) && !chain(n.id) && S.tasks.filter(t => t.kind === 'search' && t.pool === 'extra' && t.nodes.includes(n.id)).length < lim.ladder).map(n => ({ n, way: ladder(S, D, n) })).filter(y => y.way), by = {};
      for (const y of open1) (by[y.way.key] = by[y.way.key] || []).push(y);
      for (const k of Object.keys(by)) { const G = by[k].sort((a, b) => impact(S, D, b.n) - impact(S, D, a.n)).slice(0, 3); put({ kind: 'search', nodes: G.map(y => y.n.id), key: k, method: G[0].way.en, say: LADDER[k].say, why: `${G.map(y => y.n.id.toUpperCase()).join(', ')}: ${G[0].way.reason}, isliye tareeka badla`, expect: 'ek accept hone layak page, ya pakka pata ki wo wahan nahi hai' }); }
    }
    for (const n of N) {
      const x = D.nodes[n.id]; if (chain(n.id)) continue; const second = x.seconds.length, main = x.main && claimBy(S, x.main);
      if (x.valued && ['disputed', 'unknown', 'consensus'].includes(x.own) && n.kind !== 'fact' && !busy('check', n.id) && second < lim.rounds) put({ kind: 'check', nodes: [n.id], key: 'check' + second, method: x.own === 'disputed' ? 'derive it from the definitions and let a program try every case' : 'derive it again in another way and let the machine run it', say: 'nayi tarah se nikaalna aur machine se chalana', why: x.own === 'disputed' ? `${n.id.toUpperCase()} par do alag value hain` : `${n.id.toUpperCase()} ko abhi kisi ne chala kar nahi dekha`, expect: 'ek chala hua hisaab jo ek value ko tikaaye ya giraaye' });
      if (x.valued && ['disputed', 'consensus'].includes(x.own) && n.kind !== 'fact' && !busy('other', n.id) && second < lim.rounds) put({ kind: 'other', nodes: [n.id], key: 'other' + second, method: '', say: 'bina bataye doosre raaste se hal', why: x.own === 'disputed' ? `${n.id.toUpperCase()} par do value khadi hain, bina bataye doosre raaste se dekhna hai` : `${n.id.toUpperCase()} tark se tay hua hai, doosre raaste se dekhna hai`, expect: 'wahi value doosre raaste se, ya ek nayi value' });
      if (!x.valued && main && !busy('counter', n.id) && !arr(main.tried).length && ['logic', 'choice', 'method'].includes(n.kind) && ['consensus', 'ready', 'supported'].includes(x.own)) put({ kind: 'counter', nodes: [n.id], claims: [main.id], key: 'counter', method: '', say: 'ulta udaharan dhoondhna', why: `${n.id.toUpperCase()} ko abhi kisi ne todne ki koshish nahi ki`, expect: 'ek asli case jo ise jhootha kare, ya ye ki koi nahi mila', owed: owes(S, D, n), doubt: owes(S, D, n) ? 0.9 : x.own === 'consensus' ? 0.55 : 0.35 });
      const shook = unshaken(S, D, n, lim); if (shook.length && !busy('sense', n.id)) put({ kind: 'sense', nodes: [n.id], key: 'sense:' + shook.map(h => `${h.id}=${h.now}`).join(','), method: '', say: 'badli hui sahayak jaankari ka asar dekhna', why: `${AND(shook.map(h => h.id.toUpperCase()))} badla, aur ${n.id.toUpperCase()} us par sirf sahare ke liye tika hai`, expect: 'pata chale ki nateeja wahi rehta hai ya badalta hai; badle to sirf yahi step dobara socha jaye', trig: true, because: shook.map(h => h.id), news: shook.map(h => `${h.id.toUpperCase()} ${h.status === 'gone' ? 'ab kaam mein nahi' : h.now === '?' ? `ab pakka nahi (${h.status})` : `ab: ${h.result || h.status}`}`), marks: Object.fromEntries(shook.map(h => [h.key, h.now])), doubt: 0.6 });
      if (!x.valued && x.own === 'disputed' && n.kind !== 'fact' && !busy('other', n.id) && second < lim.rounds) put({ kind: 'other', nodes: [n.id], key: 'words' + second, method: 'state the strongest case for each side first, then decide by the condition on which they really differ', say: 'dono taraf ka sabse mazboot tark rakh kar tay karna', why: `${n.id.toUpperCase()} par do hal khade hain`, expect: 'wo shart jis par dono alag hote hain' });
    }
    for (const p of S.proposals.filter(y => ['accept', 'reshape'].includes(y.verdict) && !y.task)) { // what Deep's strategy or one of the others has asked for, once it has been let through
      if (S.tasks.some(t => t.from === p.id)) continue; const on = p.nodes.filter(id => { const n = nodeBy(S, id); return n && n.state === 'active'; }); if (!on.length) continue; const n = nodeBy(S, on[0]), x = D.nodes[on[0]] || {}, main = x.main;
      if (p.kind === 'counter' && !main) continue; if (chain(on[0]) && p.kind !== 'simulate') continue; const roles = p.to ? [p.to, ...THREE.filter(e => e !== p.to && arr(ROLES[p.kind]).includes(e))] : ROLES[p.kind];
      put({ kind: p.kind, nodes: on, claims: p.kind === 'counter' ? [main] : [], key: p.kind + ':' + canon(p.method + ' ' + (p.query || '')), method: p.method, query: p.query || '', say: p.method, why: p.why || p.change || '', expect: p.expect || p.change || '', fallback: p.fallback || '', from: p.id, by: p.by, boost: p.boost || 1, doubt: Math.max(DOUBT[x.own] || 0.3, p.by === 'Deep' ? 0.5 : 0.3) }, roles);
    }
    return L.sort((a, b) => b.est.total - a.est.total || (a.kind + a.nodes.join() < b.kind + b.nodes.join() ? -1 : 1));
  }
  function choose(L, U, share, floor) { // the best estimate, leaning towards whoever has had less than the planned share of the extra work
    const total = THREE.reduce((a, e) => a + U[e].offered, 0), want = e => share[e] / 100 * (total + 1) - U[e].offered, score = o => o.est.total * (1 + 0.5 * Math.max(-1, Math.min(1, want(o.role))));
    const R = L.filter(o => o.est.total >= floor).map(o => ({ o, s: +score(o).toFixed(3) })).sort((a, b) => b.s - a.s); if (!R.length) return null;
    const best = R[0].o, seen = new Set([best.kind + best.nodes.join()]), over = []; for (const y of R.slice(1)) { const k = y.o.kind + y.o.nodes.join(); if (seen.has(k)) { if (over.length < 3 && y.o.kind === best.kind && y.o.nodes.join() === best.nodes.join() && !over.some(z => z.role)) over.push({ kind: y.o.kind, on: y.o.nodes, role: y.o.role, est: y.s, why: `${y.o.role} bhi kar sakta tha, par uska hissa abhi kam banta hai` }); continue; } seen.add(k); if (over.length < 3) over.push({ kind: y.o.kind, on: y.o.nodes, est: y.s, why: 'andaaza kam tha' }); }
    return { o: best, score: R[0].s, over };
  }

  // =====================================================================  wishes of the others, and Deep's own strategy: judged by the same rules
  const TOOL = { search: 'web search', check: 'program', simulate: 'program', split: 'map', add: 'map', merge: 'map' }; // what each kind of work needs besides one more call
  const DO = { search: 'search', check: 'check', counter: 'counter', other_way: 'other', other: 'other', simulate: 'simulate', split: 'split', add: 'add', branch: 'add', merge: 'merge' };
  function judge(S, D, p, ctx) { // {verdict, why, kind, nodes, into}
    const no = why => ({ verdict: 'reject', why }), kind = DO[str(p.do).toLowerCase().trim().replace(/[\s-]+/g, '_')]; if (!kind) return no('aisa kaam yahan mumkin nahi'); if (kind === 'search' && !ctx.web) return no('web search yahan band hai'); if (kind === 'simulate' && !ctx.code) return no('program chalane ki suvidha nahi');
    const n = nodeBy(S, p.on), x = n && D.nodes[n.id]; if (!n || n.state !== 'active') return kind === 'add' ? { verdict: 'accept', why: 'map ke andar ki nayi jaanch', kind, nodes: [] } : no('jis deduction par tha wo ab kaam mein nahi');
    if (S.scope.freeze && ['split', 'add'].includes(kind)) return no('is map mein nayi deductions band hain'); if (kind !== 'add' && kind !== 'split' && words(p.how) < 3) return no('tareeka saaf nahi bataya');
    if (p.leak) return no('ismein jawab ka ishaara tha'); if (x && x.own === 'verified' && p.by !== 'Deep') return no(`${n.id.toUpperCase()} pehle hi saabit ho chuka hai`); if (closed(S, n.id)) return no(`${n.id.toUpperCase()} par aur kaam se kuch nahi milega, ye pehle tay ho chuka hai`);
    const words2 = canon(`${p.how} ${p.query || ''}`), twin = S.proposals.find(y => y.id !== p.id && ['accept', 'reshape'].includes(y.verdict) && y.kind === kind && y.nodes[0] === n.id && like(canon(`${y.method} ${y.query || ''}`), words2) > 0.5) || null; if (twin) return { verdict: 'merge', why: `${twin.id} bhi yahi karta hai, ek hi baar chalega`, kind, nodes: [n.id], into: twin.id };
    const t = S.tasks.find(y => y.kind === kind && y.nodes.includes(n.id) && ['ready', 'running'].includes(y.state)); if (t && (kind === 'search' || like(canon(`${t.method} ${t.query || ''}`), words2) > 0.4)) return { verdict: 'merge', why: `${t.id} abhi isi par chal raha hai`, kind, nodes: [n.id], into: t.id };
    if (kind === 'search' && S.tasks.some(y => y.kind === 'search' && y.nodes.includes(n.id) && y.query && canon(y.query) === canon(p.query || '') && p.query)) return no('yahi search pehle ho chuki hai');
    const minority = p.by !== 'Deep' && x && !FIRM.has(x.status) && x.sides.length > 1 && x.sides.slice(1).some(g => g.who.includes(p.by)); return { verdict: 'accept', why: minority ? 'alag raay hai aur faisla palat sakti hai, isliye isse mauka milega' : 'nateeja badal sakta hai aur naya tareeka hai', kind, nodes: [n.id], boost: minority ? 1.25 : p.by === 'Deep' ? 1.15 : 1 };
  }

  // =====================================================================  what may become a deduction at all
  const TO_PERSON = /\b(do you|would you|are you|did you|have you|what do you|which .{0,40}\bdo you|your (preference|budget|choice|goal|age|income|skill)|(does|is|has|will|did|should) the (user|person|asker)|ask (the )?(user|person)|user (ko|ka|ki|ne|chaht\w+)|aap (kya|kaun\w*|kis|kitn\w+|chaht\w+|kab)|aapko (kya|kaun\w*|kitn\w+)|aapk[aie] (pasand|zaroorat|umar|aay|budget|lakshya))\b/i;
  const AFTER = /\b(live score|live update|in-?play|in-?match|during the (match|game|event|exam)|(match|game|exam) ke dauraan|after the toss|toss ke baad|current score|so far in the (match|game)|(final|actual) (result|score) of (this|today'?s|the) (match|game)|(is|aaj ke) (match|game) ka (asli|aakhri) (nateeja|score))\b/i, BRANCH = /^(if|agar|in case|only if)\b/i;
  const WH = /\b(who|whom|what|when|where|which|how (?:many|much|often|long)|why|whether|kab|kahan|kaun|kaunsa|kaunse|kaunsi|kitna|kitne|kitni|kyun|kya)\b/gi;
  const compound = n => n.kind === 'fact' && ((n.text.match(/\?/g) || []).length > 1 || (uniq((n.text.match(WH) || []).map(w => w.toLowerCase())).length > 1 && /\b(and|aur|tatha)\b|,/i.test(n.text)));
  const KIND_OF = { fact: 'fact', number: 'calc', forecast: 'forecast', explain: 'logic', method: 'method', advice: 'choice', text: 'logic' };
  function lint(S, list, o) { // raw steps from anybody -> steps that fit the map, and what became of the rest
    o = o || {}; const out = { nodes: [], refused: [], ask: [], joined: [] }, E = ends(S.scope).map(e => e.id), idOf = y => String(y == null ? '' : y).toLowerCase().trim(), cutoff = S.scope.cutoff || {}, have = active(S); let room = (DEPTH[S.run ? S.run.depth : 'live'].all) - have.length;
    const refuse = (y, why, kind) => out.refused.push({ raw: idOf(y.id), text: str(y.text, 220), why, kind }), gone = kind => new Set(S.scope.ends.filter(e => e.na || e.held).map(e => e.id));
    for (const y of arr(list)) {
      const text = str(y && y.text, 220); if (!text) continue; const kind = KINDS.includes(y.kind) ? y.kind : 'logic', want = arr(y.for).map(idOf), F = want.filter(id => E.includes(id)), off = gone();
      if (want.length && !F.length && want.every(id => off.has(id))) { refuse(y, 'ye nateeja aapne hata diya hai', 'na'); continue; }
      if (TO_PERSON.test(text)) { refuse(y, 'ye aap hi bata sakte hain, sochne ki cheez nahi', 'person'); out.ask.push(text); continue; }
      const twin = have.concat(out.nodes).find(n => like(n.text, text) > 0.6 && (n.kind === kind || like(n.text, text) > 0.8)); if (twin) { out.joined.push({ raw: idOf(y.id), id: twin.raw || twin.id, text }); if (twin.raw) twin.ends = uniq(twin.ends.concat(F)); refuse(y, `${twin.raw ? 'doosri nayi deduction' : twin.id.toUpperCase()} yahi poochti hai`, 'dup'); continue; }
      if (S.scope.freeze && !o.start) { refuse(y, 'is map mein nayi deductions band hain', 'freeze'); continue; } if (room <= 0) { refuse(y, 'deductions ki seema poori ho gayi', 'room'); continue; }
      const only = str(y.only_if, 160), after = AFTER.test(text) && (cutoff.rule === 'before_event' || cutoff.at), dormant = only ? `sirf tab: ${only}` : after ? 'ye cutoff ke baad hi pata chal sakta hai' : BRANCH.test(text) && /\b(chosen|chooses?|agreed?|permitted|allowed|wants?|chuna|chunein|manzoor|ijaazat)\b/i.test(text) ? 'iski shart aapne abhi manzoor nahi ki' : '';
      out.nodes.push({ raw: idOf(y.id) || 'x' + (out.nodes.length + out.refused.length + 1), text, kind, needs: uniq(arr(y.needs).map(idOf)), helps: uniq(arr(y.helps).map(idOf)), ends: F, by: arr(y.by), key: y.key === true, issuer: kind === 'fact' ? str(y.issuer, 80) : '', start: kind === 'fact' && y.start === true, dormant, feeds: arr(y.feeds).map(idOf), final: y.final === true }); if (!dormant) room--;
    }
    return out;
  }

  // =====================================================================  hints that give something away
  function leaks(S, D, text, n) { // why this hint may not be given; '' if it may
    const s = S.scope, t = str(text, 400); if (!t) return ''; const src = [s.q, s.source, s.goal, ...s.ends.map(y => y.text), ...s.asks.flatMap(y => [y.q, ...y.opts]), ...s.facts.map(y => y.text), ...s.rules.map(y => y.text), ...s.added.map(y => y.text)].join(' \n '), given = n ? uniq(n.needs.concat(n.helps)).map(id => D.nodes[id]).filter(x => x && FIRM.has(x.status)) : [];
    const known = numbers(src).concat(given.flatMap(x => Object.values(x.vals)).filter(v => v && v.t === 'n').map(v => v.v), given.flatMap(x => numbers(x.result))), odd = numbers(t).find(k => !known.some(m => agree(k, m)) && !(Number.isInteger(k) && k <= 3)); if (odd != null) return `it contained a number (${M.show(odd)}) that is in neither the question nor settled results`;
    const N = n ? [n] : active(S), told = N.flatMap(y => { const subs = subsOf(S, y); return ENT.flatMap(e => { const p = subs[e]; return p && !p.missing ? [p.result, p.said && p.said.t === 'c' ? p.said.v : '', p.pick] : []; }).concat((D.nodes[y.id] || {}).result || ''); }).map(v => str(v, 400)).filter(v => v.length > 3 && !has(src, v)); const hit = told.find(v => has(t, v)); return hit ? 'it contained an answer already given by someone' : '';
  }
  function tainted(S, g, p) { // after the answer is in: does the answer stand word for word in the hint that was given before it?
    const s = S.scope, src = [s.q, s.source, ...s.facts.map(y => y.text), ...s.asks.flatMap(y => y.opts)].join(' \n '), t = str(g.look, 400); if (!t || !p || p.missing) return ''; const v = p.said; if (v && v.t === 'n' && numbers(t).some(k => agree(k, v.v)) && !numbers(src).some(k => agree(k, v.v))) return 'the hint contained the same number as the answer';
    const w = v && v.t === 'c' ? v.v : str(p.pick, 80); return w && w.length > 3 && has(t, w) && !has(src, w) ? 'the hint contained the same name as the answer' : '';
  }

  // =====================================================================  when is it enough, and why did it stop
  function enough(S, D) { // every result the person must have stands on its own kind of ground, and nothing material is open against it
    const E = ends(S.scope).filter(e => e.must); if (!E.length) return false;
    return E.every(e => { const x = D.ends[e.id]; if (!x.ready) return false; if (x.tops.some(id => [id, ...below(S, id)].some(k => contested(nodeBy(S, k), D.nodes[k]) && !closed(S, k) && !S.tasks.some(t => t.pool === 'extra' && t.nodes.includes(k) && ['done', 'failed'].includes(t.state))))) return false; return x.tops.every(id => !owes(S, D, nodeBy(S, id)) && ![id, ...below(S, id, null, true)].some(k => nodeBy(S, k) && !closed(S, k) && unshaken(S, D, nodeBy(S, k)).length)); });
  }
  function reason(S, D, how) { // the kinds of stopping are not mixed up
    const E = ends(S.scope), left = E.filter(e => !D.ends[e.id].ready), must = left.filter(e => e.must), stuck = uniq(must.flatMap(e => D.ends[e.id].tops).flatMap(id => [id, ...below(S, id)]).filter(id => D.nodes[id] && (D.nodes[id].cycleBlocked || D.nodes[id].missingBlocked || !['verified', 'supported', 'ready', 'conditional'].includes(D.nodes[id].own))));
    if (how === 'person') return { kind: 'person', why: 'you asked to stop here', left: stuck }; const owed = active(S).filter(n => owes(S, D, n)).map(n => n.id), shook = active(S).filter(n => arr((D.nodes[n.id] || {}).shaken).some(h => !h.checked)).map(n => n.id);
    if (!must.length && (owed.length || shook.length)) return { kind: how === 'limits' ? 'limits' : 'exhausted', why: `Results were found, but ${[owed.length ? `${AND(owed.map(id => id.toUpperCase()))} could not undergo the required challenge checks` : '', shook.length ? `the impact of changes to supporting information on ${AND(shook.map(id => id.toUpperCase()))} could not be checked` : ''].filter(Boolean).join(', and ')}`, left: uniq(owed.concat(shook)) }; if (!must.length) return { kind: 'done', why: 'the required results meet their respective criteria', left: uniq(left.flatMap(e => D.ends[e.id].tops)) };
    if (how === 'limits') return { kind: 'limits', why: 'the approved call limit was reached', left: stuck }; const structural = stuck.filter(id => D.nodes[id].cycleBlocked || D.nodes[id].missingBlocked); if (structural.length) return { kind: 'unresolved', why: 'a required dependency is missing, inactive or cyclic', left: stuck }; const facts = stuck.filter(id => nodeBy(S, id).kind === 'fact');
    if (facts.length) return { kind: 'unresolved', why: `${AND(facts.map(id => id.toUpperCase()))} : permitted methods found no evidence`, left: stuck }; return { kind: 'exhausted', why: 'no new available method remains that could change the result', left: stuck };
  }
  function needStrategy(S, D, ctx, best) { // when is it worth asking Deep's strategic side? '' if not now
    const lim = DEPTH[S.run.depth], T = S.tasks.filter(t => t.kind === 'strategy' && t.state !== 'retired'), since = T.filter(t => t.state === 'done').pop(); if (T.length >= lim.strategy || T.some(t => ['ready', 'running'].includes(t.state))) return '';
    const N = active(S), must = new Set(ends(S.scope).filter(e => e.must && !D.ends[e.id].ready).flatMap(e => D.ends[e.id].tops).flatMap(id => [id, ...below(S, id)])), bad = N.filter(n => must.has(n.id) && D.nodes[n.id].barrier && !closed(S, n.id) && ['unknown', 'disputed', 'invalid'].includes(D.nodes[n.id].own) && !S.tasks.some(t => ['ready', 'running'].includes(t.state) && t.nodes.includes(n.id))), ver = evver(S, D, N.map(n => n.id)); if (since && since.ver === ver) return '';
    if (!bad.length) return assumed(S, D).length && !T.length && S.run.depth === 'research' ? 'some assumptions were taken for granted without being stated' : ''; const tried = bad.filter(n => S.tasks.some(t => t.pool === 'extra' && t.nodes.includes(n.id) && ['done', 'failed'].includes(t.state)));
    if (tried.length && tried.length === bad.length) return `${AND(tried.map(n => n.id.toUpperCase()))}: could not be resolved directly`; if (bad.length >= 2 && !T.length) return `${bad.length} required deductions are blocked at once`; return !best || best.est.total < lim.floor ? `${AND(bad.map(n => n.id.toUpperCase()))} open; no direct method remains` : '';
  }
  function assumed(S, D) { // what some took for granted although the person never said it
    const s = S.scope, pool = s.takes.map(t => t.text).concat(s.asks.flatMap(a => [a.q, ...a.opts]), s.facts.map(f => f.text), s.rules.map(f => f.text)), A = []; for (const n of active(S)) { const subs = subsOf(S, n); for (const e of ENT) for (const t of arr((subs[e] || {}).assumes)) { if (pool.some(y => like(y, t) > 0.45)) continue; const y = A.find(z => like(z.text, t) > 0.4); if (y) { if (!y.by.includes(e)) y.by.push(e); if (!y.on.includes(n.id)) y.on.push(n.id); } else A.push({ text: t, by: [e], on: [n.id] }); } }
    return A.sort((a, b) => b.by.length - a.by.length);
  }

  for (const T of [DEPTH, LEAN, WHY, DOUBT, GAIN, SLOW, LADDER, ROLES, TOOL, DO, KIND_OF]) Object.setPrototypeOf(T, null); // looked up with words from replies: "__proto__" or "constructor" must find nothing
  return { DEPTH, SLOTS, RESERVE, EVEN, LEAN, WHY, impact, situation, split, tidyShare, DOUBT, GAIN, SLOW, gain, evver, sigOf, estimate, LADDER, ladder, ROLES, options, choose, judge, DO, TOOL, lint, compound, KIND_OF, TO_PERSON, leaks, tainted, enough, needsTest, owes, contested, reason, needStrategy, assumed, closed };
});
