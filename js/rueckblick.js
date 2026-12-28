// Der Rückblick: kleine Grafiken über das, was du gelesen hast.
// Bewusst nur ein Blick zurück, ohne Ziele, Serien oder Vergleiche.
import { baue } from './dom.js';
import { faktenStand } from './fakten.js';
import { oeffneKartenblatt } from './kartenliste.js';
import { datenZu, istEigen, istGelesen, lesungenVon } from './nutzerdaten.js';
import { texteVon } from './sprache.js';
import { alsZahl, zeigeSterne } from './sterne.js';
import { faerbe } from './themen.js';

const TAGESZEITEN = [['Morgens', 5, 11], ['Mittags', 11, 17], ['Abends', 17, 22], ['Nachts', 22, 29]];
const MONATE = 6;

// beimThema(name) wird aufgerufen, wenn du ein Regalbrett antippst.
export function baueRueckblick(karten, beimThema) {
  const gelesene = karten.filter((karte) => istGelesen(datenZu(karte.id)));
  if (gelesene.length === 0) return [baue('p', { class: 'leer' }, 'Sobald du etwas gelesen hast, siehst du hier dein Bücherregal und wann und was du am liebsten liest.')];
  const lesungen = gelesene.flatMap((karte) => lesungenVon(datenZu(karte.id)).map((lesung) => ({ ...lesung, karte })));
  const minuten = lesungen.reduce((summe, { karte, was }) => summe + ((was === 'original' ? karte.source?.minutes : karte.explanation.minutes) ?? 0), 0);

  return [
    baue('div', { class: 'kennzahlen' },
      kennzahl(gelesene.length, gelesene.some(({ id }) => istEigen(datenZu(id))) ? 'Einträge' : 'Artikel'),
      kennzahl(minuten < 100 ? minuten : alsZahl(minuten / 60), minuten < 100 ? 'Minuten gelesen' : 'Stunden gelesen'),
      kennzahl(gelesene.filter((karte) => datenZu(karte.id).originalGelesen).length, 'davon im Original')),
    abschnitt('Dein Regal', 'Ein Buch pro Artikel. Je länger der Artikel, desto höher das Buch.', baueRegal(gelesene, beimThema)),
    abschnitt('Wie oft du gelesen hast', '', baueSaeulen(proMonat(lesungen))),
    abschnitt('Wann du liest', '', baueSaeulen(proTageszeit(lesungen))),
    baueLieblinge(gelesene),
    baueOefter(gelesene),
    baueFakten(),
  ].filter(Boolean);
}

const kennzahl = (wert, text) => baue('p', {}, baue('strong', {}, String(wert)), baue('span', {}, text));

const abschnitt = (titel, text, ...inhalt) =>
  baue('section', { class: 'rueckblick' }, baue('h2', {}, titel), text && baue('p', { class: 'leise' }, text), ...inhalt);

function nachThema(karten) {
  const themen = new Map();
  for (const karte of karten) themen.set(karte.topic, [...(themen.get(karte.topic) ?? []), karte]);
  return [...themen].sort(([, a], [, b]) => b.length - a.length);
}

function baueRegal(gelesene, beimThema) {
  return baue('div', { class: 'regal' }, ...nachThema(gelesene).map(([thema, karten]) => {
    const brett = baue('button', { type: 'button', class: 'brett', 'aria-label': `${thema}: ${karten.length} gelesen. Liste zeigen`, klick: () => beimThema(thema) },
      baue('span', { class: 'buecher' }, ...karten.map((karte, i) => {
        const buch = baue('i', { class: `buch muster${i % 3}` });
        buch.style.height = `${40 + Math.min(20, karte.source?.minutes ?? 5) * 2}px`;
        return buch;
      })),
      baue('span', { class: 'brett-name' }, baue('span', {}, thema), baue('b', {}, String(karten.length))));
    faerbe(brett, thema);
    return brett;
  }));
}

// werte: [[Beschriftung, Anzahl]]. Die Zahl steht direkt an der Säule, deshalb keine Achse.
function baueSaeulen(werte) {
  const groesster = Math.max(1, ...werte.map(([, anzahl]) => anzahl));
  return baue('ul', { class: 'saeulen' }, ...werte.map(([name, anzahl]) => {
    const saeule = baue('i');
    saeule.style.height = `${(anzahl / groesster) * 110}px`;
    return baue('li', {}, baue('b', {}, anzahl > 0 ? String(anzahl) : ''), saeule, baue('span', {}, name));
  }));
}

function proMonat(lesungen) {
  const heute = new Date();
  return Array.from({ length: MONATE }, (_, i) => {
    const monat = new Date(heute.getFullYear(), heute.getMonth() - (MONATE - 1 - i), 1);
    const anzahl = lesungen.filter(({ am }) => {
      const tag = new Date(am);
      return tag.getMonth() === monat.getMonth() && tag.getFullYear() === monat.getFullYear();
    }).length;
    return [monat.toLocaleDateString('de-DE', { month: 'short' }), anzahl];
  });
}

const proTageszeit = (lesungen) => TAGESZEITEN.map(([name, von, bis]) => [name, lesungen.filter(({ am }) => {
  const stunde = new Date(am).getHours();
  return (stunde >= von && stunde < bis) || stunde + 24 < bis;
}).length]);

// Durchschnittliche Sterne pro Thema, darunter dein bester Artikel.
function baueLieblinge(gelesene) {
  const bewertete = gelesene.filter((karte) => datenZu(karte.id).sterne);
  if (bewertete.length === 0) return null;
  const schnitt = (karten) => karten.reduce((summe, karte) => summe + datenZu(karte.id).sterne, 0) / karten.length;
  const beste = bewertete.reduce((a, b) => (datenZu(b.id).sterne > datenZu(a.id).sterne ? b : a));
  return abschnitt('Was dir gefällt', 'Deine Sterne im Durchschnitt.',
    baue('ul', { class: 'lieblinge' }, ...nachThema(bewertete).map(([thema, karten]) => [thema, schnitt(karten)]).sort(([, a], [, b]) => b - a)
      .map(([thema, wert]) => baue('li', {}, baue('span', {}, thema), zeigeSterne(wert), baue('b', {}, alsZahl(wert))))),
    baue('button', { type: 'button', class: 'lesetipp', klick: () => oeffneKartenblatt(beste) },
      baue('span', {}, baue('small', {}, 'Dein bester Artikel bisher'), baue('strong', { lang: texteVon(beste).titelSprache }, texteVon(beste).titel))));
}

function baueOefter(gelesene) {
  const mal = (karte) => lesungenVon(datenZu(karte.id)).length;
  const oefter = gelesene.filter((karte) => mal(karte) > 1).sort((a, b) => mal(b) - mal(a)).slice(0, 5);
  if (oefter.length === 0) return null;
  return abschnitt('Immer wieder', '', baue('ul', { class: 'lieblinge' }, ...oefter.map((karte) =>
    baue('li', {}, baue('span', { lang: texteVon(karte).titelSprache }, texteVon(karte).titel), baue('b', {}, `${mal(karte)}×`)))));
}

function baueFakten() {
  const { gesamt, interessant, gewusst } = faktenStand();
  if (gesamt === 0) return null;
  return abschnitt('Fakten', '', baue('p', {}, `${gesamt} gesehen, ${interessant} davon fandest du interessant und ${gewusst} kanntest du schon.`));
}
