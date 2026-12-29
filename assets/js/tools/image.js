import { h, fileTool, dropzone, bytes, baseName, need, message, save, copyBtn, rows, makeFields } from '../ui.js';
import { toHex, toHsl } from './developer.js';
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const FORMATS = [['image/jpeg', 'JPG'], ['image/png', 'PNG'], ['image/webp', 'WebP']];
const pick = { accept: 'image/*', check: f => f.type.startsWith('image/') };
export async function load(file) {
  try { return await createImageBitmap(file); } catch {}
  // SVG and a few other types only decode through <img>
  const url = URL.createObjectURL(file);
  try { const i = new Image(); i.src = url; await i.decode(); need(i.naturalWidth, ''); return Object.assign(i, { width: i.naturalWidth, height: i.naturalHeight }); }
  catch { throw new Error(`${file.name} could not be opened. This browser may not support that image type.`); }
  finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
}
export function canvasOf(img, w = img.width, hgt = img.height, fill) {
  const c = h('canvas', { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(hgt)) }), x = c.getContext('2d');
  need(x && c.width <= 16384 && c.height <= 16384, 'That size is too large for this browser.');
  if (fill) { x.fillStyle = fill; x.fillRect(0, 0, c.width, c.height); }
  x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height); return c;
}
export const toBlob = (c, type, q) => new Promise((ok, no) => c.toBlob(b => !b ? no(new Error('This browser could not create the image. Try a smaller size.')) : b.type !== type ? no(new Error('This browser cannot save in that format. Choose JPG or PNG.')) : ok(b), type, q));
const white = t => t === 'image/jpeg' ? '#fff' : null;
const typeOf = f => EXT[f.type] ? f.type : 'image/png';
const each = fn => async (files, v, p) => { const r = []; for (const [i, f] of files.entries()) { if (files.length > 1) p(`Working on ${i + 1} of ${files.length}…`); r.push(await fn(f, v)); } return r; };

export async function squeeze(img, limit, type = 'image/jpeg') {
  for (let scale = 1; scale > .03; scale *= .8) {
    const c = canvasOf(img, img.width * scale, img.height * scale, white(type));
    if ((await toBlob(c, type, .35)).size > limit) continue;
    let lo = .35, hi = .95, best = await toBlob(c, type, lo);
    for (let i = 0; i < 7; i++) { const q = (lo + hi) / 2, b = await toBlob(c, type, q); if (b.size <= limit) { best = b; lo = q; } else hi = q; }
    return { blob: best, w: c.width, h: c.height };
  }
  throw new Error('That target is too small for this image. Try a larger one.');
}
export const tools = {
  'compress-image': root => fileTool(root, { ...pick, multiple: true, label: 'Choose photos', action: 'Compress',
    fields: [{ id: 'k', label: 'Keep under (KB)', type: 'number', value: 100, min: 5, hint: 'Many online forms ask for 50 or 100 KB' }, { id: 't', label: 'Save as', type: 'select', options: [FORMATS[0], FORMATS[2]] }],
    run: each(async (f, { k, t }) => { need(k >= 5, 'Choose a target of 5 KB or more.'); const r = await squeeze(await load(f), k * 1024, t); return { blob: r.blob, name: `${baseName(f.name)}-compressed.${EXT[t]}`, note: `${bytes(f.size)} → ${bytes(r.blob.size)}, ${r.w} × ${r.h} px` }; }) }),
  'resize-image': root => { let ratio = 0, src; fileTool(root, { ...pick, label: 'Choose a photo', action: 'Resize',
    fields: [{ id: 'w', label: 'Width (px)', type: 'number', min: 1 }, { id: 'h', label: 'Height (px)', type: 'number', min: 1 }, { id: 'l', label: 'Keep proportions', type: 'check', value: true }],
    onPick: async ([f], F) => { src = await load(f); ratio = src.width / src.height; const { w, h: hh, l } = F.inputs; w.value = src.width; hh.value = src.height;
      w.oninput = () => { if (l.checked && +w.value) hh.value = Math.max(1, Math.round(w.value / ratio)); }; hh.oninput = () => { if (l.checked && +hh.value) w.value = Math.max(1, Math.round(hh.value * ratio)); }; },
    run: async ([f], v) => { need(v.w >= 1 && v.h >= 1 && v.w <= 10000 && v.h <= 10000, 'Use a width and height between 1 and 10,000.'); const t = typeOf(f), b = await toBlob(canvasOf(src, v.w, v.h, white(t)), t, .92); return { blob: b, name: `${baseName(f.name)}-${Math.round(v.w)}x${Math.round(v.h)}.${EXT[t]}` }; } }); },
  'convert-image': root => fileTool(root, { ...pick, multiple: true, label: 'Choose images', action: 'Convert', fields: [{ id: 't', label: 'Convert to', type: 'select', options: FORMATS, hint: 'JPG has no transparency, so clear areas turn white' }],
    run: each(async (f, { t }) => ({ blob: await toBlob(canvasOf(await load(f), undefined, undefined, white(t)), t, .92), name: `${baseName(f.name)}.${EXT[t]}` })) }),
  'rotate-image': root => fileTool(root, { ...pick, multiple: true, label: 'Choose images', action: 'Apply', fields: [{ id: 'm', label: 'Change', type: 'select', options: [['90', 'Rotate right'], ['270', 'Rotate left'], ['180', 'Turn upside down'], ['h', 'Mirror left to right'], ['v', 'Flip top to bottom']] }],
    run: each(async (f, { m }) => { const i = await load(f), t = typeOf(f), side = m === '90' || m === '270', c = h('canvas', { width: side ? i.height : i.width, height: side ? i.width : i.height }), x = c.getContext('2d');
      if (white(t)) { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); } x.translate(c.width / 2, c.height / 2); if (m === 'h') x.scale(-1, 1); else if (m === 'v') x.scale(1, -1); else x.rotate(m * Math.PI / 180); x.drawImage(i, -i.width / 2, -i.height / 2, i.width, i.height);
      return { blob: await toBlob(c, t, .93), name: `${baseName(f.name)}-turned.${EXT[t]}` }; }) }),
  'crop-image': root => {
    let img, file, box, from, scale; const cv = h('canvas', { class: 'crop', hidden: true, 'aria-label': 'Drag across the picture to choose the crop area' }), info = h('p', { class: 'fine', 'aria-live': 'polite' }), err = h('div');
    const ratioOf = v => ({ free: 0, '1': 1, '35/45': 35 / 45, '4/3': 4 / 3, '16/9': 16 / 9 })[v];
    const draw = () => { const x = cv.getContext('2d'); x.drawImage(img, 0, 0, cv.width, cv.height); x.fillStyle = 'rgba(26,11,51,.62)'; x.beginPath(); x.rect(0, 0, cv.width, cv.height); x.rect(box.x, box.y, box.w, box.h); x.fill('evenodd'); x.strokeStyle = '#e3bd72'; x.lineWidth = 3; x.strokeRect(box.x, box.y, box.w, box.h); info.textContent = `Selected ${Math.round(box.w / scale)} × ${Math.round(box.h / scale)} px. Drag across the picture to change it.`; };
    const fit = () => { if (!img) return; const r = ratioOf(f.values().r); let w = cv.width * .8, hh = cv.height * .8; if (r) { if (w / hh > r) w = hh * r; else hh = w / r; } box = { x: (cv.width - w) / 2, y: (cv.height - hh) / 2, w, h: hh }; draw(); };
    const at = e => { const b = cv.getBoundingClientRect(); return [Math.min(cv.width, Math.max(0, (e.clientX - b.left) * cv.width / b.width)), Math.min(cv.height, Math.max(0, (e.clientY - b.top) * cv.height / b.height))]; };
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); from = at(e); });
    cv.addEventListener('pointermove', e => { if (!from) return; const [x, y] = at(e), r = ratioOf(f.values().r), sx = x < from[0] ? -1 : 1, sy = y < from[1] ? -1 : 1; let w = Math.abs(x - from[0]), hh = Math.abs(y - from[1]); if (r) { hh = w / r; const max = sy > 0 ? cv.height - from[1] : from[1]; if (hh > max) { hh = max; w = hh * r; } } if (w < 8 || hh < 8) return; box = { x: sx < 0 ? from[0] - w : from[0], y: sy < 0 ? from[1] - hh : from[1], w, h: hh }; draw(); });
    for (const ev of ['pointerup', 'pointercancel']) cv.addEventListener(ev, () => { from = null; });
    const f = makeFields([{ id: 'r', label: 'Shape', type: 'select', options: [['free', 'Free-form'], ['1', 'Square'], ['35/45', 'Passport, 35 × 45'], ['4/3', '4 : 3'], ['16/9', '16 : 9']] }], fit);
    const go = h('button', { type: 'button', class: 'btn primary', disabled: true, onclick: async () => { try { err.replaceChildren(); const w = Math.max(1, Math.round(box.w / scale)), hh = Math.max(1, Math.round(box.h / scale)), t = typeOf(file), c = h('canvas', { width: w, height: hh }), x = c.getContext('2d'); if (white(t)) { x.fillStyle = '#fff'; x.fillRect(0, 0, w, hh); } x.drawImage(img, box.x / scale, box.y / scale, w, hh, 0, 0, w, hh); save(await toBlob(c, t, .93), `${baseName(file.name)}-cropped.${EXT[t]}`); } catch (e) { err.replaceChildren(message(e.message)); } } }, 'Crop and download');
    root.append(dropzone({ accept: 'image/*', label: 'Choose a photo', onFiles: async ([x]) => { try { err.replaceChildren(); img = await load(x); file = x; scale = Math.min(1, 1000 / Math.max(img.width, img.height)); cv.width = Math.round(img.width * scale); cv.height = Math.round(img.height * scale); cv.hidden = false; go.disabled = false; fit(); } catch (e) { err.replaceChildren(message(e.message)); } } }), f.box, cv, info, h('div', { class: 'actions' }, go), err);
  },
  'image-color-picker': root => {
    const cv = h('canvas', { class: 'crop', hidden: true, 'aria-label': 'Tap a point to read its colour' }), out = h('div', { class: 'result', 'aria-live': 'polite' }, h('p', { class: 'empty' }, 'Choose an image, then tap anywhere on it.')); let x;
    cv.addEventListener('pointerdown', e => { const b = cv.getBoundingClientRect(), d = x.getImageData(Math.min(cv.width - 1, Math.floor((e.clientX - b.left) * cv.width / b.width)), Math.min(cv.height - 1, Math.floor((e.clientY - b.top) * cv.height / b.height)), 1, 1).data, c = [d[0], d[1], d[2]], hex = toHex(c).toUpperCase(), s = h('div', { class: 'swatch' }); s.style.background = hex; out.replaceChildren(s, rows([['HEX', hex, true], ['RGB', `rgb(${c.join(', ')})`], ['HSL', toHsl(c)]]), h('div', { class: 'actions' }, copyBtn(() => hex))); });
    root.append(dropzone({ accept: 'image/*', label: 'Choose an image', onFiles: async ([f]) => { try { const i = await load(f), s = Math.min(1, 1400 / Math.max(i.width, i.height)); cv.width = Math.round(i.width * s); cv.height = Math.round(i.height * s); x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0, cv.width, cv.height); cv.hidden = false; } catch (e) { out.replaceChildren(message(e.message)); } } }), cv, out);
  },
  'image-to-base64': root => fileTool(root, { ...pick, label: 'Choose an image', action: 'Encode', run: async ([f]) => { need(f.size < 5e6, 'Choose an image under 5 MB. Large data URIs slow pages down.'); const uri = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(new Error('The file could not be read.')); r.readAsDataURL(f); }); return h('div', {}, h('textarea', { rows: 7, readonly: true, class: 'mono', 'aria-label': 'Data URI', value: uri }), h('div', { class: 'actions' }, copyBtn(() => uri)), h('p', { class: 'fine' }, `${uri.length.toLocaleString('en-IN')} characters`)); } }),
};
