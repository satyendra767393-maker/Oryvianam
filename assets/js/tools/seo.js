import { h, calc, textTool, rows, need, copyBtn, makeFields, num, saveText } from '../ui.js';
const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
const url = s => { try { const u = new URL(s.trim()); need(/^https?:$/.test(u.protocol), ''); return u; } catch { throw new Error('Enter a full address, starting with https://'); } };
const STOP = new Set('the a an and or of to in is it for on with as at by be are was were this that from but not have has had you your i we they he she his her its our their will can if so do does did what when which who how than then there here about into over also just more most some any all no yes been being'.split(' '));
const codeOut = (code, name) => h('div', {}, h('pre', { class: 'code' }, code), h('div', { class: 'actions' }, copyBtn(() => code), name && h('button', { type: 'button', class: 'btn quiet', onclick: () => saveText(code, name) }, `Download ${name}`)));
export const tools = {
  'meta-tag-generator': root => calc(root, {
    fields: [{ id: 't', label: 'Page title', wide: true }, { id: 'd', label: 'Description', type: 'textarea', rows: 3 }, { id: 'u', label: 'Page address', wide: true, placeholder: 'https://' }, { id: 'i', label: 'Share image address', wide: true, placeholder: 'https://' }, { id: 's', label: 'Site name', wide: true }],
    empty: 'Add a title to see the preview and tags.',
    compute: ({ t, d, u, i, s }) => {
      if (!t.trim()) return null; const U = u.trim() && url(u).href, I = i.trim() && url(i).href;
      const m = (k, n, v) => v ? `<meta ${k}="${n}" content="${esc(v)}">` : null;
      const code = [`<title>${esc(t)}</title>`, m('name', 'description', d), U && `<link rel="canonical" href="${esc(U)}">`, m('property', 'og:type', 'website'), m('property', 'og:title', t), m('property', 'og:description', d), m('property', 'og:url', U), m('property', 'og:image', I), m('property', 'og:site_name', s), m('name', 'twitter:card', I ? 'summary_large_image' : 'summary')].filter(Boolean).join('\n');
      const cut = (x, n) => x.length > n ? x.slice(0, n - 1).trimEnd() + '…' : x;
      return h('div', {}, h('div', { class: 'serp' }, h('small', {}, U ? U.replace(/^https?:\/\//, '') : 'example.com'), h('b', {}, cut(t, 60)), h('p', {}, cut(d || 'Your description appears here.', 158))),
        h('p', { class: 'fine' }, `Title ${t.length} characters (aim for up to about 60). Description ${d.length} (aim for up to about 158).`), codeOut(code));
    } }),
  'keyword-density': root => calc(root, {
    fields: [{ id: 't', label: 'Page text', type: 'textarea', rows: 12 }, { id: 'n', label: 'Phrase length', type: 'select', options: [['1', 'Single words'], ['2', 'Two words'], ['3', 'Three words']] }, { id: 's', label: 'Ignore common words', type: 'check', value: true }],
    empty: 'Paste some text to see its most-used words.',
    compute: ({ t, n, s }) => { const w = t.toLowerCase().match(/[\p{L}\p{M}\p{N}]+(?:['’][\p{L}]+)*/gu) || []; if (!w.length) return null; n = Number(n); const c = new Map();
      for (let i = 0; i + n <= w.length; i++) { const g = w.slice(i, i + n); if (s && (STOP.has(g[0]) || STOP.has(g[n - 1]))) continue; const k = g.join(' '); c.set(k, (c.get(k) || 0) + 1); }
      return rows([['Total words', num(w.length)], ...[...c].sort((a, b) => b[1] - a[1]).slice(0, 15).map(([k, v]) => [k, `${v} × (${num(v * n / w.length * 100, 1)}%)`])]); } }),
  'slug-generator': root => textTool(root, { label: 'Headlines, one per line', placeholder: '10 Ways to Write a Better Story', outLabel: 'Slugs', fields: [{ id: 's', label: 'Drop common words', type: 'check' }],
    compute: (t, { s }) => t.split('\n').map(l => { let w = l.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’]/g, '').replace(/&/g, ' and ').match(/[\p{L}\p{M}\p{N}]+/gu) || []; if (s) { const k = w.filter(x => !STOP.has(x)); if (k.length) w = k; } return w.join('-').normalize('NFC'); }).join('\n') }),
  'utm-builder': root => calc(root, {
    fields: [{ id: 'u', label: 'Page address', wide: true, placeholder: 'https://' }, { id: 'source', label: 'Source', placeholder: 'instagram' }, { id: 'medium', label: 'Medium', placeholder: 'social' }, { id: 'campaign', label: 'Campaign', placeholder: 'book_launch' }, { id: 'term', label: 'Term (optional)' }, { id: 'content', label: 'Content (optional)' }],
    empty: 'Add the page address and a source.',
    compute: v => { if (!v.u.trim() || !v.source.trim()) return null; const u = url(v.u); for (const k of ['source', 'medium', 'campaign', 'term', 'content']) if (v[k].trim()) u.searchParams.set('utm_' + k, v[k].trim()); return codeOut(u.href); } }),
  'robots-txt-generator': root => calc(root, {
    fields: [{ id: 'm', label: 'Default rule', type: 'select', wide: true, options: [['all', 'Allow every crawler'], ['none', 'Block every crawler']] }, { id: 'd', label: 'Paths to block, one per line', type: 'textarea', rows: 4, placeholder: '/admin/', show: v => v.m === 'all' }, { id: 'a', label: 'Block AI training crawlers', type: 'check', show: v => v.m === 'all' }, { id: 's', label: 'Sitemap address (optional)', wide: true, placeholder: 'https://' }],
    compute: ({ m, d, a, s }) => { const p = d.split('\n').map(x => x.trim()).filter(Boolean).map(x => x[0] === '/' || x[0] === '*' ? x : '/' + x); const l = ['User-agent: *', ...(m === 'none' ? ['Disallow: /'] : p.length ? p.map(x => 'Disallow: ' + x) : ['Disallow:'])];
      if (a && m === 'all') l.push('', ...['GPTBot', 'ClaudeBot', 'Google-Extended', 'CCBot'].map(b => 'User-agent: ' + b), 'Disallow: /'); if (s.trim()) l.push('', 'Sitemap: ' + url(s).href); return codeOut(l.join('\n') + '\n', 'robots.txt'); } }),
  'sitemap-generator': root => calc(root, {
    fields: [{ id: 'l', label: 'Page addresses, one per line', type: 'textarea', rows: 10, placeholder: 'https://example.com/\nhttps://example.com/about' }, { id: 'd', label: 'Last changed (optional)', type: 'date' }], empty: 'Add at least one address.',
    compute: ({ l, d }) => { const u = [...new Set(l.split('\n').map(x => x.trim()).filter(Boolean))]; if (!u.length) return null; const x = u.map((s, i) => { try { return url(s).href; } catch { throw new Error(`Address ${i + 1} is not a full address: ${s}`); } }); need(x.length <= 50000, 'A sitemap can hold up to 50,000 addresses.');
      return codeOut(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${x.map(s => `  <url><loc>${esc(s)}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`, 'sitemap.xml'); } }),
};
