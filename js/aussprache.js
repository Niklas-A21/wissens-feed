// Schreibt Abkürzungen aus, bevor vorgelesen wird. Ohne Oberfläche, damit es sich leicht prüfen lässt.

// Die meisten Stimmen lesen „v. Chr.“ Buchstabe für Buchstabe vor. Ein Punkt am Satzende geht dabei nicht verloren.
const ABKUERZUNGEN = {
  de: {
    'v. Chr.': 'vor Christus', 'n. Chr.': 'nach Christus', 'v. u. Z.': 'vor unserer Zeit', 'z. B.': 'zum Beispiel', 'd. h.': 'das heißt', 'u. a.': 'unter anderem',
    'z. T.': 'zum Teil', 'u. Ä.': 'und Ähnliches', 'o. Ä.': 'oder Ähnliches', 'i. d. R.': 'in der Regel', 'usw.': 'und so weiter', 'etc.': 'et cetera', 'bzw.': 'beziehungsweise',
    'ca.': 'zirka', 'vgl.': 'vergleiche', 'evtl.': 'eventuell', 'ggf.': 'gegebenenfalls', 'sog.': 'sogenannte', 'Nr.': 'Nummer', 'Dr.': 'Doktor', 'Prof.': 'Professor', 'St.': 'Sankt',
    'Jh.': 'Jahrhundert', 'Jhd.': 'Jahrhundert', 'Mio.': 'Millionen', 'Mrd.': 'Milliarden', 'Min.': 'Minuten', 'Std.': 'Stunden',
  },
  en: {
    'e.g.': 'for example', 'i.e.': 'that is', 'etc.': 'et cetera', 'vs.': 'versus', 'c.': 'around', 'ca.': 'around', 'No.': 'number', 'Dr': 'Doctor', 'Prof': 'Professor', 'St': 'Saint',
    'BC': 'B C', 'BCE': 'B C E', 'AD': 'A D', 'CE': 'C E',
  },
};
const ZEICHEN = {
  de: { '%': 'Prozent', '€': 'Euro', '$': 'Dollar', '&': 'und', '°C': 'Grad', 'km/h': 'Kilometer pro Stunde', km: 'Kilometer', cm: 'Zentimeter', mm: 'Millimeter', kg: 'Kilogramm' },
  en: { '%': 'per cent', '&': 'and', '°C': 'degrees', 'km/h': 'kilometres per hour', km: 'kilometres', cm: 'centimetres', mm: 'millimetres', kg: 'kilograms' },
};
// Kurzwörter, die man wie ein Wort spricht. Und „MIT“, das sonst wie das Wort „mit“ klingt.
const KURZWOERTER = { 'HI-SEAS': 'Hai Sies', PLATO: 'Plato', FOMO: 'Fomo', JSTOR: 'Jay-Stor', MIT: 'M I T' };

const VOR_ZAHLEN = ['No.', 'c.', 'Nr.']; // „No.“ allein ist im Englischen ein ganzer Satz.

const maskiere = (text) => text.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
// Zwischen den Teilen darf ein normales, ein geschütztes, ein schmales oder gar kein Leerzeichen stehen.
const alsMuster = (kurz) => maskiere(kurz).replaceAll(' ', '[ \\u00a0\\u202f]?');
const laengsteZuerst = (liste) => Object.entries(liste).sort(([a], [b]) => b.length - a.length);

const regeln = Object.fromEntries(Object.keys(ABKUERZUNGEN).map((sprache) => [sprache, [
  ...laengsteZuerst(ABKUERZUNGEN[sprache]).map(([kurz, lang]) => [new RegExp(`(?<![\\p{L}\\d.])${alsMuster(kurz)}${VOR_ZAHLEN.includes(kurz) ? '(?=\\s?\\d)' : '(?![\\p{L}])'}`, 'gu'), (fund, stelle, ganz) => lang + (endetHier(fund, ganz.slice(stelle + fund.length)) ? '.' : '')]),
  ...laengsteZuerst(ZEICHEN[sprache]).map(([kurz, lang]) => [new RegExp(`${/^[a-z]/.test(kurz) ? '(?<=\\d)' : ''}[ \\u00a0\\u202f]?${maskiere(kurz)}(?![\\p{L}/])`, 'gu'), () => ` ${lang}`]),
  ...laengsteZuerst(sprache === 'de' ? KURZWOERTER : { 'HI-SEAS': 'High Seas', PLATO: 'Plato', JSTOR: 'Jay-Stor' }).map(([kurz, lang]) => [new RegExp(`(?<![\\p{L}\\d])${kurz}(?![\\p{L}\\d])`, 'gu'), () => lang]),
]]));

// Der Punkt der Abkürzung war zugleich das Satzende, wenn danach der Absatz aufhört.
const endetHier = (fund, danach) => fund.endsWith('.') && /^[“”"’)]*\s*$/.test(danach);

export function zumVorlesen(text, sprache) {
  // „75 000“ mit Lücke würde als zwei Zahlen gelesen.
  const zahlen = text.replace(/(?<![\d.,])(\d{1,3})((?:[ \u00a0\u202f]\d{3})+)(?!\d)/g, (_, vorn, rest) => vorn + rest.replace(/\s/g, sprache === 'en' ? ',' : '.'));
  return (regeln[sprache] ?? []).reduce((satz, [muster, ersatz]) => satz.replace(muster, ersatz), zahlen);
}
