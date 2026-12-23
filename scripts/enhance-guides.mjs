// Runs after prerender. public/guides/*.html come from the guide generator (finoracalc-guides/build.py); this step adds
// what that generator does not write: search title, short answer box, FAQPage JSON-LD taken from the visible FAQ,
// social image, Meta pixel and direct calculator links. Safe to run twice.
import fs from 'node:fs';
import path from 'node:path';

const dist = path.resolve(import.meta.dirname, '..', 'dist');
const SITE = 'https://finoracalc.tech';
export const MODIFIED = '2026-12-24';

// answer: one or two sentences a reader (or an answer engine) can quote without the rest of the page.
const GUIDES = {
  'compound-interest-formula': { calc: '/compound-interest/', title: 'Compound Interest Formula: A = P(1 + r/n)^(nt) Explained',
    answer: 'The compound interest formula is A = P × (1 + r/n)^(n·t). For example, $10,000 at 7% a year compounded monthly grows to about $20,097 in 10 years without any extra deposits.' },
  'roi-formula': { calc: '/roi/', title: 'ROI Formula: How to Calculate Return on Investment',
    answer: 'The ROI formula is ROI = (final value − initial investment) ÷ initial investment × 100. For example, $10,000 that becomes $12,500 is a net profit of $2,500 and a return on investment of 25%.' },
  'loan-payment-formula': { calc: '/loan/', title: 'Loan Payment Formula: Monthly Payment With Examples',
    answer: 'The monthly loan payment is M = P × i ÷ (1 − (1 + i)^(−n)), where i is the annual rate divided by 12 and n is the number of payments. For example, $200,000 at 6.5% for 30 years costs about $1,264 a month.' },
  'inflation-purchasing-power': { calc: '/inflation/', title: 'Inflation Formula: Future Cost and Purchasing Power',
    answer: 'Future cost = amount today × (1 + inflation rate)^years, and dividing by the same factor turns a future sum into today’s money. For example, at 3% inflation $1,000 of goods costs about $1,344 in 10 years.' },
  'retirement-savings-goal': { calc: '/retirement/', title: 'Retirement Savings Goal: How Much Do You Need to Save?',
    answer: 'Divide the yearly income you need from savings by your withdrawal rate. For example, $40,000 a year at a 4% withdrawal rate needs about $1,000,000; the 4% rate is a planning convention, not a guarantee.' },
  'savings-goal-planning': { calc: '/savings-goal/', title: 'Savings Goal Formula: Monthly Deposit for a Target Date',
    answer: 'Monthly deposit = (target − starting balance × (1+i)^m) × i ÷ ((1+i)^m − 1). For example, reaching $50,000 in 10 years from $5,000 at 5% takes about $269 a month.' },
  'tip-and-split': { calc: '/tip/', title: 'How to Calculate a Tip and Split the Bill Fairly',
    answer: 'Tip = bill × tip percentage ÷ 100, and each share is (bill + tip) ÷ people. For example, a $120 bill with a 15% tip comes to $138, or $34.50 each for four people.' },
  'break-even-units': { calc: '/break-even/', title: 'Break-Even Point Formula in Units and Revenue',
    answer: 'Break-even units = fixed costs ÷ (price − variable cost per unit). For example, $12,000 of fixed costs with a $20 price and an $8 variable cost breaks even at 1,000 units, or $20,000 of revenue.' },
};

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const text = h => h.replace(/<[^>]+>/g, '').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const image = `<meta property="og:image" content="${SITE}/og-image.png"/><meta property="og:image:width" content="1200"/><meta property="og:image:height" content="630"/><meta name="twitter:card" content="summary_large_image"/>`;
const pixel = '<script src="/meta-pixel.js" defer></script>';
const boxCss = '<style id="fg-answer">.fg .answer{border-left:4px solid #b91c1c;background:#fff7f7;padding:.8rem 1rem;margin:0 0 1.2rem}.fg .answer p{margin:0}.fg code{overflow-wrap:anywhere}</style>';
const must = (h, re, val, what) => { if (!re.test(h)) throw new Error('guide pattern missing: ' + what); return h.replace(re, () => val); };

const names = fs.readdirSync(path.join(dist, 'guides')).filter(f => f.endsWith('.html') && f !== 'index.html').map(f => f.slice(0, -5));
for (const n of names) if (!GUIDES[n]) throw new Error('add an answer for guide ' + n);

for (const [slug, g] of Object.entries(GUIDES)) {
  const file = path.join(dist, 'guides', slug + '.html');
  let h = fs.readFileSync(file, 'utf8');
  if (h.includes('id="fg-answer"')) continue;
  const faqAt = h.indexOf('<h2>FAQ</h2>');
  const faq = faqAt < 0 ? [] : [...h.slice(faqAt, h.indexOf('<nav class="rel"')).matchAll(/<h3>([\s\S]*?)<\/h3>\s*<p>([\s\S]*?)<\/p>/g)].map(m => [text(m[1]), text(m[2])]);
  if (!faq.length) throw new Error('no FAQ in ' + slug);
  h = must(h, /<title>[\s\S]*?<\/title>/, `<title>${esc(g.title)}</title>`, 'title');
  h = must(h, /<meta property="og:title" content="[^"]*"\/>/, `<meta property="og:title" content="${esc(g.title)}"/>`, 'og:title');
  h = h.replaceAll('"dateModified": "2026-12-09"', `"dateModified": "${MODIFIED}"`).replace('Updated 2026-12-09', 'Updated ' + MODIFIED);
  h = must(h, /href="\/\?calculator=[^"]*"/, `href="${g.calc}"`, 'calculator link');
  h = must(h, /(<p class="meta">[\s\S]*?<\/p>)/, h.match(/<p class="meta">[\s\S]*?<\/p>/)[0] + `\n<div class="answer"><p><strong>Short answer:</strong> ${esc(g.answer)}</p></div>`, 'meta line');
  const extra = ld({ '@context': 'https://schema.org', '@type': 'FAQPage', '@id': `${SITE}/guides/${slug}#faq`, mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
  h = h.replace('</head>', () => image + extra + boxCss + (h.includes('meta-pixel.js') ? '' : pixel) + '</head>');
  fs.writeFileSync(file, h);
}

{
  const file = path.join(dist, 'guides', 'index.html');
  let h = fs.readFileSync(file, 'utf8');
  if (!h.includes('og:image')) {
    const title = h.match(/<title>([\s\S]*?)<\/title>/)[1];
    const desc = 'The formula behind each Finora calculator, with worked examples: compound interest, ROI, loan payments, inflation, retirement, savings goals and break-even.';
    h = must(h, /<meta name="description" content="[^"]*"\/>/, `<meta name="description" content="${esc(desc)}"/>`, 'index description');
    const list = [...h.matchAll(/<li><a href="(\/guides\/[^"]+)">([\s\S]*?)<\/a>/g)].map((m, i) => ({ '@type': 'ListItem', position: i + 1, name: text(m[2]), url: SITE + m[1] }));
    const graph = { '@context': 'https://schema.org', '@graph': [
      { '@type': 'CollectionPage', '@id': `${SITE}/guides/#page`, url: `${SITE}/guides/`, name: 'Formula guides', description: desc, inLanguage: 'en', dateModified: MODIFIED, mainEntity: { '@type': 'ItemList', itemListElement: list } },
      { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Finora', item: `${SITE}/` }, { '@type': 'ListItem', position: 2, name: 'Guides', item: `${SITE}/guides/` }] }] };
    const ga = fs.readFileSync(path.join(dist, 'guides', 'roi-formula.html'), 'utf8').match(/<script async src="https:\/\/www\.googletagmanager\.com[\s\S]*?<\/script><script>[\s\S]*?<\/script>/)[0];
    h = h.replace('</head>', () => `<meta property="og:type" content="website"/><meta property="og:site_name" content="Finora"/><meta property="og:title" content="${title}"/><meta property="og:description" content="${esc(desc)}"/><meta property="og:url" content="${SITE}/guides/"/>${image}${ld(graph)}${ga}${h.includes('meta-pixel.js') ? '' : pixel}</head>`);
    fs.writeFileSync(file, h);
  }
}
console.log(`enhanced ${names.length} guides + index`);
