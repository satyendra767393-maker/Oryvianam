import { h, calc, textTool, makeFields, rows, num, message, need } from '../ui.js';
import { textFns, countText } from '../text-fns.js';
const simple = key => root => textTool(root, { compute: textFns[key] });
export const tools = {
  'word-counter': root => calc(root, {
    fields: [{ id: 't', label: 'Your text', type: 'textarea', rows: 13, spell: true, placeholder: 'Type or paste here' }],
    compute: ({ t }) => { const c = countText(t); return [['Words', num(c.words), true], ['Characters', num(c.chars)], ['Without spaces', num(c.noSpaces)], ['Sentences', num(c.sentences)], ['Paragraphs', num(c.paragraphs)],
      ['Reading time', c.words ? (c.minutes < 1 ? 'Under a minute' : `About ${Math.round(c.minutes)} min`) : '0 min']]; },
  }),
  uppercase: simple('upper'), lowercase: simple('lower'), 'title-case': simple('title'), 'sentence-case': simple('sentence'),
  'remove-extra-spaces': simple('spaces'), 'remove-line-breaks': simple('lines'), 'reverse-text': simple('reverse'),
  'find-and-replace': root => textTool(root, {
    fields: [{ id: 'a', label: 'Find' }, { id: 'b', label: 'Replace with' }, { id: 'c', label: 'Match capitals exactly', type: 'check' }],
    compute: (t, { a, b, c }) => a ? t.replace(new RegExp(a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), c ? 'gu' : 'giu'), () => b) : t,
  }),
  'sort-lines': root => textTool(root, {
    label: 'Your list, one item per line',
    fields: [{ id: 'o', label: 'Order', type: 'select', options: [['az', 'A to Z'], ['za', 'Z to A'], ['len', 'Shortest first'], ['keep', 'Keep original order']] },
      { id: 'd', label: 'Remove duplicates', type: 'check', value: true }, { id: 'e', label: 'Remove empty lines', type: 'check', value: true }],
    compute: (t, { o, d, e }) => {
      let l = t.split('\n'); if (e) l = l.filter(x => x.trim()); if (d) l = [...new Set(l)];
      const by = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' }).compare;
      if (o === 'az') l.sort(by); if (o === 'za') l.sort((a, b) => by(b, a)); if (o === 'len') l.sort((a, b) => a.length - b.length);
      return l.join('\n');
    },
  }),
  'compare-text': root => {
    const out = h('div', { class: 'result', 'aria-live': 'polite' });
    const f = makeFields([{ id: 'a', label: 'Original', type: 'textarea', rows: 9 }, { id: 'b', label: 'Changed', type: 'textarea', rows: 9 }], run);
    f.box.classList.add('two');
    root.append(f.box, out); run(f.values());
    function run({ a, b }) {
      if (!a && !b) return out.replaceChildren(h('p', { class: 'empty' }, 'Paste two versions to see removed and added lines.'));
      const A = a.split('\n'), B = b.split('\n');
      if (A.length * B.length > 4e6) return out.replaceChildren(message('That is too long to compare here. Try fewer than 2,000 lines on each side.'));
      const n = A.length, m = B.length, L = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
      for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
      const lines = []; let i = 0, j = 0, add = 0, del = 0;
      while (i < n || j < m) {
        if (i < n && j < m && A[i] === B[j]) { lines.push(h('div', {}, '  ' + A[i])); i++; j++; }
        else if (i < n && (j >= m || L[i + 1][j] >= L[i][j + 1])) { lines.push(h('div', { class: 'del' }, '− ' + A[i++])); del++; }
        else { lines.push(h('div', { class: 'add' }, '+ ' + B[j++])); add++; }
      }
      out.replaceChildren(h('p', {}, add || del ? `${del} removed, ${add} added` : 'The two texts are identical.'), h('div', { class: 'diff' }, lines));
    }
  },
  'text-to-speech': root => {
    const synth = window.speechSynthesis;
    if (!synth) return root.append(message('This browser has no built-in voices. Try Chrome, Edge or Safari.'));
    const status = h('div', { 'aria-live': 'polite' });
    const f = makeFields([{ id: 't', label: 'Text to read', type: 'textarea', rows: 8 }, { id: 'v', label: 'Voice', type: 'select', options: [['', 'Default voice']] },
      { id: 'r', label: 'Speed', type: 'range', min: .5, max: 2, step: .1, value: 1 }]);
    const fill = () => { const vs = synth.getVoices(); if (vs.length) f.inputs.v.replaceChildren(...vs.map((v, i) => h('option', { value: i }, `${v.name} (${v.lang})`))); };
    fill(); synth.addEventListener?.('voiceschanged', fill);
    const say = () => {
      const v = f.values(); synth.cancel(); status.replaceChildren();
      if (!v.t.trim()) return status.replaceChildren(message('Add some text first.'));
      const u = new SpeechSynthesisUtterance(v.t); const voice = synth.getVoices()[v.v]; if (voice) { u.voice = voice; u.lang = voice.lang; } u.rate = Number(v.r);
      u.onerror = e => { if (!/cancel|interrupt/.test(e.error)) status.replaceChildren(message('That voice could not play. Try another one.')); };
      synth.speak(u);
    };
    root.append(f.box, h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn primary', onclick: say }, 'Read aloud'),
      h('button', { type: 'button', class: 'btn quiet', onclick: () => synth.cancel() }, 'Stop')), status);
    addEventListener('pagehide', () => synth.cancel());
  },
};
