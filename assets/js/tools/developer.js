import { h, calc, textTool, rows, need, copyBtn, makeFields, message, num } from '../ui.js';
const b64 = s => { const b = new TextEncoder().encode(s); let r = ''; for (const c of b) r += String.fromCharCode(c); return btoa(r); };
const unb64 = s => { try { const c = s.replace(/\s/g, '').replace(/-/g, '+').replace(/_/g, '/'); return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(c), x => x.charCodeAt(0))); } catch { throw new Error('That is not valid Base64 text.'); } };
const both = (enc, dec) => root => textTool(root, { fields: [{ id: 'm', label: 'Direction', type: 'select', options: ['Encode', 'Decode'] }], compute: (t, { m }) => t ? (m === 'Encode' ? enc(t) : dec(t)) : '' });
const rand = n => { const lim = Math.floor(2 ** 32 / n) * n, a = new Uint32Array(1); do crypto.getRandomValues(a); while (a[0] >= lim); return a[0] % n; };
const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
export function parseColor(s) {
  s = s.trim(); let m;
  if ((m = s.match(/^#?([\da-f]{3}|[\da-f]{6})$/i))) { const x = m[1].length === 3 ? [...m[1]].map(c => c + c).join('') : m[1]; return [0, 2, 4].map(i => parseInt(x.slice(i, i + 2), 16)); }
  if ((m = s.match(/^rgb\(?\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)\s*\)?$/i))) { const v = m.slice(1).map(Number); return v.every(x => x <= 255) ? v : null; }
  if ((m = s.match(/^hsl\(?\s*([\d.]+)(?:deg)?[,\s]+([\d.]+)%?[,\s]+([\d.]+)%?\s*\)?$/i))) { const [H, S, L] = m.slice(1).map(Number); if (S > 100 || L > 100) return null; const a = S / 100 * Math.min(L / 100, 1 - L / 100); return [0, 8, 4].map(n => { const k = (n + H / 30) % 12; return Math.round(255 * (L / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }); }
  return null;
}
export const toHex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
export const toHsl = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2; const H = !d ? 0 : M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return `hsl(${Math.round(H * 60) % 360}, ${Math.round(d ? d / (1 - Math.abs(2 * l - 1)) * 100 : 0)}%, ${Math.round(l * 100)}%)`; };

export const tools = {
  'json-formatter': root => textTool(root, { label: 'JSON', placeholder: '{"name": "Oryvianam"}', file: 'data.json', fields: [{ id: 'm', label: 'Output', type: 'select', options: [['2', 'Formatted, 2 spaces'], ['4', 'Formatted, 4 spaces'], ['0', 'Minified']] }],
    compute: (t, { m }) => { if (!t.trim()) return ''; try { return JSON.stringify(JSON.parse(t), null, Number(m)); } catch (e) { throw new Error('Not valid JSON: ' + e.message); } } }),
  base64: both(b64, unb64),
  'url-encoder': both(t => { try { return encodeURIComponent(t); } catch { throw new Error('That text has a broken character.'); } }, t => { try { return decodeURIComponent(t); } catch { throw new Error('That has a broken % sequence.'); } }),
  'html-entities': both(t => t.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`.replace('&#38;', '&amp;').replace('&#60;', '&lt;').replace('&#62;', '&gt;').replace('&#34;', '&quot;')), t => { const e = document.createElement('textarea'); e.innerHTML = t.replace(/</g, '&lt;'); return e.value; }),
  'password-generator': root => {
    const out = h('div', { class: 'result', 'aria-live': 'polite' });
    const sets = { a: 'abcdefghijkmnpqrstuvwxyz', b: 'ABCDEFGHJKLMNPQRSTUVWXYZ', c: '23456789', d: '!@#$%^&*-_=+?' };
    const run = () => {
      const v = f.values(), use = Object.keys(sets).filter(k => v[k]).map(k => sets[k]), n = v.n;
      if (!use.length || !(n >= 6 && n <= 128)) return out.replaceChildren(message('Choose a length from 6 to 128 and at least one kind of character.'));
      const all = use.join(''), ch = use.map(s => s[rand(s.length)]); while (ch.length < Math.floor(n)) ch.push(all[rand(all.length)]);
      for (let i = ch.length - 1; i > 0; i--) { const j = rand(i + 1); [ch[i], ch[j]] = [ch[j], ch[i]]; }
      const p = ch.join(''), bits = Math.floor(n) * Math.log2(all.length);
      out.replaceChildren(h('output', { class: 'code big' }, p), h('p', {}, `${bits < 50 ? 'Weak' : bits < 75 ? 'Good' : 'Strong'}, about ${Math.round(bits)} bits of randomness`), h('div', { class: 'actions' }, copyBtn(() => p), h('button', { type: 'button', class: 'btn primary', onclick: run }, 'New password')));
    };
    const f = makeFields([{ id: 'n', label: 'Length', type: 'number', min: 6, max: 128, value: 18 }, { id: 'a', label: 'Small letters', type: 'check', value: true }, { id: 'b', label: 'Capitals', type: 'check', value: true }, { id: 'c', label: 'Numbers', type: 'check', value: true }, { id: 'd', label: 'Symbols', type: 'check', value: true }], run);
    root.append(h('div', { class: 'split' }, f.box, out)); run();
  },
  'uuid-generator': root => {
    const box = h('textarea', { rows: 8, readonly: true, class: 'mono', 'aria-label': 'UUIDs' }); const make = () => { const n = Math.min(500, Math.max(1, Math.floor(f.values().n) || 1)); box.value = Array.from({ length: n }, () => crypto.randomUUID()).join('\n'); };
    const f = makeFields([{ id: 'n', label: 'How many (up to 500)', type: 'number', value: 5, min: 1, max: 500 }], make);
    root.append(f.box, box, h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn primary', onclick: make }, 'Generate'), copyBtn(() => box.value))); make();
  },
  'hash-generator': root => textTool(root, { fields: [{ id: 'm', label: 'Algorithm', type: 'select', value: 'SHA-256', options: ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'], hint: 'SHA-1 is only for checking old files, not for security' }],
    compute: async (t, { m }) => t ? [...new Uint8Array(await crypto.subtle.digest(m, new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('') : '' }),
  'timestamp-converter': root => calc(root, { fields: [{ id: 'x', label: 'Unix time or date', wide: true, value: String(Math.floor(Date.now() / 1000)), hint: 'Seconds, milliseconds, or a date like 2026-12-29 18:30' }],
    compute: ({ x }) => { x = x.trim(); if (!x) return null; const n = Number(x), d = /^-?\d+(\.\d+)?$/.test(x) ? new Date(Math.abs(n) >= 1e11 ? n : n * 1000) : new Date(x); need(!isNaN(d), 'That is not a date this browser can read.');
      return [['Your time', d.toLocaleString('en-IN', { dateStyle: 'full', timeStyle: 'medium' }), true], ['UTC', d.toISOString()], ['Unix seconds', Math.floor(d / 1000)], ['Milliseconds', +d]]; } }),
  'regex-tester': root => {
    // Runs in a worker so a runaway pattern can be stopped.
    const out = h('div', { class: 'result', 'aria-live': 'polite' }); let w, t;
    const src = URL.createObjectURL(new Blob(['onmessage=({data:{p,g,s}})=>{try{const r=new RegExp(p,g.includes("g")?g:g+"g"),m=[];for(const x of s.matchAll(r)){m.push([x.index,x[0],x.slice(1).map(v=>v??null)]);if(m.length>=500||!g.includes("g"))break}postMessage({m})}catch(e){postMessage({e:e.message})}}'], { type: 'text/javascript' }));
    const run = ({ p, g, s }) => {
      w?.terminate(); clearTimeout(t); if (!p || !s) return out.replaceChildren(h('p', { class: 'empty' }, 'Enter a pattern and some text.'));
      w = new Worker(src); t = setTimeout(() => { w.terminate(); out.replaceChildren(message('Stopped: this pattern takes too long on that text.')); }, 1500);
      w.onmessage = ({ data }) => { clearTimeout(t); w.terminate(); if (data.e) return out.replaceChildren(message(data.e)); let at = 0; const bits = [];
        for (const [i, x] of data.m) { bits.push(s.slice(at, i), h('mark', {}, x || '|')); at = i + x.length; } bits.push(s.slice(at));
        const groups = data.m.filter(x => x[2].length).slice(0, 50);
        out.replaceChildren(h('p', {}, `${data.m.length}${data.m.length === 500 ? '+' : ''} match${data.m.length === 1 ? '' : 'es'}`), h('pre', { class: 'code' }, bits), groups.length ? rows(groups.map((x, i) => [`Match ${i + 1} groups`, x[2].map(v => v ?? '(none)').join(' | ')])) : ''); };
      w.postMessage({ p, g, s });
    };
    const f = makeFields([{ id: 'p', label: 'Pattern', value: '(\\w+)@(\\w+\\.\\w+)' }, { id: 'g', label: 'Flags', value: 'gi' }, { id: 's', label: 'Test text', type: 'textarea', rows: 6, value: 'Write to hello@example.com or team@example.org' }], run);
    root.append(f.box, out); run(f.values());
  },
  'jwt-decoder': root => calc(root, { fields: [{ id: 't', label: 'Token', type: 'textarea', rows: 8 }], empty: 'Paste a token. It stays in your browser.',
    compute: ({ t }) => { t = t.trim(); if (!t) return null; const p = t.split('.'); need(p.length === 3, 'A signed JWT has three parts separated by dots.'); let a; try { a = p.slice(0, 2).map(x => JSON.parse(unb64(x))); } catch { throw new Error('The token could not be decoded.'); }
      const exp = a[1]?.exp; return h('div', {}, h('h3', {}, 'Header'), h('pre', { class: 'code' }, JSON.stringify(a[0], null, 2)), h('h3', {}, 'Payload'), h('pre', { class: 'code' }, JSON.stringify(a[1], null, 2)), Number.isFinite(exp) ? h('p', {}, `${exp * 1000 < Date.now() ? 'Expired' : 'Expires'} ${new Date(exp * 1000).toLocaleString('en-IN')}`) : '', h('p', { class: 'fine' }, 'This reads the token. It does not check the signature.')); } }),
  'color-converter': root => { const f = calc(root, { fields: [{ id: 'x', label: 'Colour code', value: '#4B2391', hint: 'HEX, rgb(…) or hsl(…)' }, { id: 'p', label: 'Or pick one', type: 'color', value: '#4b2391' }],
    compute: ({ x }) => { if (!x.trim()) return null; const c = parseColor(x); need(c, 'Try a format like #4B2391, rgb(75, 35, 145) or hsl(262, 61%, 35%).'); const l = lum(c), hex = toHex(c), sw = h('div', { class: 'swatch' }); sw.style.background = hex;
      return h('div', {}, sw, rows([['HEX', hex.toUpperCase(), true], ['RGB', `rgb(${c.join(', ')})`], ['HSL', toHsl(c)], ['Contrast with white', num(1.05 / (l + .05), 2) + ' : 1'], ['Contrast with black', num((l + .05) / .05, 2) + ' : 1']])); } });
    f.inputs.p.addEventListener('input', () => { f.inputs.x.value = f.inputs.p.value; f.changed(); }); },
};
