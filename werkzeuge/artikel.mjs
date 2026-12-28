// Holt einen Artikel und zeigt nur seinen Text: node werkzeuge/artikel.mjs https://…
// Damit lässt sich prüfen, ob er ohne Anmeldung ganz lesbar ist und wie lange man dafür braucht.
const WOERTER_PRO_MINUTE = 230;

const antwort = await fetch(process.argv[2], { signal: AbortSignal.timeout(20_000), headers: { 'user-agent': 'Mozilla/5.0', accept: 'text/html' } });
const seite = (await antwort.text()).replace(/<(script|style|noscript|svg|nav|footer|form)\b[\s\S]*?<\/\1>/gi, '');

const ZEICHEN = { nbsp: ' ', amp: '&', quot: '"', lt: '<', gt: '>', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', bdquo: '„', ndash: '–', mdash: '—', hellip: '…', auml: 'ä', ouml: 'ö', uuml: 'ü', Auml: 'Ä', Ouml: 'Ö', Uuml: 'Ü', szlig: 'ß' };
const alsText = (html) => html
  .replace(/<[^>]+>/g, '')
  .replace(/&#x([0-9a-f]+);/gi, (_, zahl) => String.fromCodePoint(parseInt(zahl, 16)))
  .replace(/&#(\d+);/g, (_, zahl) => String.fromCodePoint(Number(zahl)))
  .replace(/&(\w+);/g, (ganz, name) => ZEICHEN[name] ?? ganz)
  .replace(/\s+/g, ' ').trim();

const titel = alsText(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(seite)?.[1] ?? '');
const absaetze = [...seite.matchAll(/<(p|h2|h3|li|blockquote)\b[^>]*>([\s\S]*?)<\/\1>/gi)].map(([, , html]) => alsText(html)).filter((text) => text.length > 60);
const woerter = absaetze.join(' ').split(' ').length;

console.log(`Status ${antwort.status} · ${titel}\n${woerter} Wörter, etwa ${Math.round(woerter / WOERTER_PRO_MINUTE)} Minuten\n`);
console.log(absaetze.join('\n'));
