/* Chaar-entity harness, v2.1: the small tools. Everything that can be decided by counting, calculating or comparing is decided here, never by a model. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Mool = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const WEIGHT = { quick: 1, default: 20, complex: 40 }, OUT = 5, SEARCH = 100000; // relative price of a token per tier; an output token costs five input tokens
  // ---------- small tools ----------
  const FILLER = new Set(('mein main hai hain aur the and for with this that par liye tak lagbhag kul yeh woh wala wali hoga hogi are was were from ko ka ki ke se ho hu hoon kya kaise kitna kitne kitni ya to bhi nahi jo wo ye kar karna karo raha rahe rahi mujhe hum hame '
    + 'humein mera meri mere apna apni iska uska isse usse koi kuch sab how what why can does please you your his her its not but has have had will would should could into than then them they there their when which who where').split(' '));
  const str = (v, n) => (v == null ? '' : String(v)).replace(/\s+/g, ' ').trim().slice(0, n || 600);
  const arr = v => (Array.isArray(v) ? v : []);
  const est = s => { let a = 0, o = 0; for (const c of String(s || '')) c.codePointAt(0) < 128 ? a++ : o++; return Math.ceil(a / 3.8 + o / 1.6); };
  const show = n => (+(+n).toFixed(2)).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  const money = (n, cur) => (n < 0 ? '-' : '') + (cur || '₹') + Math.abs(+(+n).toFixed(2)).toLocaleString('en-IN', { minimumFractionDigits: Number.isInteger(+(+n).toFixed(2)) ? 0 : 2, maximumFractionDigits: 2 });
  const cost = (tier, i, o) => WEIGHT[tier] * (i + OUT * o);
  const norm = s => String(s || '').toLowerCase().replace(/[“”"'‘’`*_]/g, '').replace(/\s+/g, ' ').trim();
  const has = (hay, needle) => { const n = norm(needle); return n.length > 2 && norm(hay).includes(n); };
  const cleanUrl = u => { try { const y = new URL(u); return /^https?:$/.test(y.protocol) ? y.hostname.replace(/^www\./, '') + y.pathname.replace(/\/+$/, '') : ''; } catch (e) { return ''; } };
  const NONE = /^\W*(unknown|pata nahi|not sure|don'?t know|n\/?a|cannot say|can'?t say)\b/i;

  // ---------- reading replies ----------
  function mend(s) { // raw newlines inside strings, trailing commas
    let out = '', inStr = false, esc = false;
    for (const ch of s) {
      if (inStr) {
        if (esc) { out += ch; esc = false; } else if (ch === '\\') { out += ch; esc = true; } else if (ch === '"') { out += ch; inStr = false; }
        else if (ch === '\n') out += '\\n'; else if (ch === '\t') out += '\\t'; else if (ch !== '\r') out += ch;
      } else { if (ch === '"') inStr = true; if (ch === '}' || ch === ']') out = out.replace(/,\s*$/, ''); out += ch; }
    }
    return out;
  }
  const tryJSON = s => { for (const f of [y => y, mend]) { try { const v = JSON.parse(f(s)); if (v && typeof v === 'object' && !Array.isArray(v)) return v; } catch (e) { /* next */ } } return null; };
  function programs(t) { // ```js d3 ... ``` blocks: taken out before the JSON is read
    const found = {}, rest = String(t || '').replace(/```(?:js|javascript)\s+(d\d+)[^\n]*\n([\s\S]*?)```/gi, (m, id, code) => { found[id.toLowerCase()] = code.trim().slice(0, 4000); return '\n'; });
    return { found, rest };
  }
  function parseJSON(t) {
    t = String(t || '').trim();
    const tries = [t], fence = t.match(/```(?:json)?\s*([\s\S]*?)```/i); if (fence) tries.unshift(fence[1]);
    const i = t.indexOf('{'), j = t.lastIndexOf('}'); if (i >= 0 && j > i) tries.push(t.slice(i, j + 1));
    for (const s of tries) { const v = tryJSON(s); if (v) return v; }
    return null;
  }
  function objects(t) { // every complete {"id": ...} in a reply that was cut short: what was finished is not thrown away
    const out = [], s = String(t || '');
    for (let i = 0; i < s.length; i++) {
      if (s[i] !== '{') continue;
      let n = 0, str1 = false, esc = false, j = i;
      for (; j < s.length; j++) { const c = s[j]; if (str1) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') str1 = false; } else if (c === '"') str1 = true; else if (c === '{') n++; else if (c === '}' && !--n) break; }
      if (j >= s.length) continue;
      const o = tryJSON(s.slice(i, j + 1)); if (o && o.id != null) { out.push(o); i = j; }
    }
    return out;
  }
  const rows = (t, key) => { const o = parseJSON(t); return o && Array.isArray(o[key]) ? o[key].filter(y => y && typeof y === 'object') : objects(t); };

  // ---------- numbers and arithmetic: done by code, never by a model ----------
  const COUNTS = /count\(\s*(["'])(.+?)\1\s*,\s*(["'])([\s\S]*?)\3\s*\)/gi;
  function calc(src) {
    let s = String(src == null ? '' : src).replace(COUNTS, (m, a, y, b, t) => '(' + (t.toLowerCase().split(y.toLowerCase()).length - 1) + ')');
    s = s.replace(/[×✕]/g, '*').replace(/([\d)]\s*)x(?=\s*[\d(])/gi, '$1*').replace(/÷/g, '/').replace(/[−–]/g, '-').replace(/\*\*/g, '^').replace(/₹|\$|€|£|Rs\.?/gi, '').replace(/=.*$/, '');
    s = s.replace(/days\(\s*["']?(\d{4}-\d{2}-\d{2})["']?\s*,\s*["']?(\d{4}-\d{2}-\d{2})["']?\s*\)/gi, (m, a, b) => '(' + Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5) + ')');
    let p = 0, depth = 0;
    const F = { sqrt: Math.sqrt, abs: Math.abs, floor: Math.floor, ceil: Math.ceil, min: Math.min, max: Math.max, ln: Math.log, log: Math.log10, exp: Math.exp, pow: Math.pow,
      round: (y, n) => { const k = Math.pow(10, n || 0); return Math.round(y * k) / k; }, sum: (...a) => a.reduce((y, z) => y + z, 0), avg: (...a) => a.reduce((y, z) => y + z, 0) / a.length };
    const ws = () => { while (/\s/.test(s[p] || '')) p++; }, peek = () => { ws(); return s[p]; };
    function atom() {
      const c = peek();
      if (c === '(') { p++; const v = add(); if (peek() !== ')') throw Error('bracket'); p++; return pct(v); }
      const rest = s.slice(p), num = rest.match(depth ? /^(\d+(\.\d+)?|\.\d+)(e[+-]?\d+)?/i : /^(\d{1,3}(,\d{2,3})+(?!\d)(\.\d+)?|\d+(\.\d+)?|\.\d+)(e[+-]?\d+)?/i);
      if (num) { p += num[0].length; return pct(parseFloat(num[0].replace(/,/g, ''))); }
      const id = rest.match(/^[a-z]+/i);
      if (id) {
        const n = id[0].toLowerCase(); p += id[0].length; if (n === 'pi') return Math.PI;
        if (F[n] && peek() === '(') { p++; depth++; const a = [add()]; while (peek() === ',') { p++; a.push(add()); } if (peek() !== ')') throw Error('bracket'); p++; depth--; return pct(F[n](...a)); }
      }
      throw Error('unreadable');
    }
    function pct(v) { if (peek() === '%') { const z = s.slice(p + 1).trim()[0]; if (!z || !/[\d(a-z]/i.test(z)) { p++; return v / 100; } } return v; }
    function pow() { const b = atom(); if (peek() === '^') { p++; return Math.pow(b, un()); } return b; }
    function un() { const c = peek(); if (c === '-') { p++; return -un(); } if (c === '+') { p++; return un(); } return pow(); }
    function mul() { let v = un(); for (;;) { const c = peek(); if (c === '*') { p++; v *= un(); } else if (c === '/') { p++; v /= un(); } else if (c === '%') { p++; v %= un(); } else return v; } }
    function add() { let v = mul(); for (;;) { const c = peek(); if (c === '+') { p++; v += mul(); } else if (c === '-') { p++; v -= mul(); } else return v; } }
    try { if (!s.trim() || s.length > 500) return null; const v = add(); ws(); return p >= s.length && Number.isFinite(v) ? v : null; } catch (e) { return null; }
  }
  const decimals = v => { const m = String(v).match(/\.(\d+)/); return m ? m[1].length : 0; };
  const near = (a, b, rel) => Math.abs(a - b) <= Math.max(Math.abs(b) * (rel == null ? 0.005 : rel), 0.5 * Math.pow(10, -Math.min(decimals(a), decimals(b))) + 1e-9);
  const exact = (v, got, approx) => Math.abs(v - got) <= 0.5 * Math.pow(10, -decimals(v)) + 1e-9 || (approx && Math.abs(v - got) <= 0.03 * Math.abs(got));
  const APPROX = /~|≈|lagbhag|kareeb|karib|taqreeban|about|approx|around|roughly|लगभग|करीब/i;
  const agree = (a, b, text) => { // two separate workings: whole numbers must be equal, rounding is forgiven
    if (APPROX.test(text || '')) return Math.abs(a - b) <= 0.03 * Math.max(Math.abs(a), Math.abs(b));
    if (Number.isInteger(a) && Number.isInteger(b)) return Math.abs(a - b) <= (Math.abs(b) < 1e5 ? 0 : 0.0005 * Math.abs(b));
    return near(a, b, 0.005);
  };
  function numbers(t) {
    const out = [];
    String(t || '').replace(/\[?\b[de]\d+\b\]?/gi, ' ').replace(/^\s*\d{1,2}[.)]\s/gm, ' ').replace(/(?<![\w.])\d{1,3}(?:,\d{2,3})+(?:\.\d+)?|(?<![\w.])\d+(?:\.\d+)?/g, m => { out.push(parseFloat(m.replace(/,/g, ''))); return m; });
    return out;
  }
  const SCALE = [1, 100, 0.01, 1e3, 1e-3, 1e5, 1e-5, 1e6, 1e-6, 1e7, 1e-7];
  const backedNumber = (n, pool) => pool.some(m => near(n, m, 0.004) || SCALE.some(k => k !== 1 && Math.abs(n - m * k) <= 0.006 * Math.abs(n)));

  // a value that two workings can be compared on: a number, a date, yes/no, or one short name
  const YES = /^(yes|haan?|true|हाँ|हां)$/i, NO = /^(no|nahi|nahin|false|नहीं)$/i, ISO = /^\d{4}-\d{2}-\d{2}$/;
  function val(v) {
    if (v == null || v === '') return null;
    if (typeof v === 'boolean') return { t: 'b', v };
    if (typeof v === 'number') return Number.isFinite(v) ? { t: 'n', v } : null;
    if (typeof v !== 'string') return null;
    const s = v.trim().replace(/[.।]$/, ''); if (!s || NONE.test(s) || /^(null|none)$/i.test(s)) return null;
    if (ISO.test(s) && !isNaN(Date.parse(s))) return { t: 'd', v: s };
    if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2})?\s*(Z|[+-]\d{2}:?\d{2}|IST)?$/.test(s)) return { t: 'm', v: s.replace(' ', 'T').replace(/\s*IST$/, '+05:30') }; // a date with an hour is a moment
    if (YES.test(s)) return { t: 'b', v: true }; if (NO.test(s)) return { t: 'b', v: false };
    const one = s.match(/^(?:[₹$€£~≈]|Rs\.?|lagbhag|about)?\s*(-?\d[\d,]*(?:\.\d+)?)\s*(?:%|[\p{L}/°²³.]{0,12}(?:\s[\p{L}/]{1,12})?)$/u); if (one) return { t: 'n', v: parseFloat(one[1].replace(/,/g, '')) };
    return s.length <= 60 ? { t: 'c', v: norm(s) } : null;
  }
  const same = (a, b, text) => !!a && !!b && a.t === b.t && (a.t === 'n' ? agree(a.v, b.v, text) : a.t === 'm' ? a.v.slice(0, 16) === b.v.slice(0, 16) : a.v === b.v || (a.t === 'c' && Math.min(a.v.length, b.v.length) > 2 && (a.v.includes(b.v) || b.v.includes(a.v))));
  const say = v => (!v ? '' : v.t === 'n' ? show(v.v) : v.t === 'b' ? (v.v ? 'haan' : 'nahi') : v.t === 'm' ? v.v.slice(0, 16).replace('T', ' ') : v.v);
  function fill(expr, U) { // d1 in a formula stands for the result of step d1
    let ok = true;
    const s = String(expr || '').replace(/\bd(\d+)\b/gi, (m, n) => { const u = U['d' + n]; if (!u || u.t === 'c' || u.t === 'b' || u.t === 'm') { ok = false; return m; } return u.t === 'd' ? u.v : '(' + u.v + ')'; });
    return ok && s.trim() ? s : null;
  }
  function compute(expr, U) {
    const s = fill(expr, U || {}); if (s == null) return null;
    const on = s.match(/^\s*plusdays\(\s*["']?(\d{4}-\d{2}-\d{2})["']?\s*,([^,]+)\)\s*$/i);
    if (on) { const n = calc(on[2]); return n == null ? null : { t: 'd', v: new Date(Date.parse(on[1] + 'T00:00:00Z') + Math.round(n) * 864e5).toISOString().slice(0, 10) }; }
    const n = calc(s); return n == null ? null : { t: 'n', v: n };
  }
  const refs = e => [...String(e || '').matchAll(/\bd(\d+)\b/gi)].map(m => 'd' + m[1]);

  // ---------- finding words ----------
  function locate(text, quote) { // where the quoted words really stand, or null
    const t = String(quote || '').trim().replace(/^["'“‘]+|["'”’]+$/g, '').replace(/(\.{3}|…)$/, '').trim(); if (t.length < 2) return null;
    const i = text.indexOf(t); if (i >= 0) return [i, i + t.length];
    const rx = t.split(/[\s*_`]+/).filter(Boolean).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[\\s*_`]+');
    try { const m = new RegExp(rx, 'i').exec(text); return m ? [m.index, m.index + m[0].length] : null; } catch (e) { return null; }
  }
  const WORD = /[\p{L}\p{N}][\p{L}\p{N}\p{M}'’.-]*/gu;
  const bag = t => new Set(norm(t).split(/[^\p{L}\p{N}\p{M}]+/u).filter(w => w.length > 2 && !FILLER.has(w)));
  const like = (a, b) => { const y = bag(a), z = bag(b), n = [...y].filter(w => z.has(w)).length; return n / (y.size + z.size - n || 1); };
  function leftOver(text, quotes) { // words of the person that no endpoint, fact or limit picked up
    const mark = new Uint8Array(text.length), out = []; let run = [], end = 0;
    for (const t of quotes) { const at = locate(text, t); if (at) mark.fill(1, at[0], at[1]); }
    const flush = () => { if (run.filter(w => w[0].length > 2 && !FILLER.has(w[0].toLowerCase())).length >= 3) { const l = run[run.length - 1]; out.push(text.slice(run[0].index, l.index + l[0].length).replace(/\s+/g, ' ')); } run = []; };
    for (const w of text.matchAll(WORD)) { if (mark[w.index]) flush(); else { if (run.length && /[.!?\n।,;]/.test(text.slice(end, w.index))) flush(); run.push(w); } end = w.index + w[0].length; }
    flush(); return out.slice(0, 6);
  }

  // ---------- limits the person stated, counted by code ----------
  const COUNT = { ek: 1, one: 1, do: 2, two: 2, teen: 3, three: 3, char: 4, chaar: 4, four: 4, paanch: 5, panch: 5, five: 5, chhah: 6, six: 6, saat: 7, seven: 7, aath: 8, eight: 8, nau: 9, nine: 9, das: 10, ten: 10 };
  const items = t => String(t || '').split('\n').filter(l => /^\s*(?:[-*•–]|\d{1,2}[.)])\s+\S/.test(l));
  const words = t => (String(t || '').match(WORD) || []).length;
  function limitFail(m, answer) {
    const n = +m.n;
    if (m.type === 'items') { const k = items(answer).length; return k === n ? '' : `${n} points maange the, ${k} mile`; }
    if (m.type === 'max_words') { const k = words(answer); return k <= n ? '' : `${n} shabd ki limit thi, ${k} likhe`; }
    if (m.type === 'min_words') { const k = words(answer); return k >= n ? '' : `kam se kam ${n} shabd chahiye the, ${k} likhe`; }
    if (m.type === 'item_words') return items(answer).some(l => words(l.replace(/^\s*(?:[-*•–]|\d{1,2}[.)])\s+/, '')) > n) ? `har point ${n} shabd tak hona tha, ek lamba hai` : '';
    if (m.type === 'include') return has(answer, m.text) ? '' : `"${m.text}" hona chahiye tha, nahi mila`;
    if (m.type === 'avoid') return has(answer, m.text) ? `"${m.text}" nahi aana chahiye tha, par aaya` : '';
    return '';
  }
  const LIMIT = { items: m => `exactly ${m.n} list items`, max_words: m => `at most ${m.n} words`, min_words: m => `at least ${m.n} words`, item_words: m => `each list item at most ${m.n} words`, include: m => `use "${m.text}"`, avoid: m => `never use "${m.text}"` };

  function workings(text) { // every "2 kamre x 3 raat x ₹2,800 = ₹16,800" in a text: what it says and what it really comes to
    const out = [];
    String(text).replace(/^\s*(?:[-*•–]|\d{1,2}[.)])\s+/gm, '').replace(/([^=\n:;]*\d[^=\n:;]*)=\s*(?:lagbhag|about|approx\.?|~|≈)?\s*(?:₹|Rs\.?|\$|€|£)?\s*(\d[\d,]*(?:\.\d+)?)/gi, (m, lhs, rhs) => {
      const e = lhs.replace(/.*[,.]\s+(?=\S)/, '').replace(/([\d)%]\s*(?:[a-z]+\s*)?)\bx\b(?=\s*(?:₹|\$)?\s*[\d(])/gi, '$1*').replace(/[a-z₹$]+\s*\/\s*[a-z]+/gi, ' ').replace(/(\d)\s*\/\s*[a-z]+/gi, '$1 ').replace(/[\p{L}\p{M}]+\.?/gu, ' ').replace(/[₹$€£]/g, ' ').trim();
      if (!/\d[\d,.\s)%]*[-+*/×÷−–^]\s*[(\d]/.test(e)) return m;
      const got = calc(e); if (got != null) out.push({ expr: e.replace(/\s+/g, ' '), got, said: parseFloat(rhs.replace(/,/g, '')), approx: APPROX.test(m) }); return m;
    });
    return out;
  }


  // ---------- fingerprints, so that the same question is recognised again ----------
  function hash(s) { // FNV-1a, two lanes: 64 bits are plenty for a few thousand replies
    let a = 0x811c9dc5, b = 0x9dc5811c; s = String(s);
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ (c + i), 0x01000193); }
    return (a >>> 0).toString(36) + (b >>> 0).toString(36);
  }
  const stable = v => (Array.isArray(v) ? '[' + v.map(stable).join(',') + ']' : v && typeof v === 'object' ? '{' + Object.keys(v).sort().filter(k => v[k] !== undefined).map(k => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}' : JSON.stringify(v === undefined ? null : v));
  const clone = v => JSON.parse(JSON.stringify(v));

  // ---------- is a difference real, or could it be luck? ----------
  function signTest(win, loss) { // exact, two-sided: how often would a fair coin split the changed cases this unevenly
    const n = win + loss; if (!n) return 1;
    let p = 0, c = Math.pow(0.5, n); const k = Math.min(win, loss);
    for (let i = 0; i <= k; i++) { p += c; c = c * (n - i) / (i + 1); }
    return Math.min(1, 2 * p);
  }
  function wilson(ok, n) { // 95 % range of a share
    if (!n) return [0, 1]; const z = 1.96, p = ok / n, d = 1 + z * z / n, m = p + z * z / (2 * n), w = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n));
    return [Math.max(0, (m - w) / d), Math.min(1, (m + w) / d)];
  }
  const uniq = L => [...new Set(L)];
  const weight = o => new TextEncoder().encode(JSON.stringify(JSON.stringify(o))).length; // the room a record takes when it is kept as one text inside a document: quotes and Devanagari count for more than one
  const mid = L => { const a = L.slice().sort((y, z) => y - z), n = a.length; return n ? (n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2) : null; };


  // ---------- clocks: an instant always carries its zone ----------
  const isISO = t => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(String(t || '')) && !isNaN(Date.parse(t));
  function partsIn(ms, zone) { // the wall clock of a zone at an instant
    const f = new Intl.DateTimeFormat('en-GB', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }), o = {};
    for (const p of f.formatToParts(new Date(ms))) o[p.type] = +p.value || 0;
    return o;
  }
  function offsetOf(ms, zone) { const p = partsIn(ms, zone); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000; }
  function instant(text, zone) { // "2026-12-16 14:00" in a zone, or a full ISO time, as one instant in UTC; '' if no hour is given
    const t = String(text || '').trim(); if (/T.*(Z|[+-]\d{2}:?\d{2})$/.test(t)) return isNaN(Date.parse(t)) ? '' : new Date(t).toISOString();
    const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(t); if (!m) return '';
    const wall = Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5]); let at = wall; for (let i = 0; i < 2; i++) { try { at = wall - offsetOf(at, zone || 'UTC'); } catch (e) { return ''; } }
    return new Date(at).toISOString();
  }
  const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function clockIn(iso, zone, short) { // how an instant reads on the person's own clock
    const ms = Date.parse(iso); if (isNaN(ms)) return ''; let p; try { p = partsIn(ms, zone || 'UTC'); } catch (e) { p = partsIn(ms, 'UTC'); zone = 'UTC'; }
    const two = n => String(n).padStart(2, '0'), name = zone === 'Asia/Kolkata' || zone === 'Asia/Calcutta' ? 'IST' : zone || 'UTC'; return (short ? '' : `${p.day} ${MONTH[p.month - 1]} ${p.year}, `) + `${two(p.hour)}:${two(p.minute)} ${name}`;
  }
  const dayIn = (iso, zone) => { const ms = Date.parse(iso); if (isNaN(ms)) return ''; const p = partsIn(ms, zone || 'UTC'); return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`; };

  // ---------- words that belong to the record, never to a statement ----------
  const PANEL = /\bpanel(?:l?ists?)?\b|\brespondents?\b|\bthe (?:four|other three|others) (?:agree|say|think)\b|\b(?:one|two|three|four|[1-4])(?: out)? of (?:the )?(?:four|4|them) (?:answers?|panell?ists?|respondents?|says?|said|agree\w*|think|thought|chose|choose|pick\w*|vot\w+|abstain\w*|believe\w*|state\w*|gave|predict\w*|expect\w*|favou?r\w*)\b|\b[1-4]\/4 (?:answers?|panell?ists?|respondents?|says?|said|agree\w*|think|thought|chose|choose|pick\w*|vot\w+|abstain\w*|believe\w*|state\w*|gave|predict\w*|expect\w*|favou?r\w*)\b|\b(?:center|left|right|deep)(?:,| and| aur| says?| said| ne| ke mutabik)\b.*\b(?:agree|says?|said|kaha|maan[ae]|sehmat|answered)\b|\b(?:chaaron|charon|teenon|teeno|dono|sabhi|teen|do|ek) (?:entit\w+|ne|log)\b.*\b(?:kaha|maan[ae]|sehmat|bataya)\b|\b(?:answer|person|option) [A-D]\b|\b[A-D] (?:says?|said|answered|claims?|ne kaha)\b|\b(?:only|just) one (?:answer|person|of them)\b/i;
  const LEAD = /^(?:(?:all|both|most|nearly all)(?: (?:of them|four|three|panell?ists?|answers?|of the (?:panel|four)))*|(?:one|two|three|four|[1-4])(?: out)? of (?:the )?(?:four|4|them)(?: panell?ists?)?|the panel|everyone|everybody|chaaron(?: ne)?|charon(?: ne)?|sab(?:hi)?(?: ne)?|teeno(?:n)?(?: ne)?|according to (?:[A-D](?:, | and |, and )?)+|(?:[A-D](?:, | and | aur |, and )?){1,4})\s*,?\s*(?:agreed?|says?|said|states?|think|thought|believed?|answered|kehte hain|maante hain|kaha|maana)\s*(?:that|ki)?\s*[:,]?\s*/i;
  function tidy(text) { // a statement says something about the world; who said it and how many is counted elsewhere
    const out = String(text || '').replace(/\s*\((?:(?:answers?|panell?ists?)\s*)?(?:[A-D](?:\s*(?:,|and|aur|&|\/)\s*)?)+\)/g, '').split(/(?<=[.!?।])\s+/).map(t => { const u = t.replace(LEAD, '').replace(/^according to (?:[A-D](?:, and |, | and | aur )?)+,?\s+/i, ''); return u !== t && u ? u[0].toUpperCase() + u.slice(1) : t; }).filter(t => /[\p{L}\p{N}]/u.test(t) && !PANEL.test(t));
    return out.join(' ').replace(/\s+/g, ' ').trim();
  }
  const ALL4 = ['Center', 'Left', 'Right', 'Deep'], AND = L => (L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1]);
    function crowd(L, total) { // the only place where a head count becomes words: it is made from the list of names itself
    const names = ALL4.filter(e => Array.isArray(L) && L.includes(e)), n = names.length, of = total || ALL4.length; if (!n) return 'none'; if (n === 4 && of === 4) return 'all four'; if (n === 1) return `only ${names[0]}`; return `${n} of ${of} (${AND(names)})`;
    }
  const canon = q => [...bag(q)].map(w => w.replace(/(?:ing|ed|es|s)$/, '')).filter(Boolean).sort().join(' '); // two searches with the same words in another order are one search

  return { money, isISO, partsIn, offsetOf, instant, clockIn, dayIn, tidy, PANEL, crowd, AND, canon, str, arr, est, show, norm, has, cleanUrl, NONE, parseJSON, objects, rows, programs, calc, decimals, near, exact, APPROX, agree, numbers, backedNumber, workings, val, same, say, fill, compute, refs, locate, WORD, bag, like, leftOver, items, words, limitFail, LIMIT, COUNT, hash, stable, clone, signTest, wilson, uniq, weight, mid, FILLER, cost, WEIGHT, OUT, SEARCH };
});
