import { h, calc, rows, num, need, makeFields, message } from '../ui.js';
const ok = (...v) => v.every(Number.isFinite);
/** Editable table of rows with a live summary. */
function sheet(root, { cols, start, compute, add }) {
  const body = h('div', { class: 'sheet' }), out = h('div', { class: 'result', 'aria-live': 'polite' });
  const run = () => {
    const data = [...body.children].map(r => [...r.querySelectorAll('input')].map((i, n) => cols[n].num ? (i.value.trim() === '' ? NaN : Number(i.value)) : i.value));
    try { const r = compute(data); out.replaceChildren(r ? rows(r) : h('p', { class: 'empty' }, 'Fill in at least one row.')); } catch (e) { out.replaceChildren(message(e.message)); }
  };
  const line = (vals = []) => { const r = h('div', { class: 'sheet-row' }, cols.map((c, i) => h('input', { type: c.num ? 'number' : 'text', step: 'any', min: c.num ? 0 : null, 'aria-label': c.name, placeholder: c.name, value: vals[i], oninput: run })), h('button', { type: 'button', 'aria-label': 'Remove row', onclick: () => { r.remove(); run(); } }, '✕')); return r; };
  body.append(...start.map(line));
  root.append(h('div', { class: 'split' }, h('div', {}, body, h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn quiet', onclick: () => { body.append(line()); body.lastChild.querySelector('input').focus(); } }, add))), out)); run();
}
const PASSAGES = [
  'The string lights came on one by one above the courtyard, and for a moment nobody spoke. Someone had left a chair by the gate, and the evening settled around it as if it had been waiting for a guest.',
  'A good notebook does not need to be tidy. It needs to be close at hand when a thought arrives, because most ideas are quiet and leave quickly if nobody writes them down.',
  'The early train to Kanpur was already full when the tea seller stepped aboard. He moved through the carriage with practised care, pouring small cups without spilling a drop.',
];
const ROM = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
export const toRoman = n => ROM.reduce((s, [v, r]) => { while (n >= v) { s += r; n -= v; } return s; }, '');
export const fromRoman = s => { let n = 0, i = 0; for (const [v, r] of ROM) while (s.startsWith(r, i)) { n += v; i += r.length; } return toRoman(n) === s && n ? n : null; };

export const tools = {
  'cgpa-to-percentage': root => calc(root, {
    fields: [{ id: 'c', label: 'CGPA (out of 10)', type: 'number', min: 0, max: 10 }, { id: 'f', label: 'Multiply by', type: 'number', value: 9.5, hint: '9.5 is the CBSE factor. Many universities use another, so check yours.' }],
    compute: ({ c, f }) => { if (!ok(c, f)) return null; need(c >= 0 && c <= 10, 'CGPA should be between 0 and 10.'); need(f > 0 && f <= 10, 'The factor should be between 0 and 10.'); return [['Percentage', num(c * f, 2) + '%', true]]; } }),
  'gpa-calculator': root => sheet(root, { cols: [{ name: 'Subject' }, { name: 'Credits', num: 1 }, { name: 'Grade point', num: 1 }], start: [['Subject 1', 4, 8], ['Subject 2', 3, 9], ['Subject 3', 3]], add: 'Add subject',
    compute: d => { const r = d.filter(x => ok(x[1], x[2])); const c = r.reduce((s, x) => s + x[1], 0); if (!r.length) return null; need(r.every(x => x[1] >= 0 && x[2] >= 0) && c > 0, 'Credits and grade points must be positive.'); return [['GPA', num(r.reduce((s, x) => s + x[1] * x[2], 0) / c, 2), true], ['Credits counted', num(c)], ['Subjects', r.length]]; } }),
  'marks-percentage': root => sheet(root, { cols: [{ name: 'Subject' }, { name: 'Marks', num: 1 }, { name: 'Out of', num: 1 }], start: [['Hindi', undefined, 100], ['English', undefined, 100], ['Maths', undefined, 100], ['Science', undefined, 100], ['Social science', undefined, 100]], add: 'Add subject',
    compute: d => { const r = d.filter(x => ok(x[1], x[2])); if (!r.length) return null; need(r.every(x => x[1] >= 0 && x[2] > 0 && x[1] <= x[2]), 'Marks cannot be higher than the maximum.'); const a = r.reduce((s, x) => s + x[1], 0), b = r.reduce((s, x) => s + x[2], 0); const top = r.reduce((p, x) => x[1] / x[2] > p[1] / p[2] ? x : p); return [['Percentage', num(a / b * 100, 2) + '%', true], ['Total', `${num(a)} / ${num(b)}`], ['Best subject', top[0] || 'Unnamed']]; } }),
  'attendance-calculator': root => calc(root, {
    fields: [{ id: 'a', label: 'Classes attended', type: 'number', min: 0 }, { id: 't', label: 'Classes held', type: 'number', min: 0 }, { id: 'r', label: 'Required (%)', type: 'number', value: 75, min: 1, max: 99 }],
    compute: ({ a, t, r }) => {
      if (!ok(a, t, r)) return null; need([a, t].every(Number.isInteger) && a >= 0 && t > 0 && a <= t, 'Attended classes cannot be more than classes held.'); need(r > 0 && r < 100, 'Required attendance should be between 1 and 99.');
      const now = a * 100 / t, met = a * 100 >= r * t;
      return [['Attendance now', num(now, 2) + '%', true], met ? ['You can miss', `${Math.max(0, Math.floor(a * 100 / r + 1e-9) - t)} more in a row`] : ['Attend the next', `${Math.ceil((r * t - 100 * a) / (100 - r) - 1e-9)} without a miss`]];
    } }),
  'study-timer': root => {
    let mode = 'Focus', left = 0, end = 0, tick = null, done = 0, ctx = null; const title = document.title;
    const face = h('div', { class: 'timer-face', role: 'timer' }), state = h('p', { class: 'timer-state', 'aria-live': 'polite' });
    const f = makeFields([{ id: 'w', label: 'Focus (minutes)', type: 'number', min: 1, max: 180, value: 25 }, { id: 'b', label: 'Break (minutes)', type: 'number', min: 1, max: 60, value: 5 }], () => { if (!tick) reset(); });
    const mins = () => Math.min(180, Math.max(1, f.values()[mode === 'Focus' ? 'w' : 'b'] || 1));
    const draw = () => { const s = Math.max(0, Math.ceil(left / 1000)), t = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; face.textContent = t; document.title = tick ? `${t} ${mode}` : title; };
    const say = () => { state.textContent = `${mode}${done ? `, ${done} finished` : ''}`; };
    const halt = () => { clearInterval(tick); tick = null; go.textContent = 'Start'; };
    const reset = () => { halt(); left = mins() * 6e4; draw(); say(); };
    const beep = () => { if (!ctx) return; [0, .3, .6].forEach(d => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 660; g.gain.setValueAtTime(.2, ctx.currentTime + d); g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + d + .25); o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + d); o.stop(ctx.currentTime + d + .25); }); };
    const start = () => { end = Date.now() + left; go.textContent = 'Pause'; tick = setInterval(() => { left = end - Date.now(); if (left <= 0) { beep(); if (mode === 'Focus') done++; mode = mode === 'Focus' ? 'Break' : 'Focus'; left = mins() * 6e4; end = Date.now() + left; say(); } draw(); }, 250); draw(); };
    const go = h('button', { type: 'button', class: 'btn primary', onclick: () => { try { ctx ||= new AudioContext(); } catch {} tick ? (halt(), draw()) : start(); } }, 'Start');
    root.append(h('div', { class: 'timer' }, state, face, h('div', { class: 'actions' }, go, h('button', { type: 'button', class: 'btn quiet', onclick: () => { mode = 'Focus'; reset(); } }, 'Reset'))), f.box); reset(); addEventListener('pagehide', () => { halt(); draw(); });
  },
  'typing-test': root => {
    let text, from, timer, n = -1; const show = h('p', { class: 'typing' }), out = h('div', { class: 'result', 'aria-live': 'polite' });
    const box = h('textarea', { rows: 4, 'aria-label': 'Type the passage here', placeholder: 'Start typing. The clock starts with you.', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false', onpaste: e => e.preventDefault() });
    const stats = () => { const a = [...box.value], good = a.filter((c, i) => c === text[i]).length, m = Math.max((Date.now() - from) / 6e4, 1 / 600); return [['Speed', `${Math.round(good / 5 / m)} wpm`, true], ['Accuracy', a.length ? `${Math.round(good / a.length * 100)}%` : '–'], ['Time', `${Math.round(m * 60)} s`]]; };
    const draw = () => { const v = box.value; show.replaceChildren(...[...text].map((c, i) => h('span', { class: i < v.length ? (v[i] === c ? 'good' : 'bad') : i === v.length ? 'next' : null }, c))); };
    const reset = () => { clearInterval(timer); timer = null; from = 0; n = (n + 1) % PASSAGES.length; text = PASSAGES[n]; box.value = ''; box.disabled = false; draw(); out.replaceChildren(h('p', { class: 'empty' }, 'Your speed and accuracy appear here.')); };
    box.addEventListener('input', () => { if (!from) { from = Date.now(); timer = setInterval(() => out.replaceChildren(rows(stats())), 1000); } draw(); if (box.value.length >= text.length) { clearInterval(timer); box.disabled = true; out.replaceChildren(rows(stats())); } });
    root.append(show, box, h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn quiet', onclick: () => { reset(); box.focus(); } }, 'New passage')), out); reset();
  },
  'multiplication-table': root => { calc(root, { fields: [{ id: 'n', label: 'Table of', type: 'number', value: 7 }, { id: 'm', label: 'Up to', type: 'number', value: 10, min: 1, max: 100 }],
    compute: ({ n, m }) => { if (!ok(n, m)) return null; need(Number.isInteger(m) && m > 0 && m <= 100, 'Choose a length from 1 to 100.'); return h('ol', { class: 'times' }, Array.from({ length: m }, (_, i) => h('li', {}, `${n} × ${i + 1} = `, h('strong', {}, String(Number((n * (i + 1)).toPrecision(12))))))); } });
    root.append(h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn quiet', onclick: () => print() }, 'Print'))); },
  'roman-numerals': root => calc(root, { fields: [{ id: 'x', label: 'Number or numeral', placeholder: '2026 or MMXXVI', wide: true }], empty: 'Type a number from 1 to 3999, or a Roman numeral.',
    compute: ({ x }) => { x = x.trim().toUpperCase(); if (!x) return null; if (/^\d+$/.test(x)) { const n = Number(x); need(n >= 1 && n <= 3999, 'Roman numerals cover 1 to 3999.'); return [['Roman numeral', toRoman(n), true]]; } const n = fromRoman(x); need(n, 'That is not a valid Roman numeral.'); return [['Number', n, true]]; } }),
  'quadratic-solver': root => calc(root, { fields: [{ id: 'a', label: 'a', type: 'number', value: 1 }, { id: 'b', label: 'b', type: 'number', value: -5 }, { id: 'c', label: 'c', type: 'number', value: 6 }],
    compute: ({ a, b, c }) => {
      if (!ok(a, b, c)) return null; need(a !== 0, 'If a is zero this is not a quadratic.');
      const d = b * b - 4 * a * c, x = -b / (2 * a), s = Math.sqrt(Math.abs(d)) / (2 * a), r = v => num(v || 0, 6);
      return [['Roots', d > 0 ? `x = ${r(x + s)} or ${r(x - s)}` : d === 0 ? `x = ${r(x)}` : `x = ${r(x)} ± ${r(Math.abs(s))}i`, true], ['Discriminant b² − 4ac', r(d)], ['What it means', d > 0 ? 'Two real roots' : d === 0 ? 'One repeated root' : 'Two complex roots'], ['Vertex', `(${r(x)}, ${r(a * x * x + b * x + c)})`]];
    } }),
};
