/* Chaar-entity harness, v2.1: writing it down. What the writer is given, how the text is cut into lines with their marks, and every check on it that needs no model. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./core.js'), require('./state.js'));
  else root.Likhai = factory(root.Mool, root.Khata);
})(typeof self !== 'undefined' ? self : this, function (M, K) {
  'use strict';
  const { str, arr, show, say, numbers, agree, near, exact, backedNumber, workings, limitFail, locate, uniq, clockIn, PANEL } = M, { ENT, RANK, nodeBy, claimBy, sourceBy, subsOf, active, above, ends, open, worlds, dress, fits } = K;

  // ---------- what came out, each line with the label it may carry ----------
  const LABEL = { verified: 'PROVEN', supported: 'SOURCE FOUND', consensus: 'AGREED, no outside evidence', conditional: 'DEPENDS on an answer the person has not given', disputed: 'DISPUTED', unknown: 'NOT KNOWN', invalid: 'FOUND WRONG, do not use', stale: 'NOT SETTLED', pending: 'NOT SETTLED' }, READY = { forecast: 'FORECAST', choice: 'ADVICE', method: 'METHOD' };
  const label = (n, st) => (st === 'ready' ? READY[n.kind] || 'READY' : LABEL[st]);
  const sumLine = k => (k.many ? `${k.label ? k.label + ': ' : ''}${Object.entries(k.many).map(([a, v]) => `${a} ${show(v)}`).join(', ')}` : `${k.label ? k.label + ': ' : ''}${k.expr || 'program'}${Object.keys(k.inputs || {}).length ? ` with ${Object.entries(k.inputs).map(([a, v]) => `${a} = ${show(v.v)}`).join(', ')}` : ''} = ${say(k.out)}${k.unit ? ' ' + k.unit : ''}`) + (k.sim ? ' (a simulation on assumed inputs)' : '');
  function finding(S, D) {
    const W = worlds(S.scope), out = [];
    for (const n of K.order(active(S))) {
      const x = D.nodes[n.id]; if (!x) continue; const V = W.filter(w => x.vals[w.key]), many = x.forks.length && V.length > 1, seen = new Set(), by = many ? V.filter(w => { const k = x.forks.map(q => w.w[q]).join(); if (seen.has(k)) return false; seen.add(k); return true; }).map(w => `if "${x.forks.map(q => S.scope.asks.find(a => a.id === q).opts[w.w[q]]).join(', ')}": ${dress(x.vals[w.key], x.result)}`).join('; ') : '';
      let t = `${n.id} [${label(n, x.status)}] ${n.text} -> ${many ? by : x.result || 'no result'}`; const v0 = x.vals[W[0].key]; if (!many && x.valued && v0 && !fits(x.result, v0)) t += ` (${dress(v0, x.result)})`;
      if (n.kind === 'forecast' && x.pick) t += `. Expected: ${x.pick}${x.range ? `. Range of the estimates: ${show(x.range[0])}% to ${show(x.range[1])}%, opinions and not a measured probability${x.wide && (x.wide[0] < x.range[0] || x.wide[1] > x.range[1]) ? `; the widest limits anybody would defend: ${show(x.wide[0])}% to ${show(x.wide[1])}%` : ''}` : ''}${x.inputs ? `. How good the information behind it is: ${x.inputs}` : ''}${x.reason ? `. Main reason: ${x.reason}` : ''}`;
      if (n.kind === 'choice') t += `${x.reason ? `. Reason: ${x.reason}` : ''}${arr(x.bounds).length ? `. Holds if: ${x.bounds.join('; ')}` : ''}${x.cost ? `. Costs: ${x.cost}` : ''}${x.other ? `. Best alternative: ${x.other}` : ''}`;
      if (x.status === 'disputed' && x.sides.length > 1) t += `. Against each other: ${x.sides.map(y => y.result).join(' / ')}`; if (['unknown', 'conditional'].includes(x.status) && x.lent.length) t += `. Taken for granted: ${x.lent.map(show).join(', ')}`;
      if (x.limits.length && n.kind !== 'fact') t += `. Not settled underneath: ${x.limits.map(l => l.id).join(', ')}`; out.push(t);
      const ok = x.sums.filter(k => (k.out || k.many) && k.label); for (const k of ok.slice(0, 8)) out.push(`   ${n.id} calculated by machine${k.at && k.at.length && k.at.length < W.length ? ` if "${uniq(k.at.map(z => K.inWords(S.scope, W.find(w => w.key === z)))).join(' or ')}"` : ''}: ${sumLine(k)}`);
      for (const id of x.claims) { const c = claimBy(S, id), z = D.claims[id]; if (c.main && !z.accepted.length) continue; const y = z.accepted.length ? sourceBy(S, z.accepted[0]) : null; out.push(`   ${id} [${LABEL[z.status]}] ${c.text}${y ? ` (source: ${y.publisher || y.title}${y.published ? ', ' + y.published : ''})` : ''}${z.status === 'disputed' ? ` (${z.why})` : ''}`); }
      if (n.kind === 'fact' && x.status === 'unknown') { const T = uniq(S.tasks.filter(q => q.kind === 'search' && q.nodes.includes(n.id)).map(q => q.say).filter(Boolean)); if (T.length) out.push(`   looked for ${n.id} in these ways without success: ${T.join('; ')}`); }
    }
    const R = K.retro(S); if (R && R.late) out.push(`Note for the wording: the scheduled start (${clockIn(R.start, S.scope.zone)}) had passed when this was made. Say plainly that this is worked out afterwards from what was known before, and not a forecast made in advance.`);
    const ask = uniq(S.notes.filter(y => y.kind === 'person').map(y => y.text)); if (ask.length) out.push('Only the person can say this: ' + ask.slice(0, 3).join('; '));
    return 'What came out, with its label:\n' + out.join('\n') + '\n';
  }

  // ---------- into its parts, its lines, and what each line rests on ----------
  const PARTS = ['answer', 'points', 'do', 'choices'], REF = /\s*\[((?:\s*[dpsqk]\d+\s*,?)+)\]/gi;
  const known = (S, id) => !!(nodeBy(S, id) || claimBy(S, id) || sourceBy(S, id) || S.scope.asks.some(a => a.id === id) || S.sums.some(k => k.id === id));
  function cutUp(text, S) {
    const out = { answer: '', points: '', do: '', choices: '' }; let now = 'answer'; for (const l of String(text || '').split('\n')) { const m = /^\s*#+\s*(answer|points|do|choices)\b[:\s]*(.*)$/i.exec(l); if (m) { now = m[1].toLowerCase(); if (m[2].trim()) out[now] += m[2] + '\n'; } else out[now] += l + '\n'; }
    const lines = []; for (const k of PARTS) for (const l of out[k].split('\n')) {
      const bullet = /^\s*(?:[-*•–]|\d{1,2}[.)])\s+/.test(l), bits = bullet ? [l] : l.split(/(?<=\][.!?।]?)\s+(?=\S)|(?<=[.!?।])\s+(?=[\p{Lu}₹"“\d])/u);
      bits.forEach((b, i) => { const ids = [], t = b.replace(REF, (m, x) => { ids.push(...x.toLowerCase().match(/[dpsqk]\d+/g)); return ''; }).replace(/^\s*(?:[-*•–]|\d{1,2}[.)])\s+/, '').replace(/\s+([.!?।,])/g, '$1').trim(); if (t) lines.push({ part: k, text: t, refs: uniq(ids).filter(id => known(S, id)), bullet, end: i === bits.length - 1 }); else if (ids.length && lines.length) lines[lines.length - 1].refs = uniq(lines[lines.length - 1].refs.concat(ids.filter(id => known(S, id)))); });
    }
    return lines;
  }
  function markOf(S, D, refs) { const L = arr(refs).map(id => (D.nodes[id] ? D.nodes[id].status : D.claims[id] ? D.claims[id].status : sourceBy(S, id) ? 'supported' : S.sums.some(k => k.id === id) ? 'verified' : '')).filter(Boolean); return L.length ? L.sort((a, b) => RANK[a] - RANK[b])[0] : ''; } // a line is as sure as the weakest thing it rests on
  const plainOf = lines => { const out = []; for (const k of PARTS) { const L = lines.filter(l => l.part === k); if (!L.length) continue; let t = ''; for (const l of L) t += l.bullet ? `${t && !t.endsWith('\n') ? '\n' : ''}- ${l.text}\n` : l.text + (l.end ? '\n' : ' '); out.push(t.trim()); } return out.join('\n\n'); };
  const bare = u => String(u || '').replace(REF, '').replace(/^\s*#+\s*(answer|points|do|choices)\s*/gim, '');
  function take(S, raw) { const r = String(raw || '').trim(), text = S.scope.form === 'text' ? r.replace(/^\s*#+\s*answer\s*\n?/i, '').trim() : '', lines = S.scope.form === 'text' ? [] : cutUp(r, S); return { raw: r, lines, text: text || plainOf(lines) }; }

  // ---------- every fault that can be found without asking anybody ----------
  function pool(S, D) { const s = S.scope; return numbers([s.q, s.source, s.goal, s.today, ...s.ends.map(e => e.text + ' ' + (e.done || '')), ...s.asks.flatMap(y => [y.q, ...y.opts]), ...s.facts.map(g => g.text), ...s.added.map(g => g.text), ...(s.event ? [s.event.name, clockIn(s.event.start, s.zone)] : []), ...S.claims.flatMap(c => [c.text, c.was || '']), ...S.reviews.map(y => y.why + ' ' + y.better), ...S.sources.flatMap(y => [y.title, y.extract, y.states, y.published]), ...active(S).flatMap(n => [n.text, (D.nodes[n.id] || {}).result, (D.nodes[n.id] || {}).reason, ...ENT.map(e => { const p = subsOf(S, n)[e]; return p && !p.missing ? [p.result, p.expr, p.why, p.against, p.breaks, p.other, p.cost, p.pick, p.p, p.lo, p.hi, ...arr(p.limits), ...arr(p.claims).map(c => c.say), ...arr(p.assumes), ...arr(p.sums).map(k => `${k.label} ${k.expr}`), ...arr(p.cases).map(c => c.result + ' ' + c.expr)].join(' ') : ''; })])].join(' \n ')).concat(Object.values(D.nodes).flatMap(x => Object.values(x.vals).filter(v => v && v.t === 'n').map(v => v.v).concat(x.range || [])), S.sums.flatMap(k => (k.many ? Object.values(k.many) : k.out && k.out.t === 'n' ? [k.out.v] : [])), [...new Set(String(clockIn(new Date(S.run.at).toISOString(), s.zone)).match(/\d+/g) || [])].map(Number)); }
  function faults(S, D, a, audit) { // a: {text, lines}, audit: what the checker said
    const s = S.scope, F = [], o = audit || {}, res = { ends: {}, loose: [], sure: [], strange: [], faults: F };
    if (audit) { for (const e of ends(s)) { const y = arr(o.ends).find(z => String((z && z.id) || '').toLowerCase() === e.id), at = y && y.ok !== false ? locate(a.text, y.quote) : null; res.ends[e.id] = at ? a.text.slice(at[0], at[1]) : ''; if (!res.ends[e.id]) F.push(`not covered: ${e.text}`); } const real = L => arr(L).filter(y => y && locate(a.text, y.quote)).slice(0, 4).map(y => ({ quote: str(y.quote, 260), why: str(y.why, 200) })); res.loose = real(o.loose); res.sure = real(o.sure); F.push(...res.loose.map(y => `nothing listed supports this: "${y.quote}"${y.why ? ` (${y.why})` : ''}`), ...res.sure.map(y => `worded more surely than it is: "${y.quote}"${y.why ? ` (${y.why})` : ''}`)); }
    const crowd = a.text.split(/(?<=[.!?।])\s+|\n/).filter(t => PANEL.test(t)).slice(0, 2); F.push(...crowd.map(t => `it speaks about the thinkers instead of the matter: "${str(t, 120)}"`));
    if (s.form !== 'text') {
      const bareL = a.lines.filter(l => !l.refs.length && l.part !== 'choices' && (numbers(l.text).some(n => n > 12) || l.text.length > 60)); if (bareL.length > Math.max(1, a.lines.length / 3)) F.push(`these lines carry no mark of what they rest on: ${bareL.slice(0, 3).map(l => `"${l.text.slice(0, 70)}"`).join('; ')}`);
      for (const n of active(S)) { const x = D.nodes[n.id]; if (!x || !x.forks.length || !n.ends.length || above(S, [n.id]).some(u => u !== n && u.ends.some(e => n.ends.includes(e)))) continue; const V = uniq(Object.values(x.vals).filter(v => v && v.t === 'n').map(v => v.v)), miss = V.filter(v => !numbers(a.text).some(k => agree(Math.abs(k), Math.abs(v)))); if (miss.length) F.push(`${n.id} has a different result for every answer to the open question, but ${miss.map(show).join(', ')} is missing in the answer`); }
      for (const n of active(S).filter(y => y.kind === 'forecast')) { const x = D.nodes[n.id], r = x && x.range; if (!r || r[0] === r[1]) continue; const mid = (r[0] + r[1]) / 2; if (numbers(a.text).some(k => near(k, mid, 0.002)) && !arr(x.points).some(p => p.p != null && near(p.p, mid, 0.002))) F.push(`${show(mid)}% is only the middle of a range of opinions and must not be given as if it had been measured`); }
    }
    const P = pool(S, D); res.strange = uniq(numbers(a.text).filter(n => !(Number.isInteger(n) && Math.abs(n) <= 12) && !backedNumber(n, P) && !workings(a.text).some(w => near(w.got, n)))).slice(0, 5); F.push(...res.strange.map(n => `the number ${show(n)} stands nowhere in the work`));
    for (const w of workings(a.text)) if (!exact(w.said, w.got, w.approx)) F.push(`${w.expr} is ${show(w.got)}, not ${show(w.said)}`); F.push(...s.limits.map(m => limitFail(m, a.text)).filter(Boolean).map(t => 'limit broken: ' + t)); return res;
  }
  for (const T of [LABEL, READY]) Object.setPrototypeOf(T, null);
  return { LABEL, label, sumLine, finding, cutUp, markOf, plainOf, bare, take, faults, PARTS };
});
