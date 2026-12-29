import { h, calc, rows, num, inr, need } from '../ui.js';
const ok = (...v) => v.every(Number.isFinite);
const pos = (v, name) => need(v > 0, `${name} must be more than zero.`);
const day = s => { if (!s) return null; const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const DAY = 864e5;
/** Add months, clamping to the last day so 31 Jan + 1 month is 28/29 Feb. */
const addMonths = (d, n) => { const y = d.getUTCFullYear(), m = d.getUTCMonth() + n; return new Date(Date.UTC(y, m, Math.min(d.getUTCDate(), new Date(Date.UTC(y, m + 1, 0)).getUTCDate()))); };
export function span(a, b) {
  let months = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth();
  if (addMonths(a, months) > b) months--;
  return { y: Math.floor(months / 12), m: months % 12, d: Math.round((b - addMonths(a, months)) / DAY) };
}
const plural = (n, w) => `${num(n)} ${w}${n === 1 ? '' : 's'}`;

export function evaluate(src, degrees) {
  const tok = src.toLowerCase().replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').match(/\d+\.?\d*(?:e[+-]?\d+)?|\.\d+|[a-z]+|[-+*/^()!%,√π]|\S/g) || [];
  let p = 0; const peek = () => tok[p], eat = t => tok[p] === t && ++p;
  const toRad = x => degrees ? x * Math.PI / 180 : x, fromRad = x => degrees ? x * 180 / Math.PI : x;
  const snap = x => Math.abs(x) < 1e-15 ? 0 : x;
  const fn = { sin: x => snap(Math.sin(toRad(x))), cos: x => snap(Math.cos(toRad(x))), tan: x => { need(Math.abs(Math.cos(toRad(x))) > 1e-15, 'tan is undefined at that angle.'); return snap(Math.tan(toRad(x))); },
    asin: x => fromRad(Math.asin(x)), acos: x => fromRad(Math.acos(x)), atan: x => fromRad(Math.atan(x)), sqrt: Math.sqrt, cbrt: Math.cbrt, log: Math.log10, ln: Math.log, abs: Math.abs, exp: Math.exp, round: Math.round, floor: Math.floor, ceil: Math.ceil };
  const sum = () => { let v = term(); for (;;) { if (eat('+')) v += term(); else if (eat('-')) v -= term(); else return v; } };
  const term = () => { let v = unary(); for (;;) { if (eat('*')) v *= unary(); else if (eat('/')) { const d = unary(); need(d !== 0, 'Cannot divide by zero.'); v /= d; } else if (peek() && /^[\da-z.(√π]/.test(peek())) v *= power(); else return v; } };
  const unary = () => eat('-') ? -unary() : eat('+') ? unary() : power();
  const power = () => { const b = post(); return eat('^') ? b ** unary() : b; };
  const post = () => { let v = atom(); for (;;) { if (eat('!')) { need(Number.isInteger(v) && v >= 0 && v <= 170, 'Factorials need a whole number from 0 to 170.'); let r = 1; for (let i = 2; i <= v; i++) r *= i; v = r; } else if (eat('%')) v /= 100; else return v; } };
  const atom = () => {
    const t = tok[p++]; need(t !== undefined, 'The expression is not finished yet.');
    if (/^[\d.]/.test(t)) return Number(t);
    if (t === '(') { const v = sum(); need(eat(')'), 'A closing bracket is missing.'); return v; }
    if (t === '√') return Math.sqrt(post());
    if (t === 'pi' || t === 'π') return Math.PI; if (t === 'e') return Math.E;
    if (Object.hasOwn(fn, t)) { need(eat('('), `Write ${t} with brackets, like ${t}(30).`); const v = sum(); need(eat(')'), 'A closing bracket is missing.'); return fn[t](v); }
    throw new Error(`“${t}” is not something this calculator knows.`);
  };
  const v = sum(); need(p >= tok.length, `Unexpected “${tok[p]}”.`); need(Number.isFinite(v), 'That has no real, finite answer.');
  return v;
}

const UNITS = {
  Length: { Millimetre: .001, Centimetre: .01, Metre: 1, Kilometre: 1000, Inch: .0254, Foot: .3048, Yard: .9144, Mile: 1609.344 },
  Weight: { Milligram: 1e-6, Gram: .001, Kilogram: 1, Quintal: 100, Tonne: 1000, Ounce: .028349523125, Pound: .45359237 },
  Area: { 'Square metre': 1, 'Square foot': .09290304, 'Square yard': .83612736, Acre: 4046.8564224, Hectare: 1e4, 'Square kilometre': 1e6 },
  Volume: { Millilitre: .001, Litre: 1, 'Cubic metre': 1000, 'Cup (US)': .2365882365, 'Pint (US)': .473176473, 'Gallon (US)': 3.785411784, 'Gallon (UK)': 4.54609 },
  Speed: { 'Metre/second': 1, 'Kilometre/hour': 1 / 3.6, 'Mile/hour': .44704, Knot: 1852 / 3600 },
  Data: { Byte: 1, 'Kilobyte (1000)': 1e3, 'Megabyte (1000)': 1e6, 'Gigabyte (1000)': 1e9, 'Terabyte (1000)': 1e12, 'Kibibyte (1024)': 1024, 'Mebibyte (1024)': 1048576, 'Gibibyte (1024)': 1073741824 },
  Temperature: { Celsius: 0, Fahrenheit: 0, Kelvin: 0 },
};
const temp = (x, a, b) => { const c = a === 'Celsius' ? x : a === 'Fahrenheit' ? (x - 32) * 5 / 9 : x - 273.15; need(c >= -273.15 - 1e-9, 'That is below absolute zero.'); return b === 'Celsius' ? c : b === 'Fahrenheit' ? c * 9 / 5 + 32 : c + 273.15; };

export const tools = {
  'scientific-calculator': root => {
    const f = calc(root, { fields: [{ id: 'x', label: 'Expression', wide: true, placeholder: 'e.g. 2^8 + sqrt(144) × sin(30)' }, { id: 'a', label: 'Angles in', type: 'select', options: [['deg', 'Degrees'], ['rad', 'Radians']] }],
      empty: 'Type a sum. Works with + − × ÷ ^ ! %, brackets, sqrt, log, ln, sin, cos, tan, pi and e.',
      compute: ({ x, a }) => x.trim() ? [['Answer', Number(evaluate(x, a === 'deg').toPrecision(13)).toString(), true]] : null });
    const input = f.inputs.x;
    const press = k => { input.setRangeText(k, input.selectionStart, input.selectionEnd, 'end'); input.focus(); f.changed(); };
    f.box.append(h('div', { class: 'keys' },
      '7 8 9 ÷ sin( 4 5 6 × cos( 1 2 3 − tan( 0 . % + sqrt( ( ) ^ ! log('.split(' ').map(k => h('button', { type: 'button', onclick: () => press(k) }, k.length > 2 ? k.slice(0, -1) : k)),
      h('button', { type: 'button', class: 'wide', onclick: () => { input.value = ''; f.changed(); } }, 'Clear')));
  },
  'percentage-calculator': root => calc(root, {
    fields: [{ id: 'm', label: 'I want to find', type: 'select', wide: true, options: [['of', 'A percentage of a number'], ['is', 'What percent one number is of another'], ['ch', 'Percentage increase or decrease']] },
      { id: 'a', label: 'First number', type: 'number', hint: 'The percentage, the part, or the old value' }, { id: 'b', label: 'Second number', type: 'number', hint: 'The number, the whole, or the new value' }],
    compute: ({ m, a, b }) => {
      if (!ok(a, b)) return null;
      if (m === 'of') return [[`${num(a)}% of ${num(b)}`, num(a * b / 100), true]];
      if (m === 'is') { need(b !== 0, 'The second number cannot be zero.'); return [[`${num(a)} as a percentage of ${num(b)}`, num(a / b * 100, 2) + '%', true]]; }
      need(a !== 0, 'The old value cannot be zero.'); const c = (b - a) / Math.abs(a) * 100;
      return [[c >= 0 ? 'Increase' : 'Decrease', num(Math.abs(c), 2) + '%', true], ['Difference', num(b - a)]];
    } }),
  'age-calculator': root => calc(root, {
    fields: [{ id: 'a', label: 'Date of birth', type: 'date' }, { id: 'b', label: 'Age on', type: 'date', value: today() }],
    empty: 'Enter a date of birth.',
    compute: v => {
      const a = day(v.a), b = day(v.b); if (!a || !b) return null; need(a <= b, 'The date of birth is after the second date.');
      const s = span(a, b); let next = addMonths(a, (s.y + 1) * 12); if (!s.m && !s.d) next = b;
      const left = Math.round((next - b) / DAY);
      return [['Age', `${plural(s.y, 'year')}, ${plural(s.m, 'month')}, ${plural(s.d, 'day')}`, true], ['Total days', num(Math.round((b - a) / DAY))], ['Born on a', a.toLocaleDateString('en-IN', { weekday: 'long', timeZone: 'UTC' })], ['Next birthday', left ? `in ${plural(left, 'day')}` : 'Today']];
    } }),
  'date-difference': root => calc(root, {
    fields: [{ id: 'a', label: 'From', type: 'date', value: today() }, { id: 'b', label: 'To', type: 'date' }, { id: 'i', label: 'Count the last day too', type: 'check' }],
    empty: 'Choose both dates.',
    compute: v => {
      let a = day(v.a), b = day(v.b); if (!a || !b) return null; if (a > b) [a, b] = [b, a];
      if (v.i) b = new Date(+b + DAY);
      const n = Math.round((b - a) / DAY), s = span(a, b); let w = 0; for (let i = 0; i < n % 7; i++) { const d = new Date(+a + i * DAY).getUTCDay(); if (d && d !== 6) w++; }
      return [['Days', num(n), true], ['Calendar span', `${plural(s.y, 'year')}, ${plural(s.m, 'month')}, ${plural(s.d, 'day')}`], ['Weeks', `${plural(Math.floor(n / 7), 'week')}, ${plural(n % 7, 'day')}`], ['Monday to Friday days', num(Math.floor(n / 7) * 5 + w)]];
    } }),
  'emi-calculator': root => calc(root, {
    fields: [{ id: 'p', label: 'Loan amount (₹)', type: 'number', min: 0, value: 500000 }, { id: 'r', label: 'Interest rate (% a year)', type: 'number', min: 0, value: 9.5 }, { id: 'n', label: 'Term', type: 'number', min: 0, value: 5 }, { id: 'u', label: 'Term in', type: 'select', options: ['Years', 'Months'] }],
    compute: ({ p, r, n, u }) => {
      if (!ok(p, r, n)) return null; pos(p, 'Loan amount'); need(r >= 0, 'Interest cannot be negative.');
      const m = u === 'Years' ? Math.round(n * 12) : Math.round(n), i = r / 1200; pos(m, 'Term'); need(m <= 1200, 'Use a term of 100 years or less.');
      const e = i ? p * i * (1 + i) ** m / ((1 + i) ** m - 1) : p / m;
      return [['Monthly EMI', inr(e), true], ['Total interest', inr(e * m - p)], ['Total to repay', inr(e * m)], ['Payments', num(m)]];
    } }),
  'sip-calculator': root => calc(root, {
    fields: [{ id: 'p', label: 'Monthly investment (₹)', type: 'number', min: 0, value: 2000 }, { id: 'r', label: 'Expected return (% a year)', type: 'number', value: 12 }, { id: 'n', label: 'Years', type: 'number', min: 0, value: 10 }],
    compute: ({ p, r, n }) => {
      if (!ok(p, r, n)) return null; pos(p, 'Investment'); need(n > 0 && n <= 100, 'Years should be between 0 and 100.'); need(r >= 0 && r <= 100, 'Use a return between 0 and 100.');
      const m = Math.round(n * 12), i = r / 1200, fv = i ? p * (((1 + i) ** m - 1) / i) * (1 + i) : p * m;
      return h('div', {}, rows([['Estimated value', inr(fv), true], ['You invest', inr(p * m)], ['Estimated gain', inr(fv - p * m)]]), h('p', { class: 'fine' }, 'An estimate at a steady return. Real market returns vary and are not guaranteed.'));
    } }),
  'gst-calculator': root => calc(root, {
    fields: [{ id: 'a', label: 'Amount (₹)', type: 'number', min: 0 }, { id: 'r', label: 'GST rate (%)', type: 'number', min: 0, value: 18, hint: 'Check the current rate for your goods or service' }, { id: 'm', label: 'The amount', type: 'select', options: [['add', 'Does not include GST'], ['sub', 'Already includes GST']] }],
    compute: ({ a, r, m }) => {
      if (!ok(a, r)) return null; need(a >= 0 && r >= 0, 'Use positive numbers.');
      const base = m === 'add' ? a : a / (1 + r / 100), tax = base * r / 100;
      return [[m === 'add' ? 'Total with GST' : 'Price before GST', inr(m === 'add' ? base + tax : base), true], ['GST', inr(tax)], ['CGST + SGST', `${inr(tax / 2)} each`], ['Full amount', inr(base + tax)]];
    } }),
  'discount-calculator': root => calc(root, {
    fields: [{ id: 'p', label: 'Original price (₹)', type: 'number', min: 0 }, { id: 'd', label: 'Discount (%)', type: 'number', min: 0, max: 100 }, { id: 'e', label: 'Extra discount (%)', type: 'number', value: 0, min: 0, max: 100, hint: 'Applied after the first' }],
    compute: ({ p, d, e }) => { if (!ok(p, d)) return null; e = e || 0; need(p >= 0 && d >= 0 && d <= 100 && e >= 0 && e <= 100, 'Discounts should be between 0 and 100.'); const f = p * (1 - d / 100) * (1 - e / 100); return [['You pay', inr(f), true], ['You save', inr(p - f)], ...(p ? [['Overall discount', num((p - f) / p * 100, 2) + '%']] : [])]; } }),
  'bmi-calculator': root => calc(root, {
    fields: [{ id: 'w', label: 'Weight (kg)', type: 'number', min: 0 }, { id: 'h', label: 'Height (cm)', type: 'number', min: 0 }],
    compute: v => {
      if (!ok(v.w, v.h)) return null; pos(v.w, 'Weight'); need(v.h >= 50 && v.h <= 260, 'Enter height in centimetres, for example 170.');
      const m2 = (v.h / 100) ** 2, b = v.w / m2;
      return h('div', {}, rows([['BMI', b.toFixed(1), true], ['WHO adult range', b < 18.5 ? 'Underweight' : b < 25 ? 'Healthy weight' : b < 30 ? 'Overweight' : 'Obese'], ['Healthy weight at this height', `${(18.5 * m2).toFixed(1)} to ${(24.9 * m2).toFixed(1)} kg`]]),
        h('p', { class: 'fine' }, 'For adults only, and a rough guide rather than a diagnosis. Lower cut-offs are often used for South Asian adults, so ask a doctor.'));
    } }),
  'unit-converter': root => {
    const kinds = Object.keys(UNITS), names = Object.keys(UNITS.Length);
    const f = calc(root, {
      fields: [{ id: 'k', label: 'Measure', type: 'select', options: kinds, wide: true }, { id: 'x', label: 'Value', type: 'number', value: 1, wide: true }, { id: 'a', label: 'From', type: 'select', options: names, value: 'Inch' }, { id: 'b', label: 'To', type: 'select', options: names, value: 'Centimetre' }],
      compute: ({ k, x, a, b }) => { const U = UNITS[k]; if (!ok(x) || !(a in U) || !(b in U)) return null; const r = k === 'Temperature' ? temp(x, a, b) : x * U[a] / U[b]; return [[`${x} ${a} =`, `${Number(r.toPrecision(9))} ${b}`, true]]; } });
    f.inputs.k.addEventListener('input', () => { const u = Object.keys(UNITS[f.inputs.k.value]); for (const s of ['a', 'b']) f.inputs[s].replaceChildren(...u.map(n => h('option', { value: n }, n))); f.inputs.b.selectedIndex = 1; f.changed(); });
  },
};
