// runs a small program the way the page's worker does: nothing but plain JavaScript, one second
import vm from 'node:vm';
export const run = async code => { try { const v = vm.runInNewContext('(function () {\n' + code + '\n})()', Object.create(null), { timeout: 1000 }); return { ok: true, value: JSON.parse(JSON.stringify(v === undefined ? null : v)) }; } catch (e) { return { ok: false, error: String(e && e.message || e) }; } };
