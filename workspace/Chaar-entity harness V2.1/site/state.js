/* Chaar-entity harness, v2.1: the book.
   One numbered list of events is the only truth of a run. The state is built from it, and every status, count and label on the screens is worked out from that state by code.
   Nothing here asks a model, reads a clock or throws a die: the same events always give the same state. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./core.js'));
  else root.Khata = factory(root.Mool);
})(typeof self !== 'undefined' ? self : this, function (M) {
  'use strict';
  const { str, arr, show, norm, cleanUrl, val, same, say, compute, refs, agree, near, numbers, hash, stable, clone, uniq, like, has, mid, clockIn, crowd, AND } = M;

  const ENT = ['Center', 'Left', 'Right', 'Deep'], THREE = ENT.slice(0, 3);
  const KINDS = ['fact', 'calc', 'logic', 'choice', 'forecast', 'method'];
  const RANK = { invalid: 0, stale: 1, pending: 1, disputed: 2, unknown: 3, consensus: 4, conditional: 5, ready: 5, supported: 6, verified: 7 }; // how far a status carries what stands on it
  const FIRM = new Set(['verified', 'supported', 'conditional', 'ready']);

  // =====================================================================  the map: what the person approved
  const BIG = { very_high: 4, high: 3, medium: 2, low: 1 }, abc = i => 'abcd'[i];
  const isLive = e => !!e.on && !e.na && !e.held, ends = s => s.ends.filter(isLive);
  const open = s => s.asks.filter(a => a.pick == null && !a.moot).sort((a, b) => (BIG[b.impact] || 0) - (BIG[a.impact] || 0) || (a.id < b.id ? -1 : 1)).slice(0, 2);
  function worlds(s) { // every combination of answers the person has not given yet
    let L = [{}]; for (const a of open(s)) L = L.flatMap(w => a.opts.map((o, i) => ({ ...w, [a.id]: i })));
    return L.map(w => ({ w, key: Object.keys(w).map(k => k + abc(w[k])).join(' ') || 'x' }));
  }
  const inWords = (s, w) => Object.keys(w.w || w).map(k => { const a = s.asks.find(y => y.id === k); return a ? a.opts[(w.w || w)[k]] : ''; }).filter(Boolean).join(', ');

  function applyAnswers(s) { // an answer that rules a result out takes it off the map, with the reason and the place where it was decided
    for (const e of s.ends) if (e.na && e.na.ref !== 'aap') { const a = s.asks.find(y => y.id === e.na.ref); if (!a || a.pick == null || a.guessed || (e.na.sure ? a.pick !== e.na.pick : !arr(arr(a.drops)[a.pick]).includes(e.id))) delete e.na; }
    for (const a of s.asks) if (a.pick != null && !a.guessed) for (const id of arr(arr(a.drops)[a.pick])) { const e = s.ends.find(y => y.id === id); if (e && e.on && !e.kept && !e.na) e.na = { why: `${a.q} ${a.opts[a.pick]}`, ref: a.id }; }
    for (const e of s.ends) if (e.held && !clashes(s).some(c => c.end === e.id)) delete e.held;
    return s;
  }
  const ONLY = /\b(only|just|sirf|keval|bas)\b/i, OTHERS = /\b(other|others|rest|else|another|baaki|baki|doosr\w+|dusr\w+|any|anya|aur bhi|remaining|all)\b/i;
  function clashes(s) { // the person answered "only X", yet a result about the others still stands on the map: ask, do not guess
    const L = [];
    for (const a of s.asks) if (a.pick != null && !a.guessed && ONLY.test(a.opts[a.pick] || '') && (OTHERS.test(a.q) || a.opts.some((o, i) => i !== a.pick && OTHERS.test(o)))) for (const e of s.ends) {
      if (!e.on || e.na || e.kept || !OTHERS.test(e.text) || L.some(c => c.end === e.id)) continue;
      L.push({ ask: a.id, end: e.id, why: `Aapne "${a.opts[a.pick]}" chuna, par map mein "${e.text}" abhi bhi hai` });
    }
    return L;
  }
  function settle(s, end, how) { // the person says what becomes of a result that clashes with an answer: 'drop' or 'keep'
    const e = s.ends.find(y => y.id === end), c = clashes(s).find(y => y.end === end) || (e && e.held && { ask: e.held.ref }), a = c && s.asks.find(y => y.id === c.ask); if (!e || !a) return s; delete e.held; if (how === 'keep') e.kept = true; else { delete e.kept; e.na = { why: `${a.q} ${a.opts[a.pick]}`, ref: a.id, sure: true, pick: a.pick }; } return s;
  }
  function content(s) { // exactly what was shown before the yes
    return stable([s.q, s.source, s.goal, s.ends.filter(isLive).map(e => [e.id, e.text, e.done, e.must, e.type]), s.ends.filter(e => e.na).map(e => [e.id, e.na.ref]), s.ends.filter(e => e.held).map(e => e.id), s.ends.filter(e => !e.on).map(e => e.id), s.facts.map(f => f.text), s.wishes.map(f => f.text), s.rules.map(f => f.text), s.outs.map(f => f.text), s.asks.map(a => [a.id, a.q, a.opts, a.pick]), s.takes.map(t => [t.text, t.state]), s.limits, s.preview, !!s.lock, !!s.freeze, s.zone || '', s.cutoff || null, s.event || null, s.grant || null]);
  }
  const stamp = s => `M-${hash(content(s)).slice(0, 5).toUpperCase()}-r${s.rev}`;
  function approve(s) {
    applyAnswers(s); for (const c of clashes(s)) { const e = s.ends.find(y => y.id === c.end); e.held = { why: c.why, ref: c.ask }; }
    s.rev = (s.rev || 0) + 1;
    s.asks.filter(a => a.pick == null && !a.moot && !open(s).includes(a)).forEach(a => { a.pick = 0; a.guessed = true; }); // more than two open questions cannot be carried through at once; the smaller ones are taken as likely and shown
    s.ok = { id: stamp(s) }; return s.ok.id;
  }
  function lift(scope) { // a map from V2: everything it allowed stays as narrow as it was, what it never said stays unsaid
    const s = clone(scope); if (s.v === 21) return s;
    s.v = 21; s.zone = s.zone || ''; s.at = s.at || ''; s.event = s.event || null; s.cutoff = s.cutoff || { rule: 'none', at: '' }; s.grant = s.grant || null;
    s.freeze = !!(s.freeze || s.lock); s.lock = !!s.lock; // the old lock also forbade new questions: that reading is kept
    s.ends.forEach(e => { e.type = e.type || ''; }); s.asks.forEach(a => { a.drops = a.drops || a.opts.map(() => []); });
    return s;
  }

  // =====================================================================  the book
  const empty = () => ({ v: 21, run: null, scope: null, mapId: '', maps: [], nodes: [], subs: {}, barriers: {}, seconds: [], claims: [], reviews: [], picks: {}, rulings: {}, sources: [], sums: [], sumBy: {}, hints: [], objects: [], objections: [], proposals: [], tasks: [], moves: [], alloc: [], calls: [], clocks: [], drafts: [], audits: [], used: [], user: [], outcomes: [], refused: [], notes: [], stop: null, closed: null, paused: false, n: 0, at: 0, dn: 0, pn: 0, sn: 0, gn: 0, tn: 0 });
  const byId = (L, id) => L.find(y => y.id === id), nodeBy = (S, id) => byId(S.nodes, id), claimBy = (S, id) => byId(S.claims, id), sourceBy = (S, id) => byId(S.sources, id), taskBy = (S, id) => byId(S.tasks, id), hintBy = (S, id) => byId(S.hints, id);
  const active = S => S.nodes.filter(n => n.state === 'active'), subsOf = (S, n) => ((S.subs[n.id] || {})[n.rev]) || {}, spot = (n, rev) => `${n.id || n}@${rev == null ? n.rev : rev}`;
  const high = (id, n) => Math.max(n, +String(id).slice(1) || 0);

  const ON = {
    'run.open': (S, e) => { S.run = { id: e.run, pkg: e.pkg, models: e.models, depth: e.depth, mode: e.mode || 'auto', host: e.host || {}, demo: !!e.demo, at: e.at, from: e.from || null, cap: e.cap, extra: e.extra, neutral: !!e.neutral, tail: e.tail || '' }; S.scope = clone(e.scope); S.mapId = e.mapId; S.maps.push({ id: e.mapId, at: e.at, why: 'aapki manzoori' }); S.memo = e.memo ? clone(e.memo) : null; S.base = e.spent || 0; },
    'run.branch': (S, e) => { S.run.id = e.run; S.run.from = e.from; S.run.at = e.at; S.run.change = e.why; S.run.cap = e.cap || S.run.cap; S.stop = null; S.closed = null; S.paused = false; S.drafts = []; S.audits = []; S.kept = ''; S.base = S.calls.length; },
    'run.again': (S, e) => { S.stop = null; S.closed = null; S.paused = false; S.base = S.calls.length; S.run.cap = e.cap || S.run.cap; if (e.extra != null) S.run.extra = e.extra; if (e.memo) S.memo = clone(e.memo); },
    'map.revised': (S, e) => { S.scope = clone(e.scope); S.mapId = e.mapId; S.maps.push({ id: e.mapId, at: e.at, why: e.why }); },
    'cutoff.set': (S, e) => { S.scope.cutoff = { rule: S.scope.cutoff.rule, at: e.to, from: e.from, why: e.why }; S.scope.event = Object.assign({ name: '' }, S.scope.event, { start: e.to }); S.clocks.push({ at: e.at, to: e.to, from: e.from, why: e.why }); },
    'node.add': (S, e) => { const n = Object.assign({ id: '', rev: 1, text: '', kind: 'logic', needs: [], helps: [], alts: [], ends: [], by: [], key: false, issuer: '', start: false, when: null, state: 'active', why: '', born: null, hist: [] }, clone(e.node)); n.born = { by: e.by || 'Deep', why: e.why || '', at: e.at, from: e.from || '' }; S.nodes.push(n); S.dn = high(n.id, S.dn); },
    'node.retire': (S, e) => { const n = nodeBy(S, e.id); if (!n) return; n.state = e.kind === 'dormant' ? 'dormant' : 'retired'; n.out = { kind: e.kind, why: e.why, into: e.into || [], at: e.at }; },
    'node.wake': (S, e) => { const n = nodeBy(S, e.id); if (n) { n.state = 'active'; n.out = null; } },
    'node.link': (S, e) => { const n = nodeBy(S, e.id); if (!n) return; for (const k of ['needs', 'helps', 'alts', 'ends', 'by', 'when']) if (e[k]) n[k] = clone(e[k]); if (e.cut) n.cut = true; },
    'node.revise': (S, e) => { const n = nodeBy(S, e.id); if (!n) return; n.hist.push({ rev: n.rev, text: n.text, why: e.why, code: e.code || '', root: e.root || '', was: e.was || '', task: e.task || '', at: e.at }); n.rev++; if (e.text) n.text = e.text; if (e.kind) n.kind = e.kind; n.mine = e.mine ? clone(e.mine) : null; n.split = null; },
    'node.fork': (S, e) => { const n = nodeBy(S, e.id); if (n) n.split = clone({ q: e.q, at: e.sides, now: e.now || 0, by: e.by, why: e.why }); },
    'ask.add': (S, e) => { S.scope.asks.push(clone(e.ask)); },
    'ask.open': (S, e) => { const a = S.scope.asks.find(y => y.id === e.id); if (a) { a.pick = null; a.guessed = false; } },
    'ask.answered': (S, e) => { const a = S.scope.asks.find(y => y.id === e.id); if (a) { a.pick = e.pick; a.guessed = false; } applyAnswers(S.scope); },
    'proposal': (S, e) => { S.proposals.push(Object.assign({ verdict: '' }, clone(e.p), { at: e.at, n: e.n })); },
    'proposal.ruled': (S, e) => { const p = byId(S.proposals, e.id); if (!p) return; p.verdict = e.verdict; p.why2 = e.why; p.into = e.into || ''; p.ruledAt = e.at; p.kind = e.kind || ''; p.nodes = e.nodes || []; p.boost = e.boost || 1; },
    'hint': (S, e) => { S.hints.push(Object.assign({ state: 'given', seen: null, how: '' }, clone(e.hint), { at: e.at })); S.gn = high(e.hint.id, S.gn); },
    'hint.state': (S, e) => { const g = hintBy(S, e.id); if (g) { g.state = e.state; g.whyState = e.why; } },
    'hint.objected': (S, e) => { S.objections.push({ id: e.id, hint: e.hint, node: e.node, by: e.by, kind: e.kind, why: e.why, verdict: '', at: e.at }); },
    'hint.ruled': (S, e) => { const o = byId(S.objections, e.id); if (o) { o.verdict = e.verdict; o.why2 = e.why; o.ruledBy = e.ruledBy; o.ruledAt = e.at; } },
    'task.add': (S, e) => { const t = Object.assign({ state: 'ready', queued: e.at, readyAt: 0, started: 0, first: 0, ended: 0 }, clone(e.task)); if (t.state === 'ready') t.readyAt = e.at; S.tasks.push(t); S.tn = high(e.task.id, S.tn); },
    'task.block': (S, e) => { const t = taskBy(S, e.id); if (t) { t.state = 'blocked'; t.blockers = e.blockers; t.blockWhy = e.why || ''; } },
    'task.ready': (S, e) => { const t = taskBy(S, e.id); if (t) { t.state = 'ready'; t.readyAt = e.at; t.was = t.blockers; t.blockers = []; } },
    'task.start': (S, e) => { const t = taskBy(S, e.id); if (t) { t.state = 'running'; t.started = e.at; t.lease = e.lease; t.packet = e.packet || null; t.during = e.during || []; t.before = e.before || null; } },
    'task.merge': (S, e) => { const t = taskBy(S, e.id); if (!t) return; t.nodes = e.nodes.slice(); for (const id of e.from) { const o = taskBy(S, id); if (o) { o.state = 'retired'; o.err = `${e.id} mein mila diya`; o.ended = e.at; o.into = e.id; } } },
    'task.first': (S, e) => { const t = taskBy(S, e.id); if (t && !t.first) t.first = e.at; },
    'deadline': (S, e) => { const t = taskBy(S, e.id); if (t) t.overdue = e.why; },
    'task.end': (S, e) => { const t = taskBy(S, e.id); if (t) { t.state = e.ok ? 'done' : 'failed'; t.ended = e.at; t.err = e.err || ''; t.out = e.out || ''; } },
    'task.retire': (S, e) => { const t = taskBy(S, e.id); if (t) { t.state = 'retired'; t.ended = e.at; t.err = e.why; } },
    'task.void': (S, e) => { const t = taskBy(S, e.id); if (t) { t.state = 'void'; t.ended = e.at; t.err = e.why; } },
    'measure': (S, e) => { const t = taskBy(S, e.task); if (t) t.effect = clone(e.effect); },
    'call': (S, e) => { S.calls.push({ task: e.task, entity: e.entity, stage: e.stage, want: e.want, got: e.got, sure: e.sure, in: e.in, out: e.out, web: e.web, ms: e.ms, err: e.err || '', cut: !!e.cut, steered: e.steered || '', drift: !!e.drift, at: e.at, cost: e.cost || 0, wasted: false }); },
    'call.wasted': (S, e) => { const c = S.calls.filter(y => y.task === e.task).pop(); if (c) c.wasted = e.why; },
    'sealed': (S, e) => { const A = S.subs[e.node] = S.subs[e.node] || {}, B = A[e.rev] = A[e.rev] || {}; B[e.entity] = Object.assign(clone(e.sub), { at: e.at, task: e.task || '' }); },
    'missing': (S, e) => { const A = S.subs[e.node] = S.subs[e.node] || {}, B = A[e.rev] = A[e.rev] || {}; B[e.entity] = { missing: true, final: !!e.final, why: e.why, at: e.at, tries: ((B[e.entity] || {}).tries || 0) + 1 }; },
    'tainted': (S, e) => { const B = (S.subs[e.node] || {})[e.rev]; if (B && B[e.entity]) { S.notes.push({ kind: 'tainted', node: e.node, rev: e.rev, entity: e.entity, hint: e.hint, was: B[e.entity].result, at: e.at }); delete B[e.entity]; } const g = hintBy(S, e.hint); if (g) { g.state = 'tainted'; g.whyState = e.why; } },
    'barrier': (S, e) => { S.barriers[spot(e.node, e.rev)] = { state: e.state, missing: e.missing || [], at: e.at }; },
    'second': (S, e) => { S.seconds.push(Object.assign(clone(e.sub), { node: e.node, rev: e.rev, by: e.entity, way: e.way, task: e.task, at: e.at, n: e.n })); },
    'claims': (S, e) => { for (const c of e.list) { const o = claimBy(S, c.id); if (o) Object.assign(o, clone(c)); else S.claims.push(Object.assign({ by: [], against: [], main: false, rival: false, value: null, type: 'fact', was: '' }, clone(c), { node: e.node, rev: e.rev, made: e.made || 'code', at: e.at })); S.pn = high(c.id, S.pn); } },
    'claim.main': (S, e) => { const c = claimBy(S, e.id); if (!c) return; S.claims.filter(y => y.node === c.node && y.rev === c.rev && y.main).forEach(y => { y.main = false; y.rival = true; }); c.main = true; c.rival = false; c.mainWhy = e.why; },
    'claim.reword': (S, e) => { const c = claimBy(S, e.id); if (c) { c.was = c.was || c.text; c.text = e.text; c.reworded = { by: e.by, why: e.why, at: e.at }; } },
    'claim.tried': (S, e) => { const c = claimBy(S, e.id); if (c) c.tried = (c.tried || []).concat({ by: e.by, broken: !!e.broken, case: e.case || '', at: e.at, task: e.task, held: null }); },
    'claim.held': (S, e) => { const c = claimBy(S, e.id), t = c && (c.tried || [])[e.i]; if (t) t.held = { by: e.by, ok: !!e.ok, why: e.why || '' }; }, // a counterexample counts once somebody else has checked it
    'claim.mine': (S, e) => { const c = claimBy(S, e.id); if (c) c.mine = e.says; },
    'object': (S, e) => { S.objects.push({ id: e.id, node: e.node, rev: e.rev, by: e.by, why: e.why, held: null, at: e.at }); }, // somebody calls a result wrong. It counts once another one has checked it
    'object.held': (S, e) => { const o = byId(S.objects, e.id); if (o) o.held = { by: e.by, ok: !!e.ok, why: e.why || '', at: e.at }; },
    'review': (S, e) => { S.reviews.push({ claim: e.claim, by: e.by, level: e.level, why: e.why || '', better: e.better || '', batch: e.batch || '', at: e.at, n: e.n }); },
    'pick': (S, e) => { const A = S.picks[spot(e.node, e.rev)] = S.picks[spot(e.node, e.rev)] || {}; A[e.by] = { with: e.with || '', depends: !!e.depends, q: e.q || '', why: e.why || '', from: e.from || '', at: e.at }; },
    'ruled': (S, e) => { S.rulings[spot(e.node, e.rev)] = { kind: e.kind, with: e.with || '', why: e.why, by: e.by, at: e.at, how: e.how || '' }; },
    'source': (S, e) => { S.sources.push(Object.assign({ match: {}, says: '', extract: '', publisher: '', published: '', states: '', native: false, flag: '' }, clone(e.source), { at: e.at })); S.sn = high(e.source.id, S.sn); },
    'matched': (S, e) => { const y = sourceBy(S, e.source); if (!y) return; y.match[e.claim] = { by: e.by, carries: e.carries, says: e.says, gap: e.gap || '', states: e.states || '', route: e.route || '', at: e.at }; if (e.flag) y.flag = e.flag; if (e.published && !y.published) y.published = e.published; },
    'sum': (S, e) => { const k = { id: e.id, node: e.node, rev: e.rev, by: e.by, label: e.label || '', expr: e.expr || '', code: e.code || '', inputs: e.inputs || {}, unit: e.unit || '', how: e.how, out: e.out || null, many: e.many || null, error: e.error || '', key: e.of, at: e.at, sim: !!e.sim }; S.sums.push(k); S.sumBy[e.of] = k; },
    'alloc': (S, e) => { S.alloc.push({ share: e.share, parts: e.parts || [], keys: e.keys || '', why: e.why, trigger: e.trigger || 0, by: e.by || 'code', during: e.during || [], at: e.at }); },
    'move': (S, e) => { S.moves.push({ id: 'm' + (S.moves.length + 1), act: e.act, on: e.on || [], to: e.to || '', task: e.task || '', why: e.why || '', trigger: e.trigger || 0, seen: e.seen || '', ms: e.ms || 0, held: e.held || null, over: e.over || [], expect: e.expect || '', est: e.est || null, by: e.by || 'fast', during: e.during || [], fallback: e.fallback || '', at: e.at, n: e.n }); },
    'used': (S, e) => { S.used.push({ lesson: e.lesson || '', exp: e.exp || '', to: e.to, task: e.task || '', line: e.line, why: e.why || '', at: e.at }); },
    'draft': (S, e) => { S.drafts.push({ id: 'a' + (S.drafts.length + 1), raw: e.raw, text: e.text, lines: clone(e.lines || []), by: e.by, revs: clone(e.revs || {}), at: e.at, ok: null }); },
    'audit': (S, e) => { S.audits.push({ draft: e.draft, by: e.by, ends: clone(e.ends || {}), loose: clone(e.loose || []), sure: clone(e.sure || []), strange: clone(e.strange || []), faults: clone(e.faults || []), done: !!e.done, at: e.at }); },
    'draft.keep': (S, e) => { S.kept = e.draft; },
    'stop': (S, e) => { S.stop = { kind: e.kind, why: e.why, at: e.at, left: e.left || [] }; },
    'close': (S, e) => { S.closed = { kind: e.kind || 'done', why: e.why || '', at: e.at, error: e.error || null }; S.tasks.forEach(t => { if (['ready', 'blocked', 'running'].includes(t.state)) { t.state = t.state === 'running' ? 'void' : 'retired'; t.err = t.err || 'run band hua'; t.ended = e.at; } }); },
    'pause': (S, e) => { S.paused = true; }, 'go': (S, e) => { S.paused = false; },
    'user': (S, e) => { S.user.push({ kind: e.kind, node: e.node || '', claim: e.claim || '', end: e.end || '', text: e.text || '', at: e.at }); if (e.add) S.scope.added.push({ text: e.text, id: e.node || '' }); },
    'outcome': (S, e) => { S.outcomes = S.outcomes.filter(o => o.end !== e.end || o.kind !== e.kind).concat({ end: e.end, kind: e.kind, said: e.said, value: e.value == null ? null : e.value, why: e.why || '', at: e.at }); },
    'note': (S, e) => { S.notes.push(Object.assign({ kind: e.kind, text: e.text, node: e.node || '', entity: e.entity || '', at: e.at }, e.task ? { task: e.task } : {}, e.stands ? { stands: true } : {})); },
    'refused': (S, e) => { S.refused.push({ of: e.of, what: e.what, why: e.why, at: e.at, task: e.task || '' }); }
  };
  const LATER = new Set(['run.branch', 'run.again', 'user', 'outcome', 'refused', 'call', 'call.wasted', 'used', 'note']); // what may still be written once a run is closed
  const FINAL = new Set(['final', 'audit', 'mend']);

  function refuse(S, t, lease) { // why an event may not enter the book any more; '' if it may
    if (S.closed && !LATER.has(t)) return 'late';
    if (!lease) return '';
    if (lease.map && lease.map !== S.mapId) return 'stale';
    if (lease.task) { const k = taskBy(S, lease.task); if (!k || k.state !== 'running') return k && k.state === 'void' ? 'void' : 'late'; if (S.stop && !FINAL.has(k.kind) && t !== 'task.end') return 'late'; }
    if (lease.node) { const n = nodeBy(S, lease.node); if (!n || n.state !== 'active' || n.rev !== lease.rev) return 'stale'; }
    return '';
  }
  function create(now) { // a fresh book
    const log = [], seen = new Map(); let S = empty(), D = null, upto = -1;
    const push = e => { const f = ON[e.t]; if (!f) throw Error('no such event: ' + e.t); log.push(e); seen.set(e.key, e.n); f(S, e); S.n = e.n; S.at = e.at; return e; }, next = () => S.n + 1;
    const book = {
      log, get S() { return S; },
      get D() { if (upto !== log.length) { D = derive(S); upto = log.length; } return D; },
      has: key => seen.has(key),
      put(t, data, o) { // the only way in. The same key twice, an old version or a late hand-in changes nothing, and leaves a line that says so
        o = o || {}; const key = o.key || `${t}#${next()}`, why = seen.has(key) ? 'dup' : refuse(S, t, o.lease), at = o.at != null ? o.at : now();
        if (why) { const k = `no:${key}`; if (!seen.has(k)) push({ n: next(), t: 'refused', key: k, at, of: key, what: t, why, task: (o.lease && o.lease.task) || '' }); return null; }
        return push(Object.assign({}, clone(data || {}), { n: next(), t, key, at }));
      },
      load(e) { push(clone(e)); }
    };
    return book;
  }
  function build(events, now) { const b = create(now || (() => 0)); for (const e of events) b.load(e); return b; }

  // =====================================================================  order, ground and what stands on it
  function order(nodes) { // needs first; a need that would close a circle is named, so that it can be cut
    const L = nodes.slice(), ids = new Set(L.map(n => n.id)), out = [], done = new Set(), cut = [];
    while (L.length) {
      const ok = k => done.has(k) || !ids.has(k); let i = L.findIndex(n => n.needs.every(ok) && arr(n.helps).every(ok)); if (i < 0) i = L.findIndex(n => n.needs.every(ok)); if (i < 0) { i = 0; cut.push({ id: L[0].id, needs: L[0].needs.filter(k => ids.has(k) && !done.has(k)) }); } // an optional support is worked out before the step it helps wherever that is possible; only needs can close a circle
      const n = L.splice(i, 1)[0]; out.push(n); done.add(n.id);
    }
    out.cut = cut; return out;
  }
  function above(S, ids, soft) { const set = new Set(ids), L = active(S); for (let go = true; go;) { go = false; for (const n of L) if (!set.has(n.id) && n.needs.concat(soft ? n.helps : []).some(k => set.has(k))) { set.add(n.id); go = true; } } return L.filter(n => set.has(n.id)); } // these and everything that stands on them
  function below(S, id, seen, soft) { seen = seen || new Set(); const n = nodeBy(S, id); for (const k of n ? n.needs.concat(soft ? n.helps : []) : []) if (!seen.has(k)) { seen.add(k); below(S, k, seen, soft); } return seen; }

  // =====================================================================  what a page is worth, and how far it got
  const STRONG = /(^|\.)(gov|edu|mil|int|ac\.[a-z]{2}|gov\.[a-z]{2}|edu\.[a-z]{2}|nic\.in)$|(^|\.)(nih\.gov|who\.int|nature\.com|science\.org|sciencedirect\.com|springer\.com|wiley\.com|tandfonline\.com|sagepub\.com|oup\.com|cambridge\.org|jstor\.org|pnas\.org|plos\.org|frontiersin\.org|mdpi\.com|apa\.org|cochranelibrary\.com|bmj\.com|thelancet\.com|nejm\.org|doi\.org|arxiv\.org|biorxiv\.org|medrxiv\.org|acm\.org|ieee\.org|europa\.eu|oecd\.org|worldbank\.org|imf\.org|un\.org|rbi\.org\.in|iso\.org|w3\.org|ietf\.org)$/i;
  const PRESS = /(^|\.)(espncricinfo\.com|cricbuzz\.com|espn\.[a-z.]+|reuters\.com|apnews\.com|bbc\.(com|co\.uk)|thehindu\.com|indianexpress\.com|hindustantimes\.com|ndtv\.com|livemint\.com|economictimes\.indiatimes\.com|timesofindia\.indiatimes\.com|business-standard\.com|theguardian\.com|nytimes\.com|wsj\.com|ft\.com|bloomberg\.com|washingtonpost\.com|economist\.com|aljazeera\.com|dw\.com|pti(news)?\.(com|in)|ani(news)?\.in|britannica\.com|wikipedia\.org)$/i;
  const WEAK = /(^|\.)(medium\.com|substack\.com|quora\.com|reddit\.com|blogspot\.[a-z.]+|wordpress\.com|tumblr\.com|pinterest\.[a-z.]+|facebook\.com|x\.com|twitter\.com|youtube\.com|tiktok\.com|linkedin\.com|instagram\.com|t\.me)$/i;
  const host = u => { try { return new URL(u).hostname.replace(/^(www|m|en)\./, '').toLowerCase(); } catch (e) { return ''; } };
  function ownDomain(h, issuer) { // is this the issuer's own site? Its short name or a long word of its name is a label of the address
    const labels = h.split('.').slice(0, -1).flatMap(l => [l, l.split('-')[0]]), words = String(issuer || '').replace(/[()]/g, ' ').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    const initials = words.filter(w => /^\p{Lu}/u.test(w) && !/^\p{Lu}{2,}$/u.test(w)).map(w => w[0]).join('').toLowerCase();
    if (words.length > 1 && words.join('').length >= 6 && labels.includes(words.join('').toLowerCase())) return true; return words.some(w => (w.length >= 5 || (/^\p{Lu}{3,}$/u.test(w))) && labels.includes(w.toLowerCase())) || (initials.length >= 3 && labels.includes(initials));
  }
  function grade(url, issuer, kind) { // A: the body that issues the fact, or a scholarly or public record. B: an edited record or press. C: anybody
    const h = host(url); if (!h) return 'C'; const blog = /\/(blog|blogs|shop|product|pricing|forum)(\/|$)/i.test(String(url)) || /^(blog|company|forum|shop|opinion)$/.test(kind || '');
    if (WEAK.test(h)) return 'C'; if (issuer && ownDomain(h, issuer)) return 'A'; if (STRONG.test(h)) return blog ? 'B' : 'A'; if (blog) return 'C'; if (PRESS.test(h)) return 'B';
    return /^(news|reference|study|review|textbook|official)$/.test(kind || '') ? 'B' : 'C';
  }
  const family = y => norm(y.origin || '').replace(/[^\p{L}\p{N} ]/gu, '') || host(y.url); // pages that repeat one original are one source
  const STAGES = ['mila', 'khula', 'ansh', 'joda', 'parkha', 'gina'];
  const FLAG = { placeholder: 'empty or incomplete page', wrong_event: 'different match, item or year', live: 'live page before the event has started', undated: 'page has no date', duplicate: 'same source repeated, not an independent page', old: 'outdated or superseded', closed: 'page could not be opened' };
    // planned, announced, expected, confirmed, done: five different things. A page about a lower rung can never carry a statement about a higher one, whoever says so
  const WANTS = { eleven: /\b(playing (xi|11|eleven)|confirmed (xi|11|team|line-?up)|final (xi|11)|team ?sheet|starting (xi|11|line-?up)|asli team)\b/i, happened: /\b(took place|has (started|begun|finished)|was (played|held|launched|signed)|actually (started|happened|played)|sach mein (hua|khela|shuru|chala)|khela gaya|shuru ho (gaya|chuka)|ho chuka|khatam hua|signed|dastakhat (hue|kiye))\b/i };
  const LOWER = { eleven: /\b(squads?|likely|probable|predicted|expected|provisional|possible|sambhavit|ghoshit)\b/i, happened: /\b(schedul\w*|fixtures?|itinerary|calendar|will be|to be (played|held|launched|signed)|set to|planned?|proposed?|offer(ed)?|tay (hai|samay|karyakram)|karyakram|prastaav)\b/i };
  const SHOWS = { eleven: /\b(playing (xi|11)|confirmed|team ?sheet|toss|named (the|their|an unchanged) (xi|side|team)|line-?ups?)\b/i, happened: /\b(won|beat|defeated|lost|result|scorecard|finished|completed|started|kicked off|launched|signed|jeeta|jeete|haraya|haare|khela gaya|shuru hua|dastakhat)\b/i };
  const MAYBE = /\b(likely|probable|predicted|expected|provisional|possible|sambhavit)\b/i, MAYBE_XI = /\b(likely|probable|predicted|expected|possible|sambhavit)\s+(playing\s+)?(xi|11|eleven|line-?ups?|team)\b/i;
  function rung(n, c, y) { // the rungs: announced squad, likely team, confirmed team; scheduled, happened. A page counts only up to the rung it shows
    const want = `${c.text} ${n ? n.text : ''}`, words = `${y.extract || ''} ${y.states || ''}`;
    for (const k of ['eleven', 'happened']) { if (!WANTS[k].test(want)) continue; if (k === 'eleven' && MAYBE.test(want)) { if (!MAYBE_XI.test(words) && !SHOWS.eleven.test(words) && LOWER.eleven.test(words)) return 'this is an announced squad, not even a probable XI'; continue; } if (k === 'eleven' && MAYBE_XI.test(words) && !/\b(confirmed|toss|team ?sheet|named (the|their|an unchanged))\b/i.test(words)) return 'this is a probable team, not a confirmed XI'; if (LOWER[k].test(words) && !SHOWS[k].test(words)) return k === 'eleven' ? 'this is an announced or probable team, not a confirmed XI' : 'this is scheduled or proposed; it does not prove the event happened'; }
    return '';
  }
  function bare(S, y) { // a page from which no statement was made: why it could not have settled its step anyway (its rung, its date), or '' if nothing is known against it
    const n = nodeBy(S, y.node); if (y.flag && y.flag !== 'undated') return FLAG[y.flag] || y.flag; const low = rung(n, { text: '' }, y); if (low) return low;
    const cut = S.scope.cutoff && S.scope.cutoff.at ? Date.parse(S.scope.cutoff.at) : NaN, p = String(y.published || ''); if (isNaN(cut) || !p || isNaN(Date.parse(p))) return '';
    const whole = /T\d{2}:\d{2}/.test(p), day = M.dayIn(S.scope.cutoff.at, S.scope.zone); if (whole ? Date.parse(p) >= cut : p.slice(0, 10) > day) return `It is after the cutoff (${p.slice(0, 10)})`; return !whole && p.slice(0, 10) === day ? 'It is dated the same day with no time, so it is not certain to be before the cutoff' : '';
  }
  function admit(S, y, c) { // how far a page got on its way to counting for a statement, and what stopped it
    const n = nodeBy(S, y.node), m = y.match[c.id], T = [['mila', true, '']], fail = (k, why) => { T.push([k, false, why]); return { ok: false, last: T[T.length - 2][0], at: k, why, trail: T, grade: y.grade }; }, pass = k => T.push([k, true, '']);
    if (!y.native) return fail('khula', 'Right listed this link, but it was not in the actual search results'); pass('khula');
    if (y.flag === 'placeholder' || y.flag === 'closed') return fail('ansh', FLAG[y.flag]); if (!str(y.extract) && !str(y.states)) return fail('ansh', 'Only a link was found; no page content accompanied it.'); pass('ansh');
    if (!m) return fail('joda', 'It has not yet been matched to a statement.'); pass('joda');
    if (m.by === y.finder) return fail('parkha', 'The finder also checked it; independent review is still needed.'); if (m.carries === 'no') return fail('parkha', m.gap || 'This page is about a different statement.'); if (m.carries !== 'yes') return fail('parkha', `It does not support the full statement${m.gap ? ': ' + m.gap : ''}`); pass('parkha');
    if (y.flag && y.flag !== 'undated') return fail('gina', FLAG[y.flag] || y.flag); const low = m.says === 'opposes' ? '' : rung(n, c, y); if (low) return fail('gina', low);
    const cut = S.scope.cutoff && S.scope.cutoff.at ? Date.parse(S.scope.cutoff.at) : NaN;
    if (!isNaN(cut) && cut < y.at) { // the page was opened after the cutoff: it counts only if it is certain that it already stood there before
      const p = String(y.published || ''), whole = /T\d{2}:\d{2}/.test(p); if (!p || isNaN(Date.parse(p))) return fail('gina', 'The date is missing or invalid, so whether it predates the cutoff is unknown');
      if (whole ? Date.parse(p) >= cut : p.slice(0, 10) > M.dayIn(S.scope.cutoff.at, S.scope.zone)) return fail('gina', `It is after the cutoff (${p.slice(0, 10)})`);
      if (!whole && p.slice(0, 10) === M.dayIn(S.scope.cutoff.at, S.scope.zone)) return fail('gina', 'It is dated the same day with no time, so it is not certain to be before the cutoff');
    }
    if (y.grade === 'C') return fail('gina', 'Unknown or weak site: a lead, not evidence'); pass('gina');
    return { ok: true, last: 'gina', at: '', why: y.grade === 'A' ? (n && n.issuer && ownDomain(host(y.url), n.issuer) ? `${n.issuer}'s own page` : 'primary record') : 'published record, but not a page from the issuer', trail: T, grade: y.grade };
  }

  // =====================================================================  statements
  const levelOf = p => { const n = +p.sure; return p.sure == null || isNaN(n) ? 3 : n >= 90 ? 4 : n >= 65 ? 3 : n >= 40 ? 2 : 1; }, WORDS = { settled: 4, likely: 3, mixed: 2, weak: 1 };
  function voices(S, n, c) { // what each entity thinks of a statement: its own first word, then its later review, kept apart
    const subs = subsOf(S, n), V = {};
    for (const a of c.by) { const p = subs[a.e]; if (!p || p.missing || (p.mode === 'abstain')) continue; const q = a.i ? arr(p.claims)[a.i - 1] : null; V[a.e] = { own: a.i ? (q ? WORDS[q.sure] || 3 : 3) : levelOf(p), author: true }; }
    for (const a of c.against) { const p = subs[a.e]; if (p && !p.missing && !V[a.e]) V[a.e] = { own: 1, author: false, opposed: true }; }
    for (const y of S.reviews) if (y.claim === c.id && y.at >= (c.reworded ? c.reworded.at : 0)) V[y.by] = Object.assign(V[y.by] || { own: null, author: false }, { review: y.level, why: y.why, abstained: y.level == null });
    for (const e of Object.keys(V)) { const v = V[e]; v.level = v.review !== undefined ? v.review : c.reworded && v.author ? null : v.own; }
    return V;
  }
  function spoke(V, L, verb) { // who came to it alone and who only agreed when it was shown to them are never added up in silence
    const own = L.filter(e => V[e] && V[e].author), late = L.filter(e => !own.includes(e)); if (!late.length) return `${crowd(L)} ${verb}`; return own.length ? `${crowd(L)} ${verb}: ${AND(own)} ne khud kaha tha, ${AND(late)} ne baad mein parakh kar maana` : `${crowd(L)} parakh kar ${verb}`;
  }
  function claimOf(S, D, n, c) {
    const V = voices(S, n, c), L = Object.keys(V).filter(e => V[e].level != null), lv = L.map(e => V[e].level), hi = Math.max(-1, ...lv), lo = Math.min(9, ...lv), m = mid(lv);
    const S0 = S.sources.filter(y => y.node === n.id).map(y => ({ y, a: admit(S, y, c), m: y.match[c.id] })), got = S0.filter(z => z.a.ok), yes = got.filter(z => z.m.says !== 'opposes' && z.m.says !== 'mixed'), no = got.filter(z => z.m.says === 'opposes'), mixed = got.filter(z => z.m.says === 'mixed');
    const x = { id: c.id, voices: V, yes: L.filter(e => V[e].level >= 3), no: L.filter(e => V[e].level <= 1), accepted: yes.map(z => z.y.id), against: no.map(z => z.y.id), seen: S0.length, waiting: S0.filter(z => !z.m && z.y.native).length, status: 'pending', why: '', basis: 'none', clash: '', primary: false, dissent: '' };
    const set = (status, why, basis, clash) => { x.status = status; x.why = why; x.basis = basis || 'none'; x.clash = clash || ''; return x; };
    const fam = uniq(yes.map(z => family(z.y))).length, prim = yes.find(z => z.a.grade === 'A'); x.primary = !!prim; x.families = fam;
    if (c.mine === 'yes') return set('verified', 'You stated this yourself', 'user'); if (c.mine === 'no') return set('invalid', 'You denied this', 'user');
    if (c.told) return set('verified', 'This is in what you provided', 'user');
    const broke = arr(c.tried).find(t => t.broken && t.held && t.held.ok); if (broke) return set('invalid', `A counterexample was found and ${broke.held.by} checked it: ${broke.case}`, 'reason', 'fact');
    if (yes.length && no.length) { const a = prim && !no.some(z => z.a.grade === 'A'); if (a) { x.dissent = `${no[0].y.publisher || host(no[0].y.url)} says otherwise, but is not a primary record`; return set('supported', `The primary record says this: ${prim.y.publisher || host(prim.y.url)}`, 'record'); } return set('disputed', 'Two published records disagree', 'record', 'evidence'); }
    if (mixed.length && !prim) return set('disputed', 'The source itself says the evidence is mixed', 'record', 'evidence');
    if (yes.length) {
      const bad = x.no.filter(e => V[e].why); if (bad.length) x.dissent = `Doubts from ${AND(bad)}: ${V[bad[0]].why}`;
      return set('supported', prim ? `The primary record says this: ${prim.y.publisher || host(prim.y.url)}` : fam > 1 ? `${fam} separate published records say this` : `One published record says this; it is not a page from the issuer: ${yes[0].y.publisher || host(yes[0].y.url)}`, prim ? 'primary' : fam > 1 ? 'records' : 'record');
    }
    if (no.length) return set(no.some(z => z.a.grade === 'A') || hi <= 1 ? 'invalid' : 'unknown', `source ulta kehta hai: ${no[0].m.states || no[0].y.states || no[0].y.title}`, 'record', 'fact');
    const world = ['fact', 'number', 'cause'].includes(c.type) && n.kind === 'fact'; // what only the world can settle
    if (!lv.length) return set(Object.keys(V).length ? 'unknown' : 'pending', Object.keys(V).length ? 'kisi ko iska pakka pata nahi, aur saboot nahi mila' : 'abhi parkha nahi gaya');
    if (world) { if (lo <= 1 && hi >= 3) return set('unknown', `saboot nahi mila, aur raay bhi ek nahi: ${AND(x.yes)} haan, ${AND(x.no)} nahi`, 'none', 'opinion'); if (x.yes.length >= 3) return set('consensus', `bahar ka saboot abhi nahi; ${spoke(V, x.yes, 'ise sahi kaha')}`, 'agreed'); return set('unknown', x.yes.length ? `saboot nahi mila; ${spoke(V, x.yes, 'ise sahi kaha')}` : 'iske peeche saboot kamzor hai'); }
    if (lo === 0 && hi >= 3) return set('disputed', `${AND(L.filter(e => V[e].level === 0))} ise galat kehta hai, ${AND(L.filter(e => V[e].level >= 3))} sahi`, 'reason', 'reason');
    if (hi - lo >= 2 && x.no.length) return set('disputed', `dono taraf wajah hai: ${AND(x.yes)} saath, ${AND(x.no)} khilaaf`, 'reason', 'strength');
    if (x.yes.length >= 3) return set('consensus', spoke(V, x.yes, 'tark se sahi maana'), 'agreed');
    if (hi <= 1) return set(hi === 0 && L.length >= 2 ? 'invalid' : 'unknown', hi === 0 && L.length >= 2 ? `${crowd(L)} ise galat kaha` : 'iske peeche tark kamzor hai', 'reason');
    if (L.length < 2) return set('pending', `abhi ${crowd(L)} kaha hai, doosre ki jaanch baaki`);
    return set(m >= 2.5 ? 'consensus' : 'unknown', m >= 2.5 ? spoke(V, x.yes, 'sahi maana') : 'sab ke hisaab se ye aadhi-adhoori baat hai', m >= 2.5 ? 'agreed' : 'none');
  }

  // =====================================================================  values: every formula and program on the same inputs for everybody
  const UNIT = new Set([24, 30, 31, 52, 60, 90, 100, 180, 360, 365, 366, 1000, 3600, 1440, 100000, 10000000]);
  const told = s => numbers([s.q, s.source, s.goal, ...s.ends.map(e => e.text + ' ' + (e.done || '')), ...s.asks.flatMap(y => [y.q, ...y.opts]), ...s.facts.map(g => g.text), ...s.added.map(g => g.text)].join(' \n '));
  const isValue = (n, v) => v && (v.t === 'n' || v.t === 'd' || v.t === 'm' || v.t === 'b' || (v.t === 'c' && n.kind === 'calc'));
  const fits = (t, v) => !v || v.t !== 'n' || !numbers(t).length || numbers(t).some(k => agree(k, Math.abs(v.v), t));
  const dress = (v, text) => { if (!v) return ''; if (v.t !== 'n') return say(v); const t = String(text || ''), cur = (t.match(/[₹$€£]/) || [])[0]; return cur ? M.money(v.v, cur) : show(v.v) + (/%/.test(t) ? '%' : ''); };
  function caseOf(p, w) { let best = null; for (const c of arr(p.cases)) { const k = Object.keys(c.w); if (k.every(q => w[q] === c.w[q]) && (!best || k.length > Object.keys(best.w).length)) best = c; } return best; }
  function job(S, D, n, o) { // one calculation with exactly its inputs. Done before: the result. Otherwise it is put on the machine's list
    const src = o.code || o.expr, use = uniq(refs(src)).filter(id => id !== n.id), inputs = {};
    for (const id of use) { const v = o.inputs[id]; if (!v || v.t === 'c' || v.t === 'b' || v.t === 'm') return { wait: id }; inputs[id] = { v: v.v, t: v.t, rev: (nodeBy(S, id) || {}).rev || 1 }; }
    const key = `sum:${n.id}@${n.rev}:${o.by}:${hash(stable([o.code ? 'p' : 'f', src, Object.fromEntries(use.map(id => [id, inputs[id].v]))]))}`, k = S.sumBy[key];
    if (k) return k; if (!D.jobs.some(j => j.key === key)) D.jobs.push({ key, node: n.id, rev: n.rev, by: o.by, label: o.label || '', expr: o.expr || '', code: o.code || '', inputs, unit: o.unit || '', sim: !!o.sim }); return { wait: 'machine' };
  }
  const reads = k => (k && !k.wait && k.out ? k.out : null);
  function look(S, D, n, p, e, W) { // one answer, worked out in every case that is still open
    const x = { e, p, vals: {}, how: {}, lent: [], off: false, mine: null, slip: '', waits: [] }, at = w => Object.fromEntries(n.needs.map(id => [id, D.nodes[id] ? D.nodes[id].vals[w.key] : null])), picked = Object.fromEntries(S.scope.asks.filter(a => a.pick != null).map(a => [a.id, a.pick]));
    for (const w of W) {
      const c = arr(p.cases).length ? caseOf(p, Object.assign({}, picked, w.w)) : null; if (arr(p.cases).length && !c && !p.said && !p.expr) continue;
      const y = c || p, U = at(w); let v = null, how = '';
      if (p.js && !c) { const k = job(S, D, n, { code: p.js, by: e, inputs: U, unit: p.unit }); v = reads(k); if (v) how = 'program'; else if (k.wait === 'machine') x.waits.push('machine'); }
      if (!v && y.expr) { const k = job(S, D, n, { expr: y.expr, by: e, inputs: U, unit: p.unit }); v = reads(k); if (v) { how = 'formula'; x.lent = uniq(x.lent.concat(strangers(S, D, y.expr))); } else if (k.wait) x.waits.push(k.wait); }
      if (!v && y.said && !(x.waits.includes('machine'))) { v = y.said; how = 'said'; }
      if (v) { x.vals[w.key] = v; x.how[w.key] = how; }
    }
    const own = id => { const u = D.nodes[id], q = u && u.looks && u.looks[e]; return q ? q.mine : null; }, uses = new Set(refs([p.expr, p.js, ...arr(p.cases).map(c => c.expr)].join(' ')));
    const self = p.expr ? compute(p.expr, Object.fromEntries(n.needs.map(id => [id, own(id) || (D.nodes[id] || { vals: {} }).vals[W[0].key]]))) : null; x.mine = self || p.said || (p.cases && p.cases[0] && p.cases[0].said) || null;
    if (self && p.said && p.said.t === self.t && !same(p.said, self, p.result)) x.slip = `${say(p.said)} likha, par uska apna hisaab ${say(self)} deta hai`;
    for (const id of n.needs) { // built on another ground than the one that stands now
      const u = D.nodes[id]; if (!u || uses.has(id)) continue; const o = own(id), vs = Object.values(u.vals).filter(Boolean), seen = (p.on || {})[id], fits1 = o && vs.some(v => same(o, v));
      if (seen === '?') { if (u.mark && FIRM.has(u.status)) x.off = true; } // it was told that nothing is known here, and now something is
      else if (seen) { if (u.mark && seen !== u.mark && !fits1) x.off = true; } // it was given another result than the one that stands now
      else { // it used its own result for that step
        if (o && vs.length && !fits1 && !(u.alias || []).some(v => same(o, v))) x.off = true;
        if (!vs.length && u.main && FIRM.has(u.status)) { const c = claimBy(S, u.main); if (c && !c.by.some(a => a.e === e) && S.claims.some(y => y.node === id && y.rev === u.rev && y.rival && y.by.some(a => a.e === e))) x.off = true; }
      }
      if (!arr(p.cases).length && u.forks.some(q => !arr(p.open).includes(q))) x.off = true; // the step below has become two cases since, and this answer knows only one
    }
    return x;
  }
  function strangers(S, D, expr) { const pool = told(S.scope).concat(Object.values(D.nodes).flatMap(u => Object.values(u.vals)).filter(v => v && v.t === 'n').map(v => v.v)); return numbers(expr).filter(k => !(Number.isInteger(k) && k <= 12) && !UNIT.has(k) && !pool.some(m => agree(k, m) || near(k * 100, m, 1e-6) || near((k - 1) * 100, m, 1e-6) || near((1 - k) * 100, m, 1e-6))); } // numbers that neither the person nor an earlier step gave
  function hard(l, w) { const p = l.p, t = arr(p.cases).length ? p.cases.map(c => c.expr).join(' ') : p.expr || ''; return l.how[w] === 'program' || (l.how[w] === 'formula' && !l.lent.length && /\d|\bd\d/.test(t) && /[-+*/^(]/.test(t)); }
  function group(n, L, W) { // answers that come to the same value in every open case stand together
    const G = [], flat = l => { const v = W.map(w => l.vals[w.key]).filter(Boolean); return v.length && v.every(y => same(y, v[0])); };
    for (const l of L) { if (l.off || !Object.values(l.vals).some(v => isValue(n, v))) continue; const g = G.find(y => W.every(w => !!y.vals[w.key] === !!l.vals[w.key] && (!l.vals[w.key] || same(y.vals[w.key], l.vals[w.key], l.p.result)))); if (g) { g.who.push(l.e); g.looks.push(l); } else G.push({ vals: { ...l.vals }, who: [l.e], looks: [l], flat: flat(l) }); }
    for (const g of G.filter(y => y.flat).slice()) { const wide = G.filter(y => !y.flat).find(y => W.some(w => same(y.vals[w.key], g.vals[w.key]))); if (wide && W.length > 1) { wide.who.push(...g.who); wide.looks.push(...g.looks); G.splice(G.indexOf(g), 1); } } // who saw one of the open cases does not contradict who saw both
    for (const g of G) { g.code = g.looks.filter(l => W.some(w => hard(l, w.key))).length; g.key = W.map(w => say(g.vals[w.key])).join('|'); const l = g.looks.find(y => W.some(w => hard(y, w.key))); if (l) W.forEach(w => { if (l.vals[w.key]) g.vals[w.key] = l.vals[w.key]; }); g.weight = g.who.length + (g.code ? 0.6 : 0) + (g.flat ? 0 : 0.4); }
    return G.sort((a, b) => b.weight - a.weight || (a.key < b.key ? -1 : 1));
  }

  // =====================================================================  one deduction
  function nodeOf(S, D, n) {
    const W = D.worlds, subs = subsOf(S, n), x = { id: n.id, rev: n.rev, kind: n.kind, stance: {}, heard: [], quiet: [], gone: [], looks: {}, vals: {}, groups: [], sides: [], lent: [], forks: [], claims: [], sums: [], result: '', status: 'pending', own: 'pending', why: 'Not considered yet', basis: 'none', limits: [], weak: '', valued: false, main: '', mark: '', barrier: S.barriers[spot(n)] || null };
    for (const e of ENT) { const p = subs[e]; x.stance[e] = !p ? 'wait' : p.missing ? 'missing' : p.mode; if (p && !p.missing) (p.mode === 'abstain' || p.unknown ? x.quiet : x.heard).push(e); if (p && p.missing) x.gone.push(e); }
    const set = (status, why, basis) => { x.status = x.own = status; x.why = why; if (basis) x.basis = basis; };
    const L = x.heard.map(e => look(S, D, n, subs[e], e, W)); L.forEach(l => { x.looks[l.e] = l; });
    const more = S.seconds.filter(y => y.node === n.id && y.rev === n.rev).map(y => Object.assign(look(S, D, n, y, y.by, W), { second: true, way: y.way, sim: y.sim })); x.seconds = more;
    for (const l of L.concat(more)) arr(l.p.sums).forEach(k => W.forEach(w => { const r = job(S, D, n, { expr: k.expr, code: k.code, by: l.e, label: k.label, unit: k.unit, sim: k.sim || l.sim, inputs: Object.fromEntries(n.needs.map(id => [id, (D.nodes[id] || { vals: {} }).vals[w.key]])) }); if (!r || r.wait) { if (r && r.wait === 'machine') x.busy = true; return; } const o = x.sums.find(y => y.key === r.key || (y.label === r.label && y.expr && y.expr === r.expr && stable(y.inputs) === stable(r.inputs))); if (!o) x.sums.push(Object.assign({}, r, { at: [w.key] })); else if (!o.at.includes(w.key)) o.at.push(w.key); })); // small sums that a method or an explanation brings along: each stands by itself
    for (const k of S.sums) if (k.node === n.id && k.rev === n.rev && !k.label && !x.sums.some(y => y.key === k.key)) x.sums.push(Object.assign({ at: [] }, k)); x.busy = x.busy || L.concat(more).some(l => l.waits.includes('machine'));
    const claims = S.claims.filter(c => c.node === n.id && c.rev === n.rev); for (const c of claims) { D.claims[c.id] = claimOf(S, D, n, c); x.claims.push(c.id); } const mainC = claims.find(c => c.main), mainD = mainC && D.claims[mainC.id]; x.main = mainC ? mainC.id : '';
    const firstRound = !!x.barrier;
    if (n.mine) { x.vals = n.mine.v ? Object.fromEntries(W.map(w => [w.key, n.mine.v])) : {}; x.valued = !!n.mine.v; x.result = n.mine.text; set('verified', 'You stated this yourself', 'user'); }
    else if (n.kind === 'forecast') forecast(S, D, n, x, L, set);
    else if (n.kind === 'method') method(S, D, n, x, L, mainC, mainD, set);
    else value(S, D, n, x, L, more, mainC, mainD, set, W);
    if (!n.mine && !firstRound && x.status !== 'pending') { x.early = x.status; x.status = x.own = 'pending'; x.why = `${4 - ENT.filter(e => x.stance[e] === 'wait').length}/4 responses received`; } // nothing is said before all four are in, or known to be missing
    else if (!firstRound && !n.mine) x.why = ENT.every(e => x.stance[e] === 'wait') ? 'Not considered yet' : `${4 - ENT.filter(e => x.stance[e] === 'wait').length}/4 responses received`;
    else if (firstRound && x.heard.length === 0 && !n.mine && !(mainD && mainD.accepted.length) && x.status !== 'supported') set('unknown', x.gone.length ? `kisi ka jawab nahi aaya (${AND(x.gone)} ka call poora nahi hua)` : 'None of the four has a firm answer');
    const held = S.objects.find(o => o.node === n.id && o.rev === n.rev && o.held && o.held.ok); if (held && x.basis !== 'user' && firstRound) { x.objected = held.id; set('disputed', `${held.by} ka aitraaz ${held.held.by} ne jaanch kar sahi paaya: ${held.why}`, 'none'); }
    x.forks = open(S.scope).filter(a => W.some(w => W.some(u => Object.keys(w.w).every(k => k === a.id || w.w[k] === u.w[k]) && x.vals[w.key] && x.vals[u.key] && !same(x.vals[w.key], x.vals[u.key]))) || (!x.valued && x.heard.filter(e => arr(subs[e].cases).some(c => c.w[a.id] != null)).length >= 2)).map(a => a.id);
    if (x.forks.length && ['verified', 'supported', 'consensus'].includes(x.status)) { x.status = x.own = 'conditional'; x.why = `Depends on your answer: ${x.forks.map(q => S.scope.asks.find(a => a.id === q).q).join(' aur ')}`; }
    if (!firstRound && !n.mine) { x.hidden = x.vals; x.vals = {}; } if (x.status === 'invalid') { x.was = x.vals; x.vals = {}; }
    x.valKey = x.valued ? W.map(w => say(x.vals[w.key])).join('|') : ''; x.mark = x.valued ? 'v:' + x.valKey : x.main ? 'c:' + x.main : x.pick ? 'f:' + norm(x.pick) : ''; return x;
  }
  function value(S, D, n, x, L, more, mainC, mainD, set, W) { // facts, sums, conclusions and choices
    const G = x.groups = group(n, L, W), live = L.filter(l => !l.off), off = L.length - live.length, picks = S.picks[spot(n)] || {}, R = S.rulings[spot(n)] || null, total = x.heard.length + x.quiet.length; x.off = L.filter(l => l.off).map(l => l.e);
    x.valued = G.length > 0 && G[0].who.length * 2 >= live.length; const stance = e => { const k = picks[e] && picks[e].with; return (k && G.find(g => g.who.includes(k))) || G.find(g => g.who.includes(e)) || null; };
    if (R && R.kind === 'same' && G.length > 1) { const g = G[0]; for (const y of G.slice(1)) { g.who.push(...y.who); g.looks.push(...y.looks); g.code += y.code; } x.alias = G.flatMap(y => Object.values(y.vals)); G.length = 1; }
    if (off && !live.length) return set('stale', 'What this relied on changed; it needs review again');
    if (n.split && n.split.at) { // two answers, each right under a condition the person has not told us
      const q = S.scope.asks.find(a => a.id === n.split.q), by = n.split.at; for (const w of W) { const i = q ? (q.pick == null ? w.w[q.id] : q.pick) : 0, y = by[i] || by[0]; if (!y) continue; const r = y.expr ? reads(job(S, D, n, { expr: y.expr, by: n.split.by, inputs: Object.fromEntries(n.needs.map(id => [id, (D.nodes[id] || { vals: {} }).vals[w.key]])) })) : null, v = r || y.val || null; if (v) x.vals[w.key] = v; }
      const y = by[q && q.pick != null ? q.pick : n.split.now || 0] || Object.values(by)[0]; x.result = y.result || say(Object.values(x.vals)[0]); x.valued = Object.keys(x.vals).length > 0; return set(Object.values(by).every(z => z.expr || arr(z.who).length > 1) ? 'verified' : 'consensus', q && q.pick != null ? `You said: ${q.q} ${q.opts[q.pick]}` : n.split.why, 'computed');
    }
    if (mainC && mainC.value && mainD.accepted.length) { x.vals = Object.fromEntries(W.map(w => [w.key, mainC.value])); x.valued = isValue(n, mainC.value); x.result = mainC.text; x.sides = []; return set(mainD.status, mainD.why, mainD.basis); } // what an accepted record states outranks what four heads remember
    if (x.valued) {
      const support = g => ENT.filter(e => stance(e) === g), win = R && R.kind === 'win' && G.find(g => g.who.includes(R.with)), agreeing = g => more.filter(l => !l.off && Object.keys(l.vals).length && W.every(w => !l.vals[w.key] || same(l.vals[w.key], g.vals[w.key]))), hardly = l => Object.values(l.how).some(h => h !== 'said'), proof = g => (g.code ? 1 : 0) + agreeing(g).filter(l => hardly(l) && g.who.some(e => e !== l.e)).length, best2 = G.slice().sort((a, b) => proof(b) - proof(a)), proven = G.length > 1 && proof(best2[0]) >= 2 && proof(best2[0]) > proof(best2[1]) ? best2[0] : null, now = G.map(g => ({ g, n: support(g) })).sort((a, b) => b.n.length - a.n.length || b.g.weight - a.g.weight), crossed = Object.keys(picks).length > 0, lead = proven || win || (G.length > 1 && crossed ? now[0].g : G[0]), rest = G.filter(g => g !== lead), back = support(lead), knows = live.filter(l => Object.keys(l.vals).length).map(l => l.e), all1 = back.length >= Math.min(3, total) && knows.every(e => back.includes(e));
      x.vals = { ...lead.vals }; x.lead = lead.who.slice(); x.back = back; const v0 = lead.vals[W[0].key] || Object.values(lead.vals)[0], first = lead.looks.find(l => !arr(l.p.cases).length && fits(l.p.result, v0)) || lead.looks.find(l => fits(l.p.result, v0)); x.result = first ? first.p.result : dress(v0, lead.looks[0].p.result); x.lent = uniq(lead.looks.flatMap(l => l.lent));
      const twice = more.find(l => !l.off && Object.keys(l.vals).length && W.every(w => !l.vals[w.key] || same(l.vals[w.key], lead.vals[w.key])) && (lead.who.some(e => e !== l.e))), clashTwice = more.find(l => !l.off && Object.keys(l.vals).length && !W.some(w => l.vals[w.key] && same(l.vals[w.key], lead.vals[w.key])));
      const tells = lead.code > 0 && rest.every(g => !g.code), what = dress(v0, x.result), given = n.kind === 'fact' && !n.needs.length && back.length >= 3 && v0 && v0.t === 'n' && told(S.scope).some(m => agree(m, v0.v)); x.twice = twice ? twice.way || 'doosra raasta' : '';
      x.sides = G.length > 1 ? G.slice(0, 3).map(g => ({ key: g.key, who: g.who.slice(), now: support(g), result: (g.looks.find(l => l.p.result) || { p: {} }).p.result || dress(g.vals[W[0].key]), why: (g.looks.find(l => l.p.why) || { p: {} }).p.why || '', code: g.code > 0, show: (g.looks.find(l => W.some(w => hard(l, w.key))) || { p: {} }).p.expr || '' })) : [];
      if (mainD && n.kind === 'fact' && (mainD.accepted.length || mainD.against.length)) set(mainD.status, mainD.why, mainD.basis);
      else if (proven) set('verified', `${back.length * 2 < total ? `More participants said otherwise (${G.filter(g => g !== proven).map(g => `${AND(g.who)} ${dress(g.vals[W[0].key], g.looks[0].p.result)}`).join(', ')}), but ` : ''}code ran calculations along two different routes and both produced ${what}`, 'computed');
      else if (!rest.length) {
        if (given) set('verified', 'This is in what you provided', 'user'); else if (lead.code && lead.who.length >= 2) set('verified', `${crowd(lead.who, total)} separately derived ${what}, and code execution found the same result`, 'computed'); else if (twice && lead.code + (twice && Object.values(twice.how).some(h => h !== 'said') ? 1 : 0) > 0) set('verified', `${crowd(lead.who, total)} derived ${what}, and ${x.twice} also produced it`, 'computed');
        else if (lead.who.length >= 3) set('consensus', `${crowd(lead.who, total)} separately said ${what}, but there is no external evidence`, 'agreed'); else set('unknown', `${crowd(lead.who, total)} said ${what}; no second route was found`);
      } else if (win) { if (tells || twice) set('verified', `${tells ? 'the calculation run in code held up' : 'another route also produced this'}: ${R.why}`, 'computed'); else set('consensus', `determined by reasoning: ${R.why}`, 'agreed'); }
      else if (crossed && all1 && !rest.some(g => support(g).length)) { if (tells || twice) set('verified', `${tells ? 'the calculation run in code held up' : 'another route also produced this'}, the others acknowledged their error`, 'computed'); else { const late = back.filter(e => !x.heard.includes(e)); set('consensus', `after deliberation ${crowd(back, Math.max(total, back.length))} accepted ${what}${late.length ? ` (${AND(late)} did not give their own answers; they accepted it after review)` : ''}, but both sides had calculations`, 'agreed'); } }
      else set('disputed', `different answers: ${G.map(g => `${AND(g.who)} ${dress(g.vals[W[0].key], g.looks[0].p.result)}`).join(' | ')}`, 'none');
      if (clashTwice && !twice && ['verified', 'consensus', 'unknown'].includes(x.status) && x.basis !== 'user' && !(mainD && mainD.accepted.length)) set('disputed', `${clashTwice.way || 'doosre raaste'} se ${say(Object.values(clashTwice.vals)[0])} aaya, jabki pehle ${what}`, 'none');
      if (x.lent.length && ['verified', 'consensus'].includes(x.status) && x.basis !== 'user') { x.status = x.own = 'conditional'; x.why = `${x.lent.map(show).join(', ')}: not provided by you; this result is based on assumptions`; x.basis = 'assumed'; }
      return;
    }
    const lacks = uniq(live.flatMap(l => l.waits)).filter(id => id !== 'machine'); if (!mainC && lacks.length) { x.result = (live.find(l => l.p.result) || { p: {} }).p.result || ''; x.lacks = lacks; return lacks.some(id => ['pending', 'stale'].includes((D.nodes[id] || {}).status)) ? set('pending', `${lacks.map(id => id.toUpperCase()).join(', ')} is still being determined`) : set('unknown', `${lacks.map(id => id.toUpperCase()).join(', ')} has no value, so this could not be calculated`); }
    if (mainC) { // an answer in words stands exactly as firmly as its main statement
      x.result = mainC.text; if (off >= 2 && !mainD.accepted.length) return set('stale', 'What this relied on changed; it needs review again'); set(mainD.status, mainD.why, mainD.basis); const side = x.claims.filter(id => id !== mainC.id).map(id => D.claims[id]);
      const rivals = S.claims.filter(c => c.node === n.id && c.rev === n.rev && c.rival && !['invalid'].includes(D.claims[c.id].status)); if (rivals.length) x.sides = [mainC, ...rivals].map(c => ({ key: c.id, who: c.by.map(a => a.e), now: D.claims[c.id].yes, result: c.text, why: '', code: false, show: '' }));
      if (n.kind === 'choice') return advice(S, D, n, x, L, mainC, mainD, set);
      if (mainD.status === 'consensus' && n.kind === 'logic') {
        const under = n.needs.map(id => D.nodes[id]).filter(Boolean), tested = arr(mainC.tried).some(t => !t.broken || (t.held && !t.held.ok)), firm = side.filter(c => ['supported', 'verified'].includes(c.status)).length;
        if (tested && under.every(u => FIRM.has(u.status))) set('supported', under.length ? 'The foundations are firm, and no ordinary counterexample broke it' : 'This is a matter of reasoning, and attempts to break it failed', 'reason');
        else if (firm && firm >= Math.ceil(side.length / 2) && !side.some(c => c.status === 'invalid')) set('supported', `${firm} of ${side.length} statements have sources; the rest are agreed`, 'records');
      }
      return;
    }
    if (x.heard.length) { x.result = (live[0] || L[0]).p.result || ''; set('pending', 'Answers have arrived; review is still pending'); } else set('unknown', 'None of the four has a firm answer');
  }
  function forecast(S, D, n, x, L, set) { // the direction, the spread of opinions and the trust in the inputs are three different things
    const V = L.filter(l => str(l.p.pick) && !l.off), G = [];
    for (const l of V) { const k = norm(l.p.pick), g = G.find(y => y.k === k || y.k.includes(k) || k.includes(y.k) || like(y.k, k) > 0.5); if (g) g.who.push(l.e); else G.push({ k, pick: l.p.pick, who: [l.e] }); }
    G.sort((a, b) => b.who.length - a.who.length); const total = x.heard.length + x.quiet.length, lead = G[0];
    if (!lead) { if (L.some(l => l.off) && L.every(l => l.off)) return set('stale', 'The information behind this forecast changed'); return set(x.heard.length ? 'unknown' : 'pending', x.heard.length ? 'No one gave a direction' : 'Not considered yet'); }
    const mine = V.filter(l => lead.who.includes(l.e)), p = mine.map(l => l.p.p).filter(k => k != null), wide = mine.flatMap(l => [l.p.lo, l.p.hi, l.p.p]).filter(k => k != null), all = V.map(l => ({ e: l.e, pick: l.p.pick, p: l.p.p == null ? null : l.p.p, lo: l.p.lo, hi: l.p.hi, inputs: l.p.inputs || '' }));
    x.pick = lead.pick; x.dirs = G.map(g => ({ pick: g.pick, who: g.who })); x.range = p.length ? [Math.min(...p), Math.max(...p)] : wide.length ? [Math.min(...wide), Math.max(...wide)] : null; x.wide = wide.length ? [Math.min(...wide), Math.max(...wide)] : null; x.points = all; const ins = V.map(l => l.p.inputs).filter(Boolean), low = ['low', 'medium', 'high'].find(k => ins.includes(k)) || ''; x.inputs = low;
    const first = V.find(l => lead.who.includes(l.e)); x.result = lead.pick; x.reason = first ? first.p.why || first.p.result : '';
    const spread = x.range ? (x.range[0] === x.range[1] ? `${show(x.range[0])}%` : `${show(x.range[0])}% se ${show(x.range[1])}%`) : '';
    if (G.length > 1 && G[1].who.length >= lead.who.length) return set('disputed', `Opinions disagree on the direction: ${G.map(g => `${AND(g.who)} ${g.pick}`).join(' | ')}`, 'opinion');
    if (lead.who.length < 2) return set('unknown', `Only ${lead.who[0]} gave a direction`, 'opinion');
    set('ready', `Direction: ${crowd(lead.who, total)} said ${lead.pick}${spread ? `. Probability opinions range between ${spread}; this is a spread of opinions, not a measured probability` : ''}`, 'opinion');
  }
  function method(S, D, n, x, L, mainC, mainD, set) { // a way of doing something is complete when it is described, reasoned and, where it has sums, calculated; no future event is needed
    x.result = mainC ? mainC.text : (L[0] || { p: {} }).p.result || ''; const sums = x.sums.filter(k => !k.sim), bad = sums.filter(k => k.error); x.ok = sums.filter(k => k.out || k.many).length;
    if (!L.length) return set(x.quiet.length ? 'unknown' : 'pending', x.quiet.length ? 'None of the four has a method' : 'Not considered yet'); if (!mainC) return set('pending', 'Methods have been received; comparison remains');
    if (mainD.status === 'invalid' || mainD.status === 'disputed') return set(mainD.status, mainD.why, mainD.basis);
    const voices2 = uniq(mainC.by.map(a => a.e).concat(mainD.yes)); if (voices2.length < 2) return set('pending', `The method was provided by ${crowd(voices2)}; another review is needed`);
    set('ready', `The method is complete${x.ok ? ` and ${x.ok} of its calculations were run in code` : ''}${bad.length ? `, ${bad.length} calculations could not be run` : ''}. No future outcome is needed for this`, x.ok ? 'computed' : 'reason');
  }
  function advice(S, D, n, x, L, mainC, mainD, set) { // a recommendation is judged by its reasons, its conditions and its price, not by a page that repeats it
    const G = L.filter(l => mainC.by.some(a => a.e === l.e)), why = G.find(l => str(l.p.why)), lim = G.flatMap(l => arr(l.p.limits)).filter(Boolean), costs = G.map(l => l.p.cost).filter(Boolean); x.reason = why ? why.p.why : ''; x.bounds = uniq(lim).slice(0, 4); x.cost = costs[0] || ''; x.other = (G.find(l => str(l.p.other)) || { p: {} }).p.other || '';
    if (['invalid', 'disputed'].includes(mainD.status)) return; const lacks = [!why && 'reason', !lim.length && 'conditions', !costs.length && 'cost'].filter(Boolean);
    if (['consensus', 'supported', 'verified'].includes(mainD.status) && !lacks.length) set('ready', `The reason, conditions and cost are all stated, and ${spoke(mainD.voices, mainD.yes.length ? mainD.yes : mainC.by.map(a => a.e), 'considered this sound advice')}`, mainD.accepted.length ? mainD.basis : 'reason'); else if (mainD.status === 'consensus') set('consensus', `All agree, but missing: ${AND(lacks)}`, 'agreed');
  }

  // what stands below decides how sure the step above may sound. Missing ground limits it, it never turns into a quarrel
  function stand(S, D, n) {
    const x = D.nodes[n.id]; if (n.mine || n.kind === 'method') return;
    const U = n.needs.map(id => ({ id, u: D.nodes[id] })).filter(y => y.u), soft = n.helps.map(id => ({ id, u: D.nodes[id] })).filter(y => y.u);
    x.limits = U.concat(soft).filter(y => ['unknown', 'pending', 'disputed', 'consensus'].includes(y.u.status)).map(y => ({ id: y.id, status: y.u.status, soft: soft.includes(y) }));
    if (['pending', 'stale'].includes(x.own)) return;
    const bad = U.find(y => y.u.status === 'invalid' || y.u.status === 'stale'); if (bad && !(Object.keys(bad.u.vals).length && Object.values(x.looks).some(l => refs([l.p.expr, l.p.js].join(' ')).includes(bad.id)))) { x.status = 'stale'; x.weak = bad.id; x.why = `${bad.id.toUpperCase()} changed, so it needs to be reviewed again`; return; }
    if (n.kind === 'forecast' || n.kind === 'choice') return; // these may be given with their limits named
    for (const y of U) { const st = y.u.status; if (RANK[st] >= RANK[x.status]) continue; x.status = st === 'ready' ? 'ready' : st; x.weak = y.u.weak || y.id; }
    if (x.weak && x.status !== x.own) x.why = { unknown: `${x.weak.toUpperCase()} has no answer yet, so this remains open`, pending: `${x.weak.toUpperCase()} is still being determined`, disputed: `${x.weak.toUpperCase()} has no agreement yet`, consensus: `${x.weak.toUpperCase()} has agreement only, not independent evidence`, conditional: x.why }[x.status] || x.why;
  }

  // =====================================================================  results the person asked for
  const servers = (S, id) => active(S).filter(n => n.ends.includes(id)), tops = (S, id) => { const L = servers(S, id); return L.filter(n => !L.some(m => m !== n && below(S, m.id, null, true).has(n.id) && !below(S, n.id, null, true).has(m.id))); }; // the steps that give the result itself, not those that only lead to it
  const last = S => (S.drafts.length ? byId(S.drafts, S.kept || '') || S.drafts[S.drafts.length - 1] : null), auditOf = S => { const a = last(S); return a ? S.audits.filter(y => y.draft === a.id).pop() || null : null; };
  function good(n, x) { if (['verified', 'supported', 'conditional', 'ready'].includes(x.status)) return true; return x.status === 'consensus' && ['logic', 'choice', 'method', 'calc'].includes(n.kind); }
  const BASE = { user: 'user-provided', computed: 'executed calculation', primary: 'primary record', records: 'distinct records', record: 'published record', reason: 'checked reasoning', agreed: 'agreement only', opinion: 'opinion', assumed: 'assumption', none: 'no firm basis' }, FIRMNESS = ['user', 'computed', 'primary', 'records', 'reason', 'record', 'agreed', 'assumed', 'opinion', 'none'];
    function endOf(S, D, e) {
    const x = { id: e.id, fulfil: 'open', ready: false, why: '', basis: '', tops: [], limits: [], q: '', outcome: 'na', answered: false };
    if (!e.on) return Object.assign(x, { fulfil: 'off', why: 'not selected in the map' });
    if (e.na) return Object.assign(x, { fulfil: 'na', why: e.na.why, ref: e.na.ref });
    if (e.held) return Object.assign(x, { fulfil: 'held', why: e.held.why, ref: e.held.ref });
    const T = tops(S, e.id), L = T.map(n => ({ n, x: D.nodes[n.id] })); x.tops = T.map(n => n.id); const a = auditOf(S), q = a && a.ends[e.id]; x.quote = q || ''; x.answered = !!q || (S.scope.form === 'text' && !!last(S));
    const fc = L.find(y => y.n.kind === 'forecast'); if (fc) { const o = S.outcomes.find(y => y.end === e.id && y.kind === 'result'); x.outcome = o ? o.said : 'pending'; x.forecast = fc.n.id; }
    if (!L.length) return Object.assign(x, { why: 'no deduction for this yet' });
    const ok = L.filter(y => good(y.n, y.x)), bad = L.filter(y => !good(y.n, y.x)), b = L.map(y => y.x.basis).sort((p, r) => FIRMNESS.indexOf(r) - FIRMNESS.indexOf(p))[0]; x.ready = !bad.length; x.basis = b || 'none'; x.limits = uniq(L.flatMap(y => y.x.limits.map(l => l.id))); const fork = L.find(y => y.x.forks.length || (y.x.weak && (D.nodes[y.x.weak] || { forks: [] }).forks.length)); if (fork) x.q = (fork.x.forks[0]) || D.nodes[fork.x.weak].forks[0];
    if (x.ready && x.answered) { x.fulfil = 'done'; x.why = x.q ? `both cases were answered; the decision depends on your answer` : fc ? 'the forecast was given; the actual outcome is a separate question' : `the requested result was given, basis: ${BASE[x.basis]}`; }
    else if (x.ready) { x.fulfil = last(S) ? 'partial' : 'open'; x.why = last(S) ? (a && a.done ? 'deductions are ready, but their wording was not found in the answer' : 'the final check of the answer could not be completed') : 'deductions are ready; the answer remains to be written'; }
    else { const y = bad[0]; x.fulfil = last(S) && (ok.length || x.answered) ? 'partial' : 'open'; x.stuck = y.n.id; x.why = `${y.n.id.toUpperCase()}: ${y.x.why}`; }
    return x;
  }

  // =====================================================================  clocks: was this still a forecast when it was made?
  function retro(S) {
    const ev = S.scope && S.scope.event, start = ev && ev.start ? Date.parse(ev.start) : NaN; if (isNaN(start) || !S.run) return null;
    const z = S.scope.zone, a = last(S), made = a ? a.at : S.run.at, late = made >= start;
    return { start: ev.start, made: new Date(made).toISOString(), late, why: late ? `This was made at ${clockIn(new Date(made).toISOString(), z)}, after the scheduled time ${clockIn(ev.start, z)}. It will not count as a prior forecast. The actual start time needs separate verification.` : `This was made at ${clockIn(new Date(made).toISOString(), z)}, at or before the scheduled time (${clockIn(ev.start, z)})` };
  }

  // =====================================================================  Deep's hints: did what it feared happen, and did the hint itself do harm?
  function fates(S, D) {
    const F = {};
    for (const g of S.hints) {
      const f = F[g.id] = { seen: null, how: '', harm: '', helped: null }, n = nodeBy(S, g.node); if (!n || g.state !== 'given') { f.how = g.state === 'tainted' ? 'hint was not given or was withdrawn' : g.state === 'off' ? 'hint was removed' : ''; continue; }
      const x = D.nodes[n.id], p = ((S.subs[n.id] || {})[g.rev || 1] || {})[g.to]; if (!p || !x) continue; const set = (v, how) => { f.seen = v; f.how = how; }, settled = FIRM.has(x.status) && x.status !== 'conditional';
      const l = x.looks[g.to], gotVals = l && Object.keys(l.vals).length, wrong = x.valued && gotVals && settled ? !Object.keys(l.vals).some(k => same(l.vals[k], x.vals[k])) : !x.valued && settled && x.main ? (() => { const c = claimBy(S, x.main); return c.by.some(a => a.e === g.to) ? false : S.claims.some(y => y.node === n.id && y.rival && y.by.some(a => a.e === g.to)) ? true : null; })() : null;
      if (g.sign === 'no_answer') set(!!(p.missing || p.mode === 'abstain' || p.unknown), p.missing ? 'no answer was received' : p.mode === 'abstain' || p.unknown ? 'declined to answer' : 'answered');
      else if (g.sign === 'no_source') { const Y = S.sources.filter(y => y.node === n.id && y.finder === g.to); set(!Y.some(y => S.claims.some(c => c.node === n.id && admit(S, y, c).ok)), Y.length ? `${Y.length} page(s) found; counted ${Y.filter(y => S.claims.some(c => c.node === n.id && admit(S, y, c).ok)).length}` : 'no page was found'); }
      else if (g.sign === 'too_sure') { if (p.sure != null && !p.missing) { if (+p.sure < 80) set(false, `${p.sure}% confidence stated`); else if (wrong != null) set(!!wrong, `${p.sure}% confidence stated, and ${wrong ? 'was wrong' : 'was right'}`); } }
      else if (g.sign === 'after_cutoff') { const Y = S.sources.filter(y => y.node === n.id && y.finder === g.to && (y.flag === 'live' || (S.scope.cutoff.at && y.published && y.published.slice(0, 10) > M.dayIn(S.scope.cutoff.at, S.scope.zone)))); set(Y.length > 0, Y.length ? `${Y.length} page(s) were after the cutoff` : 'nothing after the cutoff was used'); }
      else if (g.sign === 'outside_scope') set(S.notes.some(y => y.kind === 'barred' && y.node === n.id && y.entity === g.to), 'the code checked whether it relied on something outside the map');
      else if (wrong != null) set(!!wrong, wrong ? 'the first answer differed from the settled result' : 'the first answer matched the settled result');
      const o = S.objections.filter(y => y.hint === g.id && y.kind === 'harm').pop(); if (o) f.harm = o.verdict || (wrong == null ? 'open' : wrong ? 'confirmed' : 'no'); if (wrong != null && g.look) f.helped = !wrong;
    }
    return F;
  }

  // =====================================================================  everything at once
  const ground = (D, id) => { const x = D.nodes[id]; return x && x.mark && ['verified', 'supported', 'conditional', 'ready', 'consensus'].includes(x.status) ? x.mark : '?'; }; // which result of a step was handed over to the steps above it; "?" when it was handed over as not known
  function shake(S, D, n) { // an optional support that has changed since these answers were given does not void them. Whether they still stand has to be checked, here and nowhere else
    const x = D.nodes[n.id]; x.shaken = []; if (n.mine || !n.helps.length || !x.heard.length || ['pending', 'stale'].includes(x.own)) return; const P = subsOf(S, n);
    for (const id of n.helps) {
      const u = D.nodes[id], now = u ? ground(D, id) : 'gone', who = [];
      for (const e of x.heard) {
        const p = P[e], seen = p && p.on ? p.on[id] : undefined; if (seen === undefined || refs([p.expr, p.js, ...arr(p.cases).map(c => c.expr)].join(' ')).includes(id)) continue; // a sum that uses the step itself follows by itself
        const mine = u && u.looks && u.looks[e] && u.looks[e].mine, vs = u ? Object.values(u.vals).filter(Boolean) : [];
        if (seen === '' ? !!(u && FIRM.has(u.status) && mine && vs.length && !vs.some(v => same(mine, v))) : seen !== now) who.push(e);
      }
      if (!who.length) continue; const key = `${n.id}@${n.rev}|${id}`, done = S.tasks.find(t => t.kind === 'sense' && t.state !== 'void' && (t.marks || {})[key] === now);
      x.shaken.push({ id, now, key, who, status: u ? u.status : 'gone', result: u ? str(u.result, 200) : '', checked: done ? done.id : '', state: done ? done.state : '' });
    }
  }
  function derive(S) {
    const D = { worlds: ['x'], nodes: {}, claims: {}, ends: {}, jobs: [], tally: {}, fates: {}, retro: null }; if (!S.scope) return D;
    D.worlds = worlds(S.scope); const L = order(active(S)); D.order = L.map(n => n.id); D.cut = L.cut;
    const blocked = new Set(above(S, D.cut.map(c => c.id), false).map(n => n.id));
    const present = new Set(L.map(n => n.id)), missing = new Set(above(S, L.flatMap(n => n.needs.filter(id => !present.has(id))), false).map(n => n.id));
    for (const n of L) { D.nodes[n.id] = nodeOf(S, D, n); stand(S, D, n); const x = D.nodes[n.id]; if (blocked.has(n.id)) { x.cycleBlocked = true; if (RANK[x.status] > RANK.pending) { x.status = 'pending'; x.why = 'A hard dependency cycle prevents this result from being ready.'; } } if (missing.has(n.id)) { x.missingBlocked = true; if (RANK[x.status] > RANK.pending) { x.status = 'pending'; x.why = 'A required dependency is missing or inactive.'; } } shake(S, D, n); }
    for (const e of S.scope.ends) D.ends[e.id] = endOf(S, D, e);
    const t = D.tally = { total: L.length, firm: 0 }; for (const k of Object.keys(RANK)) t[k] = 0; for (const n of L) { const x = D.nodes[n.id]; t[x.status]++; if (FIRM.has(x.status)) t.firm++; }
    const E = S.scope.ends.filter(isLive), must = E.filter(e => e.must); D.score = { ends: E.length, done: E.filter(e => D.ends[e.id].fulfil === 'done').length, ready: E.filter(e => D.ends[e.id].ready).length, must: must.length, mustReady: must.filter(e => D.ends[e.id].ready).length, na: S.scope.ends.filter(e => e.na).length, held: S.scope.ends.filter(e => e.held).length };
    const C = Object.entries(D.claims); D.proof = { claims: C.length, backed: C.filter(([, c]) => c.accepted.length).length, sources: S.sources.length, counted: uniq(C.flatMap(([, c]) => c.accepted)).length, families: uniq(uniq(C.flatMap(([, c]) => c.accepted)).map(id => family(sourceBy(S, id)))).length, sums: S.sums.filter(k => k.out || k.many).length };
    D.fates = fates(S, D); D.retro = retro(S); return D;
  }
  function ledger(S, D, id, seen) { // how a number was made, down to what was given: every row is a sum that ran, with exactly its inputs
    seen = seen || new Set(); if (seen.has(id)) return []; seen.add(id); const n = nodeBy(S, id), x = D.nodes[id]; if (!n || !x || !x.valued) return [];
    const K1 = S.sums.filter(k => k.node === id && k.rev === n.rev && !k.label && k.out && Object.values(x.vals).some(v => same(v, k.out))), row = { id, text: n.text, rows: [] }; for (const k of K1) { const o = row.rows.find(r => r.expr === k.expr && stable(r.inputs) === stable(k.inputs)); if (o) { if (!o.by.includes(k.by)) o.by.push(k.by); } else row.rows.push({ sum: k.id, expr: k.expr || 'program', code: k.code, inputs: k.inputs, out: k.out, by: [k.by], at: D.worlds.filter(w => same(x.vals[w.key], k.out)).map(w => w.key) }); }
    return n.needs.flatMap(k => ledger(S, D, k, seen)).concat(row);
  }
  const units = S => { // extra work in whole calls: planned by the share that held, offered, really done, and what it used up
    const U = {}; for (const e of THREE) U[e] = { planned: 0, offered: 0, done: 0, tokens: 0, ms: 0, base: 0 }; const pool = (S.run && S.run.extra) || 0, A = S.alloc;
    for (const t of S.tasks) { if (!THREE.includes(t.role)) continue; if (t.pool !== 'extra') { if (t.started) U[t.role].base++; continue; } U[t.role].offered++; if (t.state === 'done') U[t.role].done++; for (const c of S.calls.filter(y => y.task === t.id)) { U[t.role].tokens += c.in + c.out; U[t.role].ms += c.ms; } }
    const T = S.tasks.filter(t => t.pool === 'extra' && THREE.includes(t.role)).sort((a, b) => a.queued - b.queued); for (const t of T) { const a = A.filter(y => y.at <= t.queued).pop() || A[0]; if (a) for (const e of THREE) U[e].planned += a.share[e] / 100; }
    for (const e of THREE) U[e].planned = +U[e].planned.toFixed(1); U.pool = pool; U.spent = T.length; return U;
  };

  const REAL = new Set(['search', 'check', 'counter', 'other', 'simulate', 'sense', 'review', 'todna', 'jodna', 'dobara sochna', 'dobara maangna', 'taakat baantna', 'ranneeti', 'cutoff lagana', 'beech mein rokna', 'ishaara wapas', 'sujhaav maana', 'saboot ko aage rakhna', 'sawaal aapke liye', 'rukna']); // decisions that change what is done; opening a queue or noting a clash is not counted
  const times = S => { // how long ready work had to wait, when the first usable word came, when it was finished; and for Deep, how long after an event its decision stood
    const T = S.tasks.filter(t => t.started && t.ended && ['done', 'failed'].includes(t.state)), roles = {}; for (const e of ENT) { const L = T.filter(t => t.role === e); roles[e] = { n: L.length, wait: M.mid(L.map(t => Math.max(0, t.started - (t.readyAt || t.queued)))), first: M.mid(L.filter(t => t.first).map(t => t.first - t.started)), done: M.mid(L.map(t => t.ended - t.started)) }; }
    const A = S.moves.filter(m => REAL.has(m.act)), F = A.filter(m => m.by === 'fast' && m.trigger), X = T.filter(t => t.kind === 'strategy' && t.state === 'done'); return { roles, moves: A.length, during: A.filter(m => m.during.length).length, fast: { n: F.length, mid: M.mid(F.map(m => m.ms)), max: F.length ? Math.max(...F.map(m => m.ms)) : null, held: F.filter(m => m.held).length, free: M.mid(F.filter(m => m.held).map(m => m.held.ms)) }, strategy: { n: X.length, mid: M.mid(X.map(t => t.ended - t.started)) }, wasted: S.calls.filter(c => c.wasted).length };
  };

  // =====================================================================  keeping and reading back
  function chunks(log, max) { // the list of events in pieces that each fit one stored document
    const out = []; let now = [], size = 2; for (const e of log) { const k = M.weight(e) + 1; if (now.length && size + k > (max || 180000)) { out.push(now); now = []; size = 2; } now.push(e); size += k; } if (now.length) out.push(now); return out;
  }

  for (const T of [RANK, BIG, ON, FLAG, BASE]) Object.setPrototypeOf(T, null); // looked up with words from replies or an imported book
  return { ENT, THREE, KINDS, RANK, FIRM, BIG, abc, isLive, ends, open, worlds, inWords, applyAnswers, clashes, settle, content, stamp, approve, lift, create, build, derive, order, above, below, active, subsOf, spot, nodeBy, claimBy, sourceBy, taskBy, hintBy, admit, bare, grade, family, host, ground, ownDomain, STAGES, FLAG, voices, isValue, dress, fits, servers, tops, good, BASE, last, auditOf, retro, units, times, REAL, ledger, rung, chunks, levelOf, told, empty };
});
