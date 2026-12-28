// Prüft Kartendateien. Fehlerhafte Karten werden übersprungen und gemeldet.
//
// Aus jeder Karte werden nur die bekannten Felder übernommen. So kann sich der Rest
// der App darauf verlassen, dass alles da ist und den richtigen Typ hat.

const ARTEN = ['artikel', 'wissen'];

// Nimmt den Inhalt einer Datei, gibt { karten, fehler } zurück.
export function pruefeDatei(daten) {
  if (!istObjekt(daten) || daten.format !== 'wissensfeed') {
    return { karten: [], fehler: ['Das ist keine Wissens-Feed-Datei.'] };
  }
  if (daten.version !== 1) {
    return { karten: [], fehler: [`Version ${daten.version} des Kartenformats kennt die App noch nicht.`] };
  }
  if (!Array.isArray(daten.cards)) {
    return { karten: [], fehler: ['Die Kartenliste „cards“ fehlt.'] };
  }

  const karten = new Map();
  const fehler = [];
  daten.cards.forEach((roh, i) => {
    const { karte, probleme } = pruefeKarte(roh);
    if (probleme.length === 0 && karten.has(karte.id)) probleme.push(`die id „${karte.id}“ gibt es doppelt`);
    if (probleme.length === 0) karten.set(karte.id, karte);
    else fehler.push(`Karte ${i + 1}${benenne(roh)} übersprungen: ${probleme.join(', ')}.`);
  });
  return { karten: [...karten.values()], fehler };
}

function pruefeKarte(roh) {
  const probleme = [];
  if (!istObjekt(roh)) return { probleme: ['kein gültiger Eintrag'] };

  // Kleine Helfer: Wert prüfen, bei Bedarf ein Problem notieren.
  const text = (wert, feld) => {
    if (typeof wert === 'string' && wert.trim()) return wert.trim();
    probleme.push(`„${feld}“ fehlt oder ist kein Text`);
  };
  const liste = (wert, feld, pruefe, mindestens = 0) => {
    const eintraege = wert ?? [];
    if (Array.isArray(eintraege) && eintraege.length >= mindestens) {
      return eintraege.map((eintrag, i) => pruefe(eintrag, `${feld} ${i + 1}`));
    }
    probleme.push(`„${feld}“ fehlt oder ist unvollständig`);
  };
  const minuten = (wert) => (Number.isFinite(wert) && wert > 0 ? Math.round(wert) : null);

  const quelle = (wert) => {
    if (!istObjekt(wert)) return void probleme.push('„source“ fehlt');
    if (!istWebadresse(wert.url)) probleme.push('„source.url“ ist keine gültige Webadresse');
    return {
      title: text(wert.title, 'source.title'),
      publication: text(wert.publication, 'source.publication'),
      platform: typeof wert.platform === 'string' ? wert.platform.trim() : '',
      url: wert.url,
      language: typeof wert.language === 'string' ? wert.language : '', // z. B. "en"
      minutes: minuten(wert.minutes),
      paywall: wert.paywall === true,
    };
  };

  const baustein = (wert, feld) => {
    switch (wert?.t) {
      case 'h':
      case 'p':
      case 'easy':
        return { t: wert.t, text: text(wert.text, feld) };
      case 'check':
        return { t: 'check', label: wert.label ? text(wert.label, feld) : 'Einordnung', text: text(wert.text, feld) };
      case 'ul':
      case 'ol':
        return { t: wert.t, items: liste(wert.items, feld, text, 1) };
      default:
        probleme.push(`„${feld}“ hat einen unbekannten Typ`);
    }
  };

  const quizfrage = (wert, feld) => {
    const options = liste(wert?.options, `${feld} options`, text, 2);
    if (!Number.isInteger(wert?.answer) || !options?.[wert.answer]) {
      probleme.push(`„${feld}“ hat keine gültige Antwort`);
    }
    return { q: text(wert?.q, feld), options, answer: wert?.answer };
  };

  if (!ARTEN.includes(roh.kind)) probleme.push('„kind“ ist unbekannt');
  // Wissenskarten aus eigenen Notizen haben später keinen Originalartikel.
  const brauchtQuelle = roh.kind !== 'wissen' || roh.source != null;

  // Die Texte einer Karte. "vor" steht in Fehlermeldungen, z. B. "en.blurb".
  const texte = (wert, vor) => ({
    typeLabel: text(wert.typeLabel, `${vor}typeLabel`),
    bullets: liste(wert.bullets, `${vor}bullets`, text, 1),
    blurb: text(wert.blurb, `${vor}blurb`),
    explanation: {
      minutes: minuten(wert.explanation?.minutes),
      blocks: liste(wert.explanation?.blocks, `${vor}explanation.blocks`, baustein, 1),
    },
    terms: liste(wert.terms, `${vor}terms`, text),
    quiz: liste(wert.quiz, `${vor}quiz`, quizfrage),
    review: liste(wert.review, `${vor}review`, (eintrag, feld) => ({ q: text(eintrag?.q, feld), a: text(eintrag?.a, feld) })),
  });

  const karte = {
    id: text(roh.id, 'id'),
    kind: roh.kind,
    created: typeof roh.created === 'string' ? roh.created : '',
    topic: text(roh.topic, 'topic'),
    subtopic: typeof roh.subtopic === 'string' ? roh.subtopic.trim() : '',
    type: typeof roh.type === 'string' ? roh.type : '',
    title: text(roh.title, 'title'),
    source: brauchtQuelle ? quelle(roh.source) : null,
    ...texte(roh, ''),
    related: liste(roh.related, 'related', text),
    flags: liste(roh.flags, 'flags', text),
    art: typeof roh.art === 'string' ? roh.art : '', // Name eines Motivs, freiwillig
    en: istObjekt(roh.en) ? texte(roh.en, 'en.') : null, // Englische Fassung, freiwillig
  };
  return { karte, probleme: [...new Set(probleme)] };
}

function istObjekt(wert) {
  return typeof wert === 'object' && wert !== null && !Array.isArray(wert);
}

// Nur http(s): verhindert, dass ein Link wie "javascript:…" Code ausführt.
function istWebadresse(wert) {
  return typeof wert === 'string' && URL.canParse(wert) && ['https:', 'http:'].includes(new URL(wert).protocol);
}

function benenne(roh) {
  const name = roh?.title ?? roh?.id;
  return typeof name === 'string' && name ? ` („${name.slice(0, 60)}“)` : '';
}
