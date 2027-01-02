// Die ausführliche Erklärung: lesen oder anhören, Stellen markieren, Notiz schreiben, kurz checken.
import { baueKuerze, oeffneBegriff } from './begriffe.js';
import { oeffneBlatt } from './blatt.js';
import { baue, melde, symbol } from './dom.js';
import { baueEintragsknoepfe, herkunftVon } from './eigenes.js';
import { einstellungen } from './einstellungen.js';
import { alleKarten } from './karten.js';
import { leseortVon, merkeLeseort, merkeOffen } from './leseort.js';
import { aendereMarkierung, entferneMarkierung, fuelleText, markiere, markierungenZu } from './markierungen.js';
import { motivFuer, varianteVon } from './motive.js';
import { baueNotizfeld } from './notiz.js';
import { datenZu, istEigen, istGelesen, merkeLesung } from './nutzerdaten.js';
import { baueOriginalLink, baueQuellenlink, baueSpaeterKnopf, baueVideostellen, hatArtikel, istVideo } from './original.js';
import { baueSprachknopf, hatEnglisch, texteVon } from './sprache.js';
import { baueFolgenende, baueQuellen, baueRueckblende, folgenname } from './staffelteile.js';
import { baueBewertung } from './sterne.js';
import { baueErzaehlbox } from './teilen.js';
import { faerbe } from './themen.js';
import { baueVorleser } from './vorlesen.js';
import { baueVorschau } from './vorschau.js';
import { legeQuizfrageAn, legeWiederholungenAn } from './wiederholungen.js';
import { istGewuenscht } from './wuensche.js';
import { baueZeile } from './zeile.js';

let offen = false;

export function oeffneLeseansicht(karte) {
  if (offen) return;
  offen = true;
  const vorher = document.activeElement;
  const kopf = baue('header', { class: 'lese-kopf' });
  const rolle = baue('div', { class: 'lese-rolle', tabindex: '-1' });
  const markierknopf = baue('button', { type: 'button', class: 'markierknopf', hidden: '' }, 'Stelle markieren');
  const huelle = baue('div', { class: 'lese', role: 'dialog', 'aria-modal': 'true', 'aria-label': texteVon(karte).titel }, kopf, rolle, markierknopf);
  faerbe(huelle, karte.topic, varianteVon(karte.id));

  const dahinter = [...document.querySelectorAll('#bereiche, .leiste')];
  dahinter.forEach((element) => (element.inert = true));
  const ende = new AbortController(); // Entfernt beim Schließen alle Horcher auf einmal.

  const vorleser = baueVorleser(rolle, () => {
    merkeGelesen(karte);
    melde('Zu Ende gehört, zählt als gelesen.');
    zeigeFertigknopf(rolle, karte);
  });
  // Wer das Original öffnet, will nicht gleichzeitig die Erklärung hören.
  rolle.addEventListener('click', (ereignis) => ereignis.target.closest('a') && vorleser?.stoppe());

  const schliesse = () => {
    vorleser?.stoppe();
    sichereOrt();
    merkeOffen(null);
    ende.abort();
    offen = false;
    dahinter.forEach((element) => (element.inert = false));
    huelle.classList.add('geht');
    setTimeout(() => huelle.remove(), 350);
    vorher?.focus?.({ preventScroll: true });
    document.dispatchEvent(new Event('leseansichtzu'));
  };

  const wechsleZu = (andere) => {
    schliesse();
    oeffneLeseansicht(andere);
  };
  // Am Ende einer Folge gleich in die nächste: Die gerade gelesene zählt dann als gelesen.
  const naechsteFolge = (folge) => {
    merkeGelesen(karte);
    wechsleZu(folge);
  };
  const fertig = () => {
    merkeGelesen(karte);
    schliesse();
    melde('Steht jetzt unter „Mein Wissen“.');
  };

  const zeichne = () => {
    vorleser?.stoppe();
    const texte = texteVon(karte);
    kopf.replaceChildren(
      baue('button', { type: 'button', class: 'zurueck', klick: schliesse }, symbol('zurueck'), 'Zurück'),
      ...[hatEnglisch(karte) && baueSprachknopf(karte), vorleser?.knopf, hatArtikel(karte) && baueSpaeterKnopf(karte, 'kopf-spaeter')].filter(Boolean));
    zeichneInhalt(karte, texte, rolle, { wechsleZu, naechsteFolge, fertig, schliesse });
  };
  zeichne();

  // Der oberste Absatz auf dem Bildschirm, undefined unterhalb des Texts.
  const obersterAbschnitt = () => {
    const oben = rolle.getBoundingClientRect().top;
    return [...rolle.querySelectorAll('[data-abschnitt]')].find((element) => element.getBoundingClientRect().bottom > oben)?.dataset.abschnitt;
  };
  const geheZu = (abschnitt) => rolle.querySelector(`[data-abschnitt="${abschnitt}"]`)?.scrollIntoView({ block: 'start' });

  // Beim Sprachwechsel bleiben wir am selben Absatz. Beide Fassungen sind gleich aufgebaut.
  document.addEventListener('sprachwechsel', () => {
    const abschnitt = obersterAbschnitt();
    zeichne();
    if (rolle.scrollTop > 0) geheZu(abschnitt);
  }, { signal: ende.signal });

  // Die Stelle wird beim Lesen laufend gemerkt, denn iOS kündigt nicht an, wenn es die App beendet.
  let ortUhr;
  const sichereOrt = () => {
    clearTimeout(ortUhr);
    if (!rolle.isConnected) return;
    const abschnitt = Number(obersterAbschnitt() ?? 0);
    const letzter = rolle.querySelectorAll('[data-abschnitt]').length - 1;
    merkeLeseort(karte.id, abschnitt < letzter ? abschnitt : 0); // Wer beim letzten Absatz ist, hat den Text durch.
  };
  rolle.addEventListener('scroll', () => {
    clearTimeout(ortUhr);
    ortUhr = setTimeout(sichereOrt, 600);
  }, { signal: ende.signal, passive: true });
  merkeOffen(karte.id);
  document.addEventListener('keydown', (ereignis) => ereignis.key === 'Escape' && !document.querySelector('.blatt') && schliesse(), { signal: ende.signal });
  starteMarkieren(karte, rolle, markierknopf, ende.signal);

  document.body.append(huelle);
  rolle.focus({ preventScroll: true });
  const ort = leseortVon(karte.id);
  if (ort > 0) {
    geheZu(ort);
    melde('Hier hast du aufgehört.');
  }
}

// Gelesen ist eine Erklärung erst, wenn du sie bewertest, „Fertig gelesen“ antippst oder sie zu Ende
// gehört hast. Nur ans Ende zu scrollen reicht nicht, sonst verschwinden Karten aus Versehen.
function merkeGelesen(karte) {
  merkeLesung(karte.id, 'erklaerung');
  legeWiederholungenAn(karte);
}

function zeigeFertigknopf(rolle, karte) {
  if (istEigen(datenZu(karte.id))) return; // Was du selbst geschrieben hast, kennst du schon.
  const gelesen = Boolean(datenZu(karte.id).erklaerungGelesen);
  rolle.querySelector('[data-fertig]').textContent = gelesen ? 'Fertig' : 'Fertig gelesen';
  rolle.querySelector('[data-fertig-hinweis]').textContent = gelesen
    ? 'Zählt als gelesen und steht unter „Mein Wissen“.'
    : 'Erst damit oder mit deinen Sternen zählt es als gelesen. Gehst du einfach zurück, kommt die Karte später nochmal vorbei.';
}

function zeichneInhalt(karte, texte, rolle, { wechsleZu, naechsteFolge, fertig, schliesse }) {
  const daten = datenZu(karte.id);
  const eigen = istEigen(daten);
  const text = baue('div', { class: 'lese-text', lang: texte.sprache }, ...texte.explanation.blocks.map(baueBlock));
  const passend = baue('section', { class: 'lese-teil', hidden: '' });
  const stellen = baue('section', { class: 'lese-teil', 'data-stellenliste': '' });

  rolle.replaceChildren(
    baue('div', { class: 'bild' }, motivFuer(karte, 'YMid')),
    baue('article', { class: 'lese-spalte' },
      baue('p', { class: 'lese-art' }, `${karte.series ? folgenname(karte) : karte.topic} · ${texte.typeLabel}${istGewuenscht(karte.wish) ? ' · Dein Wunsch' : ''}`),
      baue('h1', { lang: texte.titelSprache }, texte.titel),
      texte.untertitel && baue('p', { class: 'lese-untertitel', lang: texte.sprache }, texte.untertitel),
      baue('p', { class: 'leise' }, eigen ? herkunftVon(karte) : karte.series ? 'Selbst geschrieben nach mehreren Quellen, sie stehen am Ende.' : karte.source ? `Erklärung in eigenen Worten zu einem ${istVideo(karte) ? 'Video von' : 'Artikel aus'} ${karte.source.publication}` : ''),
      karte.series && baueRueckblende(karte),
      text,
      baueKuerze(karte),
      texte.tell && baueErzaehlbox(texte, karte, 'h2'),
      !eigen && baue('section', { class: 'lese-teil bewerten' }, baue('h2', {}, 'Wie fandest du’s?'),
        baueBewertung(karte.id, (wert) => {
          if (wert) merkeGelesen(karte);
          zeigeFertigknopf(rolle, karte);
        }),
        baue('button', { type: 'button', class: 'gross voll', 'data-fertig': '', klick: fertig }),
        baue('p', { class: 'leise', 'data-fertig-hinweis': '' })),
      karte.series && baueFolgenende(karte, naechsteFolge),
      karte.series && baueQuellen(karte),
      hatArtikel(karte) && baue('section', { class: 'lese-teil original-kasten' },
        baue('h2', {}, istVideo(karte) ? 'Lohnt sich das Video noch?' : 'Neugierig aufs Original?'),
        istVideo(karte) && baueOriginalLink(karte, 'vorschaulink', [baueVorschau(karte.source.url, { abspielen: true })]),
        baue('p', { lang: texte.watch ? texte.sprache : 'de' }, texte.watch || 'Gerade keine Zeit? Heb es dir auf, dann findest du es wieder, wenn du Ruhe hast.'),
        texte.moments.length > 0 && baue('h3', {}, 'Oder nur die besten Stellen'),
        texte.moments.length > 0 && baueVideostellen(karte, texte),
        baueOriginalLink(karte),
        baueSpaeterKnopf(karte, 'gross', { aus: istVideo(karte) ? 'Video später ansehen' : 'Original später lesen', an: 'Für später aufgehoben' })),
      stellen,
      !eigen && baue('section', { class: 'lese-teil' }, baue('h2', {}, 'Notiz'), baueNotizfeld(karte.id), einstellungen.wiederholungen && baue('p', { class: 'leise' }, 'Was du hier notierst, kommt in den nächsten Tagen wieder in deinem Feed vorbei.')),
      texte.quiz.length > 0 && baueCheck(karte, texte),
      eigen && daten.eigen.ausgebaut && baue('section', { class: 'lese-teil' }, baue('h2', {}, 'Deine Notizen'), baue('p', { class: 'notiztext' }, daten.notiz)),
      eigen && baue('section', { class: 'lese-teil eintragsknoepfe' }, karte.source && baueQuellenlink(karte), ...baueEintragsknoepfe(karte, { vorher: schliesse, danach: oeffneLeseansicht })),
      passend));

  zeigeMarkierungen(karte, texte, rolle);
  zeigeFertigknopf(rolle, karte);
  fuellePassendes(karte, passend, wechsleZu);
}

// Höchstens zwei verwandte Karten. Es soll neugierig machen, aber keine Kette werden.
async function fuellePassendes(karte, bereich, wechsleZu) {
  const nachId = new Map((await alleKarten()).map((andere) => [andere.id, andere]));
  const andere = karte.related.map((id) => nachId.get(id)).filter(Boolean).slice(0, 2);
  if (andere.length === 0) return;
  bereich.hidden = false;
  bereich.replaceChildren(baue('h2', {}, 'Passt dazu'), baue('div', {}, ...andere.map((eine) => baueZeile(eine, [
    eine.topic, istGelesen(datenZu(eine.id)) ? 'Schon gelesen' : eine.explanation.minutes && `Erklärung, ${eine.explanation.minutes} Min`,
  ], () => wechsleZu(eine)))));
}

// data-block/data-punkt: hier lässt sich markieren. data-abschnitt: Stelle beim Sprachwechsel.
function baueBlock(block, nr) {
  const absatz = (name, roh, punkt) => {
    const element = baue(name, { 'data-block': nr, ...(punkt === undefined ? {} : { 'data-punkt': punkt }) });
    element.roh = roh;
    return element;
  };
  const element = {
    h: () => baue('h2', {}, block.text),
    p: () => absatz('p', block.text),
    ul: () => baue('ul', {}, ...block.items.map((text, i) => absatz('li', text, i))),
    ol: () => baue('ol', {}, ...block.items.map((text, i) => absatz('li', text, i))),
    easy: () => baue('aside', { class: 'einfach' }, baue('h3', { lang: 'de' }, 'Einfach erklärt'), absatz('p', block.text)),
    check: () => baue('aside', { class: 'einordnung' }, baue('h3', {}, block.label), absatz('p', block.text)),
  }[block.t]();
  element.dataset.abschnitt = nr;
  return element;
}

function zeigeMarkierungen(karte, texte, rolle) {
  const alle = markierungenZu(karte.id);
  const absaetze = [...rolle.querySelectorAll('[data-block]')];
  const klartext = (element) => element.roh.replaceAll('**', '');
  const istHier = (stelle, { dataset }) => stelle.block === Number(dataset.block) && String(stelle.punkt ?? '') === (dataset.punkt ?? '');
  // Wurde die Erklärung überarbeitet, steht der Satz vielleicht in einem anderen Absatz.
  const ortVon = (stelle) => absaetze.find((element) => istHier(stelle, element) && klartext(element).includes(stelle.text)) ?? absaetze.find((element) => klartext(element).includes(stelle.text));
  const orte = new Map(alle.filter((stelle) => stelle.sprache === texte.sprache).map((stelle) => [stelle, ortVon(stelle)]));
  let begriffe = texte.terms.filter(({ text }) => text); // Jeder wird nur beim ersten Vorkommen unterstrichen.
  for (const element of absaetze) {
    const gefunden = fuelleText(element, element.roh, [...orte.keys()].filter((stelle) => orte.get(stelle) === element), begriffe);
    begriffe = begriffe.filter((begriff) => !gefunden.includes(begriff));
  }
  const liste = rolle.querySelector('[data-stellenliste]');
  liste.hidden = alle.length === 0;
  liste.replaceChildren(
    baue('h2', {}, 'Deine Stellen'),
    ...alle.map((stelle) => baueStelle(stelle, () => oeffneStelle(stelle.id, karte, rolle))));
}

// Eine Lieblingsstelle als Zitat. Antippen öffnet Notiz und Löschen.
export function baueStelle(stelle, klick) {
  return baue('button', { type: 'button', class: 'stelle', klick },
    baue('q', { lang: stelle.sprache }, stelle.text), stelle.notiz && baue('span', { class: 'leise' }, stelle.notiz));
}

function oeffneStelle(id, karte, rolle) {
  const neuZeichnen = () => rolle.isConnected && zeigeMarkierungen(karte, texteVon(karte), rolle);
  bearbeiteStelle(markierungenZu(karte.id).find((stelle) => stelle.id === id), neuZeichnen);
}

export function bearbeiteStelle(stelle, danach) {
  const feld = baue('textarea', { class: 'notizfeld', rows: '3', 'aria-label': 'Notiz zur Stelle', placeholder: 'Warum gefällt dir das?' });
  feld.value = stelle.notiz ?? '';
  let geloescht = false;
  feld.addEventListener('input', () => aendereMarkierung(stelle.id, { notiz: feld.value }));
  const schliesse = oeffneBlatt({
    titel: 'Deine Stelle',
    inhalt: [
      baue('blockquote', { lang: stelle.sprache }, stelle.text),
      feld,
      baue('button', { type: 'button', class: 'gross voll', klick: () => schliesse() }, 'Fertig'),
      baue('button', { type: 'button', class: 'textknopf', klick: () => { geloescht = true; schliesse(); } }, 'Markierung entfernen'),
    ],
    beimSchliessen: async () => {
      if (geloescht) await entferneMarkierung(stelle.id);
      danach();
    },
  });
}

function starteMarkieren(karte, rolle, knopf, signal) {
  let auswahl = null;
  let uhr;
  document.addEventListener('selectionchange', () => {
    const neu = getSelection();
    const text = rolle.querySelector('.lese-text');
    clearTimeout(uhr);
    if (neu.rangeCount && !neu.isCollapsed && neu.toString().trim() && neu.getRangeAt(0).intersectsNode(text)) {
      auswahl = neu.getRangeAt(0).cloneRange();
      knopf.hidden = false;
    } else {
      // Kurz warten: Auf dem iPhone verschwindet die Auswahl, bevor der Knopf den Tipp bekommt.
      uhr = setTimeout(() => (knopf.hidden = true), 300);
    }
  }, { signal });
  knopf.addEventListener('pointerdown', (ereignis) => ereignis.preventDefault());
  knopf.addEventListener('click', async () => {
    if (!auswahl) return;
    const texte = texteVon(karte);
    const anzahl = await markiere(karte.id, texte.sprache, auswahl, rolle.querySelectorAll('[data-block]'));
    auswahl = null;
    getSelection().removeAllRanges();
    knopf.hidden = true;
    zeigeMarkierungen(karte, texte, rolle);
    melde(anzahl > 0 ? 'Markiert' : 'Überschriften lassen sich nicht markieren.');
  });
  const erklaere = (element) => oeffneBegriff(karte, texteVon(karte).terms.findIndex(({ term }) => term === element.dataset.begriff));
  rolle.addEventListener('click', ({ target }) => {
    if (!getSelection().isCollapsed) return;
    const [stelle, begriff] = [target.closest('mark'), target.closest('[data-begriff]')];
    if (stelle) oeffneStelle(stelle.dataset.stelle, karte, rolle);
    else if (begriff) erklaere(begriff);
  });
  rolle.addEventListener('keydown', ({ key, target }) => key === 'Enter' && target.matches('[data-begriff]') && erklaere(target));
}

// Freiwillig und eingeklappt, damit es niemanden drängt.
function baueCheck(karte, texte) {
  return baue('details', { class: 'lese-teil check' },
    baue('summary', {}, 'Kurz checken?'),
    ...texte.quiz.map((frage, nr) => {
      const antwort = baue('p', { class: 'leise', role: 'status' });
      const knoepfe = frage.options.map((option, i) => baue('button', { type: 'button', class: 'antwort', klick: () => {
        const richtig = i === frage.answer;
        knoepfe.forEach((knopf) => (knopf.disabled = true));
        knoepfe[frage.answer].classList.add('richtig');
        if (!richtig) {
          knoepfe[i].classList.add('daneben');
          legeQuizfrageAn(karte, nr);
        }
        antwort.textContent = richtig ? 'Genau.' : 'Knapp daneben, die richtige Antwort ist markiert.';
      } }, option));
      return baue('div', { class: 'quizfrage', lang: texte.sprache }, baue('p', {}, frage.q), ...knoepfe, antwort);
    }));
}
