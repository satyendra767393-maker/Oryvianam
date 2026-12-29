// Small DOM kit shared by every tool. All user content goes in as text nodes.
export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter(k => k != null && k !== false));
  return el;
}
export const inr = n => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(n);
export const num = (n, d = 4) => new Intl.NumberFormat('en-IN', { maximumFractionDigits: d }).format(n);
export const bytes = b => b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(1) + ' KB' : (b / 1048576).toFixed(2) + ' MB';

export async function copyText(text, btn) {
  const old = btn.textContent;
  try { await navigator.clipboard.writeText(text); btn.textContent = 'Copied'; }
  catch { btn.textContent = 'Copy failed'; }
  setTimeout(() => { btn.textContent = old; }, 1400);
}
export const copyBtn = get => h('button', { type: 'button', class: 'btn quiet', onclick: e => copyText(get(), e.currentTarget) }, 'Copy');

export function save(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export const saveText = (text, name, type = 'text/plain') => save(new Blob([text], { type }), name);

let uid = 0;
/** fields: [{id,label,type,value,options,min,max,step,hint,placeholder,rows,wide,show(values)}] */
export function makeFields(fields, onChange = () => {}) {
  const inputs = {}, wraps = {};
  const box = h('div', { class: 'fields' });
  for (const f of fields) {
    const id = `f${++uid}-${f.id}`;
    const type = f.type || 'text';
    let input;
    if (type === 'select') {
      input = h('select', { id }, f.options.map(o => {
        const [v, l] = Array.isArray(o) ? o : [o, o];
        return h('option', { value: v }, l);
      }));
      if (f.value != null) input.value = f.value;
    } else if (type === 'textarea') {
      input = h('textarea', { id, rows: f.rows || 5, placeholder: f.placeholder, spellcheck: f.spell ? null : 'false', value: f.value });
    } else if (type === 'check') {
      input = h('input', { id, type: 'checkbox' }); input.checked = !!f.value;
    } else {
      input = h('input', { id, type, value: f.value, min: f.min, max: f.max, step: f.step || (type === 'number' ? 'any' : null), placeholder: f.placeholder,
        autocomplete: f.autocomplete || 'off', inputmode: type === 'number' ? 'decimal' : null });
    }
    inputs[f.id] = input;
    input.addEventListener('input', () => changed());
    const label = h('label', { for: id }, f.label);
    wraps[f.id] = h('div', { class: `field ${type}${f.wide || type === 'textarea' ? ' wide' : ''}` },
      type === 'check' ? [input, label] : [label, input], f.hint && h('small', {}, f.hint));
    box.append(wraps[f.id]);
  }
  const values = () => Object.fromEntries(fields.map(f => {
    const i = inputs[f.id];
    return [f.id, f.type === 'check' ? i.checked : f.type === 'number' ? (i.value.trim() === '' ? NaN : Number(i.value)) : i.value];
  }));
  const sync = () => { const v = values(); fields.forEach(f => { if (f.show) wraps[f.id].hidden = !f.show(v); }); };
  const changed = () => { sync(); onChange(values()); };
  sync();
  return { box, values, inputs, changed };
}

export const message = (text, kind = 'error') => h('p', { class: `msg ${kind}`, role: kind === 'error' ? 'alert' : 'status' }, text);

export function rows(list) {
  return h('dl', { class: 'rows' }, list.map(([k, v, lead]) =>
    h('div', { class: lead ? 'lead' : null }, h('dt', {}, k), h('dd', {}, v instanceof Node ? v : String(v)))));
}

/** Live calculator: compute(values) returns null (waiting), rows, or a node. Throw Error for bad input. */
export function calc(root, { fields, compute, empty = 'Fill in the fields to see the result.' }) {
  const out = h('div', { class: 'result', 'aria-live': 'polite' });
  const run = v => {
    try {
      const r = compute(v);
      out.replaceChildren(r == null ? h('p', { class: 'empty' }, empty) : Array.isArray(r) ? rows(r) : r);
    } catch (e) { out.replaceChildren(message(e.message)); }
  };
  const f = makeFields(fields, run);
  root.append(h('div', { class: 'split' }, f.box, out));
  run(f.values());
  return f;
}

/** Text in, text out. compute may be async. */
export function textTool(root, { label = 'Your text', placeholder = 'Type or paste here', fields = [], compute, value = '', file = 'text.txt', outLabel = 'Result' }) {
  const status = h('div', { class: 'status', 'aria-live': 'polite' });
  let turn = 0;
  const run = async () => {
    const my = ++turn;
    try {
      const r = await compute(input.value, f.values());
      if (my !== turn) return;
      output.value = r ?? ''; status.replaceChildren();
    } catch (e) { if (my === turn) { output.value = ''; status.replaceChildren(message(e.message)); } }
  };
  const input = h('textarea', { id: `in${++uid}`, rows: 11, placeholder, value, oninput: run });
  const output = h('textarea', { id: `out${uid}`, rows: 11, readonly: true, placeholder: 'The result appears here' });
  const f = makeFields(fields, run);
  root.append(fields.length ? f.box : '',
    h('div', { class: 'pair' },
      h('div', { class: 'field' }, h('label', { for: input.id }, label), input),
      h('div', { class: 'field' }, h('label', { for: output.id }, outLabel), output)),
    status,
    h('div', { class: 'actions' }, copyBtn(() => output.value),
      h('button', { type: 'button', class: 'btn quiet', onclick: () => saveText(output.value, file) }, 'Download'),
      h('button', { type: 'button', class: 'btn quiet', onclick: () => { input.value = ''; run(); input.focus(); } }, 'Clear')));
  run();
}

export function dropzone({ accept, multiple, label, onFiles }) {
  const input = h('input', { type: 'file', accept, multiple, onchange: () => { if (input.files.length) onFiles([...input.files]); input.value = ''; } });
  const zone = h('label', { class: 'drop' }, input, h('strong', {}, label), h('span', {}, 'Tap to browse, or drop here'));
  zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('over'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('over'));
  zone.addEventListener('drop', e => {
    e.preventDefault(); zone.classList.remove('over');
    const files = [...e.dataTransfer.files];
    if (files.length) onFiles(multiple ? files : files.slice(0, 1));
  });
  return zone;
}

/** File tool: run(files, values, progress) returns [{blob,name,note}], a node, or both in an array. */
export function fileTool(root, { accept, multiple = false, label, fields = [], action, run, sortable = false, check, onPick }) {
  let files = [];
  const list = h('ul', { class: 'files' });
  const out = h('div', { class: 'result file-result', 'aria-live': 'polite', hidden: true });
  const f = makeFields(fields);
  const go = h('button', { type: 'button', class: 'btn primary', disabled: true }, action);
  const show = (...n) => { out.hidden = !n.length; out.replaceChildren(...n); };
  const draw = () => {
    go.disabled = !files.length;
    const move = (i, d) => { [files[i], files[i + d]] = [files[i + d], files[i]]; draw(); };
    list.replaceChildren(...files.map((file, i) => h('li', {}, h('span', { class: 'fname' }, file.name), h('small', {}, bytes(file.size)),
      sortable && h('button', { type: 'button', disabled: i === 0, 'aria-label': `Move ${file.name} up`, onclick: () => move(i, -1) }, '↑'),
      sortable && h('button', { type: 'button', disabled: i === files.length - 1, 'aria-label': `Move ${file.name} down`, onclick: () => move(i, 1) }, '↓'),
      h('button', { type: 'button', 'aria-label': `Remove ${file.name}`, onclick: () => { files.splice(i, 1); draw(); } }, '✕'))));
  };
  const ok = check || (() => true);
  const zone = dropzone({ accept, multiple, label, onFiles: async picked => {
    const good = picked.filter(ok);
    show(...(good.length < picked.length ? [message('Skipped a file that is not a supported type.')] : []));
    if (!good.length) return;
    files = multiple ? files.concat(good) : good;
    draw();
    try { await onPick?.(files, f); } catch (e) { show(message(e.message)); }
  } });
  go.addEventListener('click', async () => {
    go.disabled = true; go.textContent = 'Working…'; show(h('p', { class: 'empty' }, 'Working on your device…'));
    try {
      const r = [await run([...files], f.values(), t => show(h('p', { class: 'empty' }, t)))].flat();
      show(...renderFiles(r));
    } catch (e) { console.error(e); show(message(friendly(e))); }
    go.textContent = action; go.disabled = !files.length;
  });
  root.append(zone, list, f.box, h('div', { class: 'actions' }, go), out);
}
const friendly = e => /encrypt|password/i.test(e.message + e.name) ? 'This PDF is password-protected. Remove the password first, then try again.'
  : /No PDF header|Failed to parse|InvalidPDF|Invalid PDF/i.test(e.message + e.name) ? 'This file could not be read as a PDF. It may be damaged.' : e.message || 'Something went wrong with this file.';

function renderFiles(items) {
  const files = items.filter(i => i && i.blob), nodes = items.filter(i => i instanceof Node);
  const parts = [...nodes];
  if (files.length > 1) parts.push(h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn primary', onclick: async () => save(await zip(files), 'oryvianam-files.zip') }, `Download all ${files.length} as ZIP`)));
  if (files.length) parts.push(h('ul', { class: 'files done' }, files.map(f => h('li', {}, h('span', { class: 'fname' }, f.name), h('small', {}, f.note || bytes(f.blob.size)),
    h('button', { type: 'button', class: 'btn primary', onclick: () => save(f.blob, f.name) }, 'Download')))));
  return parts;
}

// Store-only ZIP (images and PDFs are already compressed).
let table;
function crc32(buf) {
  table ||= Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
  let c = ~0; for (const b of buf) c = table[(c ^ b) & 255] ^ (c >>> 8);
  return ~c >>> 0;
}
export async function zip(files) {
  const enc = new TextEncoder(), body = [], dir = []; let at = 0, dirSize = 0;
  const head = (sig, parts) => { const b = new DataView(new ArrayBuffer(parts.reduce((s, [n]) => s + n, 4))); b.setUint32(0, sig, true); let o = 4; for (const [n, v] of parts) { n === 2 ? b.setUint16(o, v, true) : b.setUint32(o, v, true); o += n; } return b.buffer; };
  for (const f of files) {
    const data = new Uint8Array(await f.blob.arrayBuffer()), name = enc.encode(f.name), crc = crc32(data);
    const common = [[2, 20], [2, 0x800], [2, 0], [2, 0], [2, 0x21], [4, crc], [4, data.length], [4, data.length], [2, name.length], [2, 0]];
    const local = head(0x04034b50, common);
    body.push(local, name, data);
    const central = head(0x02014b50, [[2, 20], ...common, [2, 0], [2, 0], [2, 0], [4, 0], [4, at]]);
    dir.push(central, name); dirSize += central.byteLength + name.length;
    at += local.byteLength + name.length + data.length;
  }
  return new Blob([...body, ...dir, head(0x06054b50, [[2, 0], [2, 0], [2, files.length], [2, files.length], [4, dirSize], [4, at], [2, 0]])], { type: 'application/zip' });
}
export const baseName = n => n.replace(/\.[^.]+$/, '');
export const need = (cond, msg) => { if (!cond) throw new Error(msg); };
