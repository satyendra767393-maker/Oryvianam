import { h, makeFields, message, save, saveText, need, dropzone, copyBtn } from '../ui.js';
import { load, toBlob } from './image.js';
const V = '/assets/vendor/';
function maker(root, fields, build, empty) {
  const out = h('div', { class: 'result qr-out', 'aria-live': 'polite' }); let turn = 0, wait;
  const run = async v => {
    const my = ++turn; let text;
    try { text = build(v); } catch (e) { return out.replaceChildren(message(e.message)); }
    if (!text) return out.replaceChildren(h('p', { class: 'empty' }, empty));
    try {
      const Q = (await import(V + 'qrcode.min.mjs')).default, o = { errorCorrectionLevel: 'M', margin: 3, color: { dark: v._c, light: '#ffffff' } }, c = h('canvas', { role: 'img', 'aria-label': 'QR code' });
      await Q.toCanvas(c, text, { ...o, width: 900 }); c.removeAttribute('style'); const svg = await Q.toString(text, { ...o, type: 'svg' });
      if (my !== turn) return;
      out.replaceChildren(c, h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn primary', onclick: async () => save(await toBlob(c, 'image/png'), 'qr-code.png') }, 'Download PNG'), h('button', { type: 'button', class: 'btn quiet', onclick: () => saveText(svg, 'qr-code.svg', 'image/svg+xml') }, 'Download SVG')));
    } catch (e) { if (my === turn) out.replaceChildren(message(/big|amount of data/i.test(e.message) ? 'That is too much text for one QR code. Shorten it.' : 'The QR code could not be made. Please try again.')); }
  };
  const f = makeFields([...fields, { id: '_c', label: 'Colour', type: 'select', options: [['#1a0b33', 'Midnight'], ['#4b2391', 'Royal purple'], ['#000000', 'Black']] }], v => { clearTimeout(wait); wait = setTimeout(run, 120, v); });
  root.append(h('div', { class: 'split' }, f.box, out)); run(f.values());
}
const w = s => s.replace(/([\\;,:"])/g, '\\$1'), vc = s => s.replace(/\\/g, '\\\\').replace(/([;,])/g, '\\$1').replace(/\n/g, '\\n');
export const tools = {
  'qr-code-generator': root => maker(root, [{ id: 't', label: 'Link or text', type: 'textarea', rows: 4, placeholder: 'https://' }], v => v.t.trim(), 'Type a link to see its code.'),
  'upi-qr-code': root => maker(root, [{ id: 'pa', label: 'UPI ID', placeholder: 'name@bank' }, { id: 'pn', label: 'Payee name' }, { id: 'am', label: 'Amount (₹, optional)', type: 'number', min: 0 }, { id: 'tn', label: 'Note (optional)' }], v => { const pa = v.pa.trim(); if (!pa) return ''; need(/^[\w.\-]{2,}@[a-z][\w]+$/i.test(pa), 'A UPI ID looks like name@bank.'); need(!(v.am < 0), 'The amount cannot be negative.'); return `upi://pay?pa=${pa}` + (v.pn.trim() ? `&pn=${encodeURIComponent(v.pn.trim())}` : '') + (v.am > 0 ? `&am=${v.am.toFixed(2)}` : '') + '&cu=INR' + (v.tn.trim() ? `&tn=${encodeURIComponent(v.tn.trim())}` : ''); }, 'Enter your UPI ID. Test the code with a small payment before you print it.'),
  'wifi-qr-code': root => maker(root, [{ id: 's', label: 'Network name' }, { id: 't', label: 'Security', type: 'select', options: [['WPA', 'WPA / WPA2 / WPA3'], ['WEP', 'WEP'], ['nopass', 'No password']] }, { id: 'p', label: 'Password', show: v => v.t !== 'nopass' }, { id: 'h', label: 'Hidden network', type: 'check' }], v => v.s && (v.t === 'nopass' || v.p) ? `WIFI:T:${v.t};S:${w(v.s)};${v.t === 'nopass' ? '' : `P:${w(v.p)};`}${v.h ? 'H:true;' : ''};` : '', 'Enter the network name and password. They stay in your browser.'),
  'contact-qr-code': root => maker(root, [{ id: 'n', label: 'Full name' }, { id: 'p', label: 'Phone', type: 'tel' }, { id: 'e', label: 'Email', type: 'email' }, { id: 'o', label: 'Organisation' }, { id: 'u', label: 'Website' }], v => v.n.trim() ? ['BEGIN:VCARD', 'VERSION:3.0', `N:${vc(v.n.trim())};;;;`, `FN:${vc(v.n.trim())}`, v.p && `TEL;TYPE=CELL:${vc(v.p)}`, v.e && `EMAIL:${vc(v.e)}`, v.o && `ORG:${vc(v.o)}`, v.u && `URL:${v.u}`, 'END:VCARD'].filter(Boolean).join('\r\n') : '', 'Enter a name to start.'),
  'qr-code-scanner': root => {
    const out = h('div', { class: 'result', 'aria-live': 'polite' }, h('p', { class: 'empty' }, 'Choose a picture of a code, or use your camera.')), video = h('video', { class: 'crop', playsinline: true, muted: true, hidden: true }), c = h('canvas'), x = c.getContext('2d', { willReadFrequently: true }); let stream, on = false;
    const read = async (src, sw, sh, max) => { const { default: Q } = await import(V + 'jsqr.min.mjs'), k = Math.min(1, max / Math.max(sw, sh)); c.width = Math.max(1, Math.round(sw * k)); c.height = Math.max(1, Math.round(sh * k)); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(src, 0, 0, c.width, c.height); return Q(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height)?.data; };
    const show = t => { const link = /^https?:\/\//i.test(t); out.replaceChildren(h('p', {}, 'Found:'), h('pre', { class: 'code' }, t), h('div', { class: 'actions' }, copyBtn(() => t), link && h('a', { class: 'btn quiet', href: t, target: '_blank', rel: 'noopener noreferrer nofollow' }, 'Open link')), link && h('p', { class: 'fine' }, 'Check the address before you open it.')); };
    const stop = () => { on = false; stream?.getTracks().forEach(t => t.stop()); stream = null; video.hidden = true; cam.textContent = 'Use camera'; };
    const cam = h('button', { type: 'button', class: 'btn primary', onclick: async () => {
      if (on) return stop();
      try { on = true; stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); video.srcObject = stream; video.hidden = false; await video.play(); cam.textContent = 'Stop camera';
        while (on) { const t = video.videoWidth && await read(video, video.videoWidth, video.videoHeight, 800); if (t) { stop(); show(t); break; } await new Promise(r => setTimeout(r, 160)); }
      } catch { stop(); out.replaceChildren(message('The camera is not available. Allow camera access, or choose a picture instead.')); } } }, 'Use camera');
    root.append(dropzone({ accept: 'image/*', label: 'Choose a picture of a code', onFiles: async ([f]) => { stop(); try { const i = await load(f); let t; for (const m of [1000, 500, 2000]) if ((t = await read(i, i.width, i.height, m))) break; need(t, 'No QR code found. Try a closer, sharper picture.'); show(t); } catch (e) { out.replaceChildren(message(e.message)); } } }), h('div', { class: 'actions' }, cam), video, out); addEventListener('pagehide', stop);
  },
};
