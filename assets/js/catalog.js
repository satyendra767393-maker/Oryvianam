// Single source of truth for every tool: the home page, tool pages, search and
// AI Angel all read from here. [slug, name, description, extra search words]
export const CATEGORIES = [
  { id: 'pdf', name: 'PDF', blurb: 'Join, split, stamp and convert documents.', tools: [
    ['merge-pdf', 'Merge PDF', 'Join several PDFs into one file, in your order.', 'combine join documents'],
    ['extract-pdf-pages', 'Extract PDF pages', 'Keep only the pages you need, or split every page.', 'split separate'],
    ['delete-pdf-pages', 'Delete PDF pages', 'Remove unwanted pages from a document.', 'remove'],
    ['rotate-pdf', 'Rotate PDF', 'Turn sideways or upside-down pages the right way.', 'turn sideways'],
    ['compress-pdf', 'Compress PDF', 'Shrink scanned PDFs for uploads and email.', 'reduce size smaller mb kb'],
    ['images-to-pdf', 'Images to PDF', 'Turn photos or scans into a single PDF.', 'jpg png photo scan convert'],
    ['pdf-to-images', 'PDF to images', 'Save each page as a JPG or PNG.', 'jpg png convert photo'],
    ['pdf-to-text', 'PDF to text', 'Pull the selectable text out of a PDF.', 'copy extract words'],
    ['pdf-page-numbers', 'Add page numbers', 'Number the pages of a PDF.', 'pdf numbering'],
    ['watermark-pdf', 'Watermark PDF', 'Stamp text across every page.', 'stamp confidential draft'],
  ]},
  { id: 'image', name: 'Image', blurb: 'Resize, crop and convert photos on your device.', tools: [
    ['compress-image', 'Compress image', 'Bring a photo under a target size in KB.', 'reduce size smaller 50kb 100kb form upload photo signature'],
    ['resize-image', 'Resize image', 'Set exact pixel dimensions.', 'width height pixels photo dimensions'],
    ['crop-image', 'Crop image', 'Drag to crop, free-form or to a set ratio.', 'cut square photo passport'],
    ['convert-image', 'Convert image', 'Change between JPG, PNG and WebP.', 'format jpg png webp'],
    ['rotate-image', 'Rotate or flip image', 'Turn or mirror a picture.', 'mirror turn photo'],
    ['image-color-picker', 'Image colour picker', 'Tap any point to read its colour code.', 'color hex rgb eyedropper'],
    ['image-to-base64', 'Image to Base64', 'Get a data URI for HTML or CSS.', 'encode embed'],
  ]},
  { id: 'text', name: 'Text', blurb: 'Count, clean and reshape writing.', tools: [
    ['word-counter', 'Word counter', 'Words, characters, sentences and reading time.', 'count letters essay length'],
    ['uppercase', 'Uppercase converter', 'Convert text into capital letters.', 'capital caps case'],
    ['lowercase', 'Lowercase converter', 'Convert text into small letters.', 'small case'],
    ['title-case', 'Title case converter', 'Capitalise the first letter of each word.', 'heading capital'],
    ['sentence-case', 'Sentence case', 'Capitalise the start of each sentence.', 'capital fix caps'],
    ['remove-extra-spaces', 'Space remover', 'Strip extra spaces from text.', 'clean whitespace'],
    ['remove-line-breaks', 'Line break remover', 'Join broken lines into flowing text.', 'newline paragraph clean'],
    ['reverse-text', 'Reverse text', 'Flip text back to front.', 'backwards mirror'],
    ['find-and-replace', 'Find and replace', 'Swap a word or phrase everywhere at once.', 'change substitute'],
    ['sort-lines', 'Sort and dedupe lines', 'Alphabetise a list and drop duplicates.', 'alphabetical order duplicate unique list'],
    ['compare-text', 'Compare text', 'See which lines changed between two drafts.', 'diff difference'],
    ['text-to-speech', 'Text to speech', 'Hear your text read aloud.', 'voice audio listen speak read'],
  ]},
  { id: 'calculator', name: 'Calculator', blurb: 'Money, dates, health and conversions.', tools: [
    ['scientific-calculator', 'Scientific calculator', 'Type an expression, with powers and trig.', 'math sin cos sqrt'],
    ['percentage-calculator', 'Percentage calculator', 'Percent of, what percent, and change.', 'percent increase decrease'],
    ['age-calculator', 'Age calculator', 'Exact age in years, months and days.', 'birthday date of birth dob'],
    ['date-difference', 'Date difference', 'Count the days between two dates.', 'days between duration'],
    ['emi-calculator', 'EMI calculator', 'Monthly loan payment and total interest.', 'loan interest bank home car'],
    ['sip-calculator', 'SIP calculator', 'Estimate the growth of a monthly investment.', 'mutual fund investment returns'],
    ['gst-calculator', 'GST calculator', 'Add or remove GST from an amount.', 'tax invoice cgst sgst'],
    ['discount-calculator', 'Discount calculator', 'Sale price and how much you save.', 'offer sale price'],
    ['bmi-calculator', 'BMI calculator', 'Body mass index from height and weight.', 'weight health body'],
    ['unit-converter', 'Unit converter', 'Length, weight, area, volume, data, temperature.', 'cm inch kg pound acre celsius fahrenheit'],
  ]},
  { id: 'qr', name: 'QR', blurb: 'Make and read codes.', tools: [
    ['qr-code-generator', 'QR code generator', 'Make a QR code for a link or text.', 'link url create'],
    ['upi-qr-code', 'UPI payment QR', 'A code customers can scan to pay you.', 'payment gpay phonepe paytm money'],
    ['wifi-qr-code', 'Wi-Fi QR code', 'Let guests join your network by scanning.', 'wifi password network'],
    ['contact-qr-code', 'Contact QR code', 'Share your phone and email as a scannable card.', 'vcard business card phone'],
    ['qr-code-scanner', 'QR code scanner', 'Read a code from a photo or your camera.', 'read decode camera'],
  ]},
  { id: 'seo', name: 'SEO', blurb: 'Help pages get found and shared.', tools: [
    ['meta-tag-generator', 'Meta tag generator', 'Search and social tags with a live preview.', 'open graph og description google preview'],
    ['keyword-density', 'Keyword density', 'See which words a page leans on.', 'frequency words count'],
    ['slug-generator', 'Slug generator', 'Turn a headline into a clean URL.', 'url permalink'],
    ['utm-builder', 'UTM link builder', 'Tag campaign links for analytics.', 'campaign tracking google analytics'],
    ['robots-txt-generator', 'Robots.txt generator', 'Tell crawlers where they may go.', 'crawler block bot'],
    ['sitemap-generator', 'Sitemap generator', 'Build sitemap.xml from a list of URLs.', 'xml google index'],
  ]},
  { id: 'developer', name: 'Developer', blurb: 'Format, encode and inspect.', tools: [
    ['json-formatter', 'JSON formatter', 'Format, minify and validate JSON.', 'beautify validate lint pretty'],
    ['base64', 'Base64 encoder', 'Encode or decode Base64 text.', 'decode encode'],
    ['url-encoder', 'URL encoder', 'Encode or decode URL components.', 'decode percent'],
    ['html-entities', 'HTML entities', 'Escape or unescape HTML.', 'escape encode'],
    ['password-generator', 'Password generator', 'Strong random passwords, made on your device.', 'secure random'],
    ['uuid-generator', 'UUID generator', 'Random version 4 identifiers.', 'guid id random'],
    ['hash-generator', 'Hash generator', 'SHA-1, SHA-256, SHA-384 and SHA-512.', 'checksum sha digest'],
    ['timestamp-converter', 'Timestamp converter', 'Unix time to readable date, and back.', 'epoch unix date'],
    ['regex-tester', 'Regex tester', 'Try a pattern and see every match.', 'regular expression'],
    ['jwt-decoder', 'JWT decoder', 'Read the header and payload of a token.', 'token json web'],
    ['color-converter', 'Colour converter', 'HEX, RGB and HSL with contrast check.', 'color css hex rgb hsl'],
  ]},
  { id: 'education', name: 'Education', blurb: 'For marks, study and practice.', tools: [
    ['cgpa-to-percentage', 'CGPA to percentage', 'Convert using your board or university factor.', 'cbse grade marks'],
    ['gpa-calculator', 'GPA calculator', 'Credit-weighted grade point average.', 'sgpa grade semester credits'],
    ['marks-percentage', 'Marks percentage', 'Total several subjects at once.', 'exam result score'],
    ['attendance-calculator', 'Attendance calculator', 'How many classes to attend, or can miss.', '75 percent college classes bunk'],
    ['study-timer', 'Study timer', 'Focus and break sessions, on repeat.', 'pomodoro focus clock'],
    ['typing-test', 'Typing test', 'Measure your speed and accuracy.', 'wpm speed keyboard practice'],
    ['multiplication-table', 'Multiplication table', 'Any table, ready to read or print.', 'maths tables times'],
    ['roman-numerals', 'Roman numerals', 'Convert numbers to numerals and back.', 'number'],
    ['quadratic-solver', 'Quadratic solver', 'Roots of ax² + bx + c, with the working.', 'equation algebra maths'],
  ]},
];

export const TOOLS = CATEGORIES.flatMap(c =>
  c.tools.map(([slug, name, desc, words]) => ({ slug, name, desc, words, cat: c.id, catName: c.name })));

const STOP = new Set('a an the i my to in into of for and or is it want need how do can make me please with from on'.split(' '));

/** Rank tools for a query; tolerant of whole sentences like "photo under 50 kb". */
export function searchTools(query) {
  const all = query.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').filter(Boolean);
  const terms = all.filter(t => !STOP.has(t));
  const use = terms.length ? terms : all;
  if (!use.length) return TOOLS;
  const scored = TOOLS.map(t => {
    const name = t.name.toLowerCase(), rest = `${t.desc} ${t.words} ${t.catName}`.toLowerCase();
    let score = 0, hits = 0;
    for (const w of use) {
      const re = new RegExp('(^|[^\\p{L}\\p{N}])' + w, 'u');
      const s = re.test(name) ? 4 : re.test(rest) ? 2 : 0;
      if (s) hits++;
      score += s;
    }
    return { t, score, hits };
  }).filter(x => x.hits);
  const best = Math.max(0, ...scored.map(x => x.hits));
  return scored.filter(x => x.hits === best).sort((a, b) => b.score - a.score).map(x => x.t);
}
