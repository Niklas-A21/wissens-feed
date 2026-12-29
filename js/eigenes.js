// Eigene Einträge: Notizen zu einem Video, einem Podcast oder Buch, die Teil deines Wissens werden.
//
// Ein Eintrag ist eine Karte der Art "wissen". Deine Notizen stehen zusätzlich unverändert bei
// deinen persönlichen Daten (Feld "notiz"). So gehen sie nie verloren, auch wenn Claude die Karte ausbaut.
import { oeffneBlatt } from './blatt.js';
import { baue, melde } from './dom.js';
import { kopiere, oeffneImport } from './einlesen.js';
import { einstellungen, setze } from './einstellungen.js';
import { ausbauText, karteAus, linkAus, papierText } from './eintrag.js';
import { THEMEN } from './konfiguration.js';
import { entferneMarkierung, markierungenZu } from './markierungen.js';
import { datenZu, istEigen, merkeLesung, merkeZurKarte, vergissKarte } from './nutzerdaten.js';
import { loesche, speichere } from './speicher.js';
import { merkeWunsch } from './wuensche.js';
import { entferneWiederholungen, legeWiederholungenAn } from './wiederholungen.js';

const istAusgebaut = (karte) => Boolean(datenZu(karte.id).eigen?.ausgebaut);
const meldeAenderung = (id) => document.dispatchEvent(new CustomEvent('kartenstand', { detail: id }));

export function herkunftVon(karte) {
  const tag = new Date(`${karte.created}T12:00`).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
  return istAusgebaut(karte) ? `Aus deinen Notizen vom ${tag}, mit Claude ausgebaut` : `Deine Notizen vom ${tag}`;
}

// Ohne karte entsteht ein neuer Eintrag. danach(karte) wird nach dem Speichern aufgerufen.
export function oeffneEintrag(karte, danach = () => {}) {
  const id = karte?.id ?? null;
  const stand = karte ? { link: karte.source?.url ?? '', titel: karte.title, notizen: datenZu(id).notiz ?? '', thema: karte.topic } : { link: '', titel: '', notizen: '', thema: '' };
  // Beendet iOS die App beim Wechsel zum Video, ist der angefangene Text noch da.
  const entwurf = einstellungen.entwurf?.id === id ? einstellungen.entwurf : null;
  const werte = { ...stand, ...entwurf?.werte };

  const link = baue('input', { class: 'notizfeld', type: 'text', inputmode: 'url', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false', placeholder: 'https://youtu.be/…' });
  const titel = baue('input', { class: 'notizfeld', type: 'text', autocomplete: 'off', maxlength: '140', placeholder: 'Zum Beispiel: Warum der Himmel blau ist' });
  const notizen = baue('textarea', { class: 'notizfeld', rows: '8', placeholder: 'Was hast du mitgenommen?' });
  const thema = baue('select', { class: 'notizfeld' }, baue('option', { value: '' }, 'Bitte wählen'), ...Object.keys(THEMEN).map((name) => baue('option', { value: name }, name)));
  const felder = { link, titel, notizen, thema };
  for (const [name, feld] of Object.entries(felder)) feld.value = werte[name];
  const lies = () => Object.fromEntries(Object.entries(felder).map(([name, feld]) => [name, feld.value]));

  const hinweis = baue('p', { class: 'fehlertext', role: 'alert' });
  const merkeEntwurf = () => setze({ entwurf: { id, werte: lies() } }).catch(console.error);
  for (const feld of Object.values(felder)) feld.addEventListener('input', merkeEntwurf);

  const sichere = async () => {
    const eingabe = lies();
    const adresse = linkAus(eingabe.link);
    // Ein Link ohne Notizen ist ein Wunsch: Claude soll das Material dazu schreiben.
    if (!karte && adresse && !/[\p{L}\d]/u.test(eingabe.notizen)) {
      await merkeWunsch(eingabe.titel.trim() || adresse, adresse);
      await setze({ entwurf: null });
      schliesse();
      melde('Als Wunsch vorgemerkt. Daraus wird eine Karte.');
      return;
    }
    const fehler = !/[\p{L}\d]/u.test(eingabe.notizen) ? [notizen, 'Schreib mindestens einen Satz dazu.']
      : eingabe.link.trim() && !adresse ? [link, 'Der Link sieht unvollständig aus. Du kannst das Feld auch leer lassen.']
      : !eingabe.thema ? [thema, 'Wähle noch ein Thema, dann findest du den Eintrag leichter wieder.'] : null;
    if (fehler) {
      hinweis.textContent = fehler[1];
      fehler[0].focus();
      return;
    }
    try {
      const neu = await speichereEintrag(karte, { ...eingabe, link: adresse });
      await setze({ entwurf: null });
      schliesse();
      melde(karte ? 'Gespeichert' : 'Steht jetzt in deinem Wissen.');
      danach(neu);
    } catch (problem) {
      console.error(problem);
      hinweis.textContent = 'Das konnte leider nicht gespeichert werden.';
    }
  };
  const schliesse = oeffneBlatt({
    titel: karte ? 'Eintrag bearbeiten' : 'Eigener Eintrag',
    text: entwurf ? 'Hier ist dein Entwurf von vorhin.' : karte ? '' : 'Aus einem Video, einem Podcast, einem Buch oder einem Gespräch.',
    inhalt: [
      !karte && !entwurf && baue('button', { type: 'button', class: 'gross', klick: () => { schliesse(); oeffnePapier(); } }, 'Notizen vom Papier abfotografieren'),
      baueFeld('Worum ging es?', titel),
      baueFeld('Deine Notizen', notizen, karte && istAusgebaut(karte)
        ? 'Der ausgebaute Text bleibt, wie er ist. Zum Auffrischen gibst du die Notizen noch einmal an Claude.'
        : 'Eine Zeile wie „Parallaxe = scheinbarer Sprung beim Blickwechsel“ wird zum Begriff im Lexikon und in den Spielen.'),
      baueFeld('Thema', thema),
      baueFeld('Link, wenn du magst', link, !karte && 'Nur ein Link, ohne Notizen? Dann wird daraus ein Wunsch, und Claude schreibt die Karte dazu.'),
      hinweis,
      baue('button', { type: 'button', class: 'gross voll', klick: sichere }, 'Speichern'),
      entwurf && baue('button', { type: 'button', class: 'textknopf', klick: async () => { await setze({ entwurf: null }); schliesse(); melde('Entwurf verworfen'); } }, 'Entwurf verwerfen'),
    ].filter(Boolean),
  });
}

const baueFeld = (name, feld, hilfe) => baue('label', { class: 'feld' }, baue('span', {}, name), feld, hilfe && baue('small', {}, hilfe));

async function speichereEintrag(alte, eingabe) {
  const neue = karteAus({ ...eingabe, id: alte?.id ?? `eigen-${Date.now()}`, created: alte?.created ?? new Date().toLocaleDateString('sv') });
  // Hat Claude den Eintrag ausgebaut, ändern sich nur die Angaben, nicht der Text.
  const karte = alte && istAusgebaut(alte) ? { ...alte, title: neue.title, topic: neue.topic, source: neue.source } : neue;
  await speichere('karten', [karte]);
  await merkeZurKarte(karte.id, { notiz: eingabe.notizen, eigen: datenZu(karte.id).eigen ?? { ausgebaut: false } });
  if (!alte) await merkeLesung(karte.id, 'erklaerung');
  legeWiederholungenAn(karte);
  meldeAenderung(karte.id);
  return karte;
}

// Die Knöpfe zu einem eigenen Eintrag. vorher() räumt auf, danach(karte) zeigt den neuen Stand.
export function baueEintragsknoepfe(karte, { vorher, danach }) {
  let sicher = false;
  const loeschknopf = baue('button', { type: 'button', class: 'textknopf', klick: async () => {
    if (!sicher) {
      sicher = true;
      loeschknopf.textContent = 'Wirklich löschen? Deine Notizen sind dann weg.';
      return;
    }
    vorher();
    await loescheEintrag(karte.id);
    melde('Eintrag gelöscht');
  } }, 'Eintrag löschen');
  return [
    baue('button', { type: 'button', class: 'gross', klick: () => { vorher(); oeffneEintrag(karte, danach); } }, 'Bearbeiten'),
    baue('button', { type: 'button', class: 'gross', klick: () => { vorher(); oeffneAusbau(karte); } }, istAusgebaut(karte) ? 'Nochmal mit Claude ausbauen' : 'Mit Claude ausbauen'),
    loeschknopf,
  ];
}

// Eine Karte aus fotografierten Notizen gehört ab jetzt zu deinen eigenen Einträgen.
export async function merkeAlsEigenen(karte, notiz) {
  const schonDa = istEigen(datenZu(karte.id));
  await merkeZurKarte(karte.id, { notiz, eigen: { ausgebaut: true } });
  if (!schonDa) await merkeLesung(karte.id, 'erklaerung');
  legeWiederholungenAn(karte);
}

// Handschrift liest Claude besser als jede Texterkennung im Browser, und die App bleibt ohne fremde Dienste.
function oeffnePapier() {
  const link = baue('input', { class: 'notizfeld', type: 'text', inputmode: 'url', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false', placeholder: 'https://youtu.be/…' });
  const id = `eigen-${Date.now()}`;
  const anleitung = () => papierText({ id, created: new Date().toLocaleDateString('sv'), link: linkAus(link.value) });
  const schliesse = oeffneBlatt({
    titel: 'Notizen vom Papier',
    text: 'Claude liest deine Handschrift und macht daraus einen Eintrag. Deine Notizen stehen wörtlich daneben.',
    inhalt: [
      baueFeld('Link zum Video, wenn du magst', link),
      baue('ol', { class: 'schritte' },
        baue('li', {}, 'Kopiere die Anleitung.'),
        baue('li', {}, 'Mach in einem Chat mit Claude ein Foto von deinem Blatt und füge die Anleitung dazu ein. Mehrere Seiten gehen auch.'),
        baue('li', {}, 'Kopiere die Antwort und füge sie hier ein.')),
      baue('button', { type: 'button', class: 'gross voll', klick: () => kopiere(anleitung()) }, 'Anleitung kopieren'),
      baue('button', { type: 'button', class: 'gross', klick: () => { schliesse(); oeffneImport({ antwort: true }); } }, 'Antwort einfügen'),
    ],
  });
}

async function loescheEintrag(id) {
  if (!istEigen(datenZu(id))) return; // Karten aus dem Feed lassen sich nicht löschen.
  await loesche('karten', id);
  entferneWiederholungen(id);
  for (const stelle of markierungenZu(id)) await entferneMarkierung(stelle.id);
  await vergissKarte(id);
  meldeAenderung(id);
}

function oeffneAusbau(karte) {
  const schliesse = oeffneBlatt({
    titel: 'Mit Claude ausbauen',
    text: 'Claude macht aus deinen Notizen eine ausführliche Erklärung mit Begriffen und Fragen für die Spiele. Deine Notizen bleiben daneben stehen.',
    inhalt: [
      baue('ol', { class: 'schritte' },
        baue('li', {}, 'Kopiere deine Notizen samt Anleitung.'),
        baue('li', {}, 'Füge sie in einen Chat mit Claude ein und kopiere die Antwort.'),
        baue('li', {}, 'Komm hierher zurück und füge die Antwort ein.')),
      baue('button', { type: 'button', class: 'gross voll', klick: () => kopiere(ausbauText(karte, datenZu(karte.id).notiz ?? '')) }, 'Notizen für Claude kopieren'),
      baue('button', { type: 'button', class: 'gross', klick: () => { schliesse(); oeffneImport({ fuer: karte.id }); } }, 'Antwort einfügen'),
    ],
  });
}
