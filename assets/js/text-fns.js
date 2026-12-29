export const textFns = {
  upper: t => t.toUpperCase(),
  lower: t => t.toLowerCase(),
  title: t => t.toLowerCase().replace(/(^|[\s\-–—("“‘/])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()),
  sentence: t => t.toLowerCase().replace(/(^\s*|[.!?]\s+|\n\s*)(\p{L})/gu, (m, a, b) => a + b.toUpperCase()),
  spaces: t => t.split('\n').map(l => l.trim().replace(/[^\S\n]+/g, ' ')).join('\n').trim(),
  lines: t => t.replace(/\s*\n\s*/g, ' ').trim(),
  reverse: t => typeof Intl.Segmenter === 'function'
    ? [...new Intl.Segmenter().segment(t)].map(s => s.segment).reverse().join('')
    : [...t].reverse().join(''),
};
export function countText(t) {
  const words = t.trim() ? t.trim().split(/\s+/).length : 0;
  return {
    words, chars: [...t].length, noSpaces: [...t.replace(/\s/g, '')].length,
    sentences: (t.match(/[^.!?।\s][^.!?।]*[.!?।]*/g) || []).length,
    paragraphs: t.split(/\n\s*\n/).filter(p => p.trim()).length,
    minutes: words / 220,
  };
}
