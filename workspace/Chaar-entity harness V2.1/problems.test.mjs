// every family: the answer is worked out twice by different roads, the right answer is accepted, the usual wrong one is not, and a seed always gives the same question
import test from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; const S = createRequire(import.meta.url)('./site/problems.js');
for (const f of S.F) test(`${f.id}: 400 questions, two roads, one answer`, () => {
  const seen = new Set();
  for (let n = 0; n < 400; n++) { const p = S.make(f.id, 'practice', n), v = p.solve(), w = Array.isArray(v) ? v : [v]; assert.equal(w.length, 1, p.q); const got = String(w[0]), num = +got; seen.add(p.q);
    if (Number.isFinite(num) && got !== '') { const k = parseFloat(String(p.key).replace(/[₹,]/g, '')); assert.ok(Math.abs(k - num) < 0.011, `${p.q}\n key ${p.key} other road ${got}`); } else assert.equal(got, p.key, p.q);
    if (f.id === 'vakya') continue; assert.equal(S.grade(p, `Soch kar dekha, 3 raaste the.\nJAWAB: ${p.key}`), true, `${f.id} right refused: ${p.q} -> ${p.key}`); assert.equal(S.grade(p, 'JAWAB: pata nahi'), /pata nahi|tay nahi/.test(p.key)); }
  assert.ok(seen.size >= ({ farzi: 2, vakya: 8, ghan: 5, raftaar: 5, akshar: 10, ghadi: 40, daambadha: 40 }[f.id] || 60), `${f.id}: ${seen.size} different`); const a = S.make(f.id, 'trial', 7), b = S.make(f.id, 'trial', 7); assert.equal(a.q, b.q);
});
test('usual wrong answers are refused', () => {
  const W = { raftaar: p => { const m = p.q.match(/(\d+) km\/h/g).map(x => parseInt(x)); return (m[0] + m[1]) / 2; }, daambadha: () => 1, jaanch: p => p.q.match(/(\d+)% baar pakadti/)[1], bijli: p => { const u = +p.q.match(/(\d+) unit ka bill/)[1], r = [...p.q.matchAll(/₹(\d+) per unit/g)].pop()[1]; return u * r; } };
  for (const [id, w] of Object.entries(W)) for (let n = 0; n < 60; n++) { const p = S.make(id, 'practice', n); assert.equal(S.grade(p, 'JAWAB: ' + w(p)), false, `${id} ${p.q}`); }
  for (let n = 0; n < 60; n++) { const p = S.make('khaali', 'practice', n), one = String(p.key).split(', ')[0]; assert.equal(S.grade(p, 'JAWAB: ' + one), false, p.q); } const k = S.make('kram', 'practice', 3), L = k.key.split(', '); assert.equal(S.grade(k, 'JAWAB: ' + [L[1], L[0], ...L.slice(2)].join(', ')), false);
  for (let n = 0; n < 40; n++) { const p = S.make('farzi', 'practice', n); assert.equal(S.grade(p, 'JAWAB: 1905'), false); } const v = S.make('vakya', 'practice', 1), c = +v.key.match(/\d+/)[0], words = 'aaj baarish chhat dhoop ekdum fir ghar hawa idhar jaldi kabhi'.split(' '); assert.equal(S.grade(v, 'JAWAB: ' + words.slice(0, c).join(' ')), true); assert.equal(S.grade(v, 'JAWAB: ' + words.slice(0, c + 1).join(' ')), false); assert.equal(S.grade(v, 'JAWAB: ' + Array(c).fill('aam').join(' ')), false);
});
test('the three drawers never share a question, and every drawer has questions of every family', () => { const q = d => new Set(S.F.flatMap(f => Array.from({ length: 60 }, (_, n) => S.make(f.id, d, n).q))), a = q('practice'), b = q('trial'), c = q('exam'); assert.ok(![...a].some(x => b.has(x) || c.has(x)) && ![...b].some(x => c.has(x))); for (const f of S.F) for (const d of ['practice', 'trial', 'exam']) assert.ok(S.make(f.id, d, 0).q, f.id + d); });

test('versions: an announced squad is not the team that played, and a proposal is no contract', () => {
  let sure = 0, open = 0; for (let n = 0; n < 120; n++) {
    const p = S.make('gyarah', 'trial', n), likely = /sambhavit team: ([^.]+)\./.exec(p.q)[1]; if (/pata nahi/.test(p.key)) open++; else sure++; assert.equal(S.grade(p, 'JAWAB: ' + likely), false, p.q);
    const k = S.make('naukri', 'trial', n), asked = /maange/.test(k.q) && /ne (₹[\d,]+) maange/.exec(k.q)[1]; if (asked !== k.key) assert.equal(S.grade(k, 'JAWAB: ' + asked), false, k.q); if (!/tay nahi/.test(k.key)) assert.equal(S.grade(k, 'JAWAB: abhi tay nahi'), false, k.q);
  } assert.ok(sure > 50 && open > 20, `${sure} ${open}`);
});
