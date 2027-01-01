// Prüft Dateien mit Karten, Fakten, Zeitpunkten und Wörtern. Fehlerhafte Einträge werden übersprungen und gemeldet.
//
// Aus jeder Karte werden nur die bekannten Felder übernommen. So kann sich der Rest
// der App darauf verlassen, dass alles da ist und den richtigen Typ hat.

const ARTEN = ['artikel', 'wissen'];

// Nimmt den Inhalt einer Datei, gibt { karten, fakten, zeitpunkte, woerter, fehler } zurück.
export function pruefeDatei(daten) {
  if (!istObjekt(daten) || daten.format !== 'wissensfeed') {
    return { karten: [], fakten: [], zeitpunkte: [], woerter: [], fehler: ['Das ist keine Wissens-Feed-Datei.'] };
  }
  if (daten.version !== 1) {
    return { karten: [], fakten: [], zeitpunkte: [], woerter: [], fehler: [`Version ${daten.version} des Kartenformats kennt die App noch nicht.`] };
  }
  if (![daten.cards, daten.facts, daten.times, daten.words].some(Array.isArray)) {
    return { karten: [], fakten: [], zeitpunkte: [], woerter: [], fehler: ['Die Liste „cards“, „facts“, „times“ oder „words“ fehlt.'] };
  }

  const fehler = [];
  const sammle = (liste, name, pruefe) => {
    const gute = new Map();
    (Array.isArray(liste) ? liste : []).forEach((roh, i) => {
      const { eintrag, probleme } = pruefe(roh);
      if (probleme.length === 0 && gute.has(eintrag.id)) probleme.push(`die id „${eintrag.id}“ gibt es doppelt`);
      if (probleme.length === 0) gute.set(eintrag.id, eintrag);
      else fehler.push(`${name} ${i + 1}${benenne(roh)} übersprungen: ${probleme.join(', ')}.`);
    });
    return [...gute.values()];
  };
  return {
    karten: sammle(daten.cards, 'Karte', pruefeKarte), fakten: sammle(daten.facts, 'Fakt', pruefeFakt),
    zeitpunkte: sammle(daten.times, 'Zeitpunkt', pruefeZeitpunkt),
    woerter: sammle(daten.words, 'Wort', pruefeWort), fehler,
  };
}

// Ein Zeitpunkt ist aufgebaut wie ein Fakt und hat dazu ein Jahr. Negative Jahre liegen vor Christus.
function pruefeZeitpunkt(roh) {
  const { eintrag, probleme } = pruefeFakt(roh);
  if (!eintrag) return { probleme };
  const istJahr = (wert) => Number.isInteger(wert) && wert >= -3000 && wert <= 2030;
  if (!istJahr(roh.year)) probleme.push('„year“ ist kein gültiges Jahr');
  if (roh.end != null && !istJahr(roh.end)) probleme.push('„end“ ist kein gültiges Jahr');
  Object.assign(eintrag, {
    kind: roh.kind === 'person' ? 'person' : 'ereignis', year: roh.year, end: roh.end ?? null, circa: roh.circa === true,
    hint: typeof roh.hint === 'string' ? roh.hint.trim() : '',
  });
  return { eintrag, probleme };
}

function pruefeFakt(roh) {
  if (!istObjekt(roh)) return { probleme: ['kein gültiger Eintrag'] };
  const probleme = [];
  const text = (wert, feld) => {
    if (typeof wert === 'string' && wert.trim()) return wert.trim();
    probleme.push(`„${feld}“ fehlt oder ist kein Text`);
  };
  if (!istWebadresse(roh.source?.url)) probleme.push('„source.url“ ist keine gültige Webadresse');
  const eintrag = {
    id: text(roh.id, 'id'), topic: text(roh.topic, 'topic'), title: text(roh.title, 'title'), text: text(roh.text, 'text'),
    source: { title: text(roh.source?.title, 'source.title'), url: roh.source?.url },
    art: typeof roh.art === 'string' ? roh.art : '',
  };
  return { eintrag, probleme };
}

// Ein Wort oder eine Redewendung: Bedeutung, ein Satz zum Nachsprechen und woher es kommt.
function pruefeWort(roh) {
  if (!istObjekt(roh)) return { probleme: ['kein gültiger Eintrag'] };
  const probleme = [];
  const text = (wert, feld) => {
    if (typeof wert === 'string' && wert.trim()) return wert.trim();
    probleme.push(`„${feld}“ fehlt oder ist kein Text`);
  };
  if (!istWebadresse(roh.source?.url)) probleme.push('„source.url“ ist keine gültige Webadresse');
  const eintrag = {
    id: text(roh.id, 'id'), kind: roh.kind === 'redewendung' ? 'redewendung' : 'wort', topic: typeof roh.topic === 'string' ? roh.topic : '', // Nur Fachwörter haben ein Thema.
    word: text(roh.word, 'word'), meaning: text(roh.meaning, 'meaning'),
    example: text(roh.example, 'example'), origin: text(roh.origin, 'origin'), source: { title: text(roh.source?.title, 'source.title'), url: roh.source?.url },
  };
  return { eintrag, probleme };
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

  // Ein Begriff ist nur ein Wort oder hat dazu eine Erklärung. "main" trägt der wichtigste.
  const begriff = (wert, feld) => (istObjekt(wert) ? { term: text(wert.term, feld), text: text(wert.text, feld), ...(wert.wort ? { wort: text(wert.wort, feld) } : {}), ...(wert.main === true ? { main: true } : {}) } : text(wert, feld));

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
    sum: wert.sum ? text(wert.sum, `${vor}sum`) : '', // In Kürze, freiwillig
    tell: wert.tell ? text(wert.tell, `${vor}tell`) : '', // Zum Weitererzählen, freiwillig
    terms: liste(wert.terms, `${vor}terms`, begriff),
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
    wish: typeof roh.wish === 'string' ? roh.wish : '', // Der Kartenwunsch, aus dem die Karte entstanden ist
    flags: liste(roh.flags, 'flags', text),
    art: typeof roh.art === 'string' ? roh.art : '', // Name eines Motivs, freiwillig
    mood: Array.isArray(roh.mood) ? roh.mood.filter((stimmung) => typeof stimmung === 'string') : [], // Für „Worauf hast du Lust?“, freiwillig
    en: istObjekt(roh.en) ? texte(roh.en, 'en.') : null, // Englische Fassung, freiwillig
  };
  return { eintrag: karte, probleme: [...new Set(probleme)] };
}

function istObjekt(wert) {
  return typeof wert === 'object' && wert !== null && !Array.isArray(wert);
}

// Nur http(s): verhindert, dass ein Link wie "javascript:…" Code ausführt.
function istWebadresse(wert) {
  return typeof wert === 'string' && URL.canParse(wert) && ['https:', 'http:'].includes(new URL(wert).protocol);
}

function benenne(roh) {
  const name = roh?.title ?? roh?.word ?? roh?.id;
  return typeof name === 'string' && name ? ` („${name.slice(0, 60)}“)` : '';
}
