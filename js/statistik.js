// Deine Statistik: was du schon entdeckt hast, als bewegte Grafiken. Die Grafiken selbst stehen in js/stat-….js.
// Bewusst ohne Ziele, Serien oder Vergleiche mit anderen. Es gibt nichts zu verpassen.
import { bewegt, sobaldSichtbar, zaehleHoch } from './bewegung.js';
import { baue } from './dom.js';
import { alleFakten, beurteilteFakten } from './fakten.js';
import { oeffneKartenblatt } from './kartenliste.js';
import { THEMEN } from './konfiguration.js';
import { datenZu, istGelesen, lesungenVon } from './nutzerdaten.js';
import { texteVon } from './sprache.js';
import { baueBlasen } from './stat-blasen.js';
import { baueHimmel } from './stat-himmel.js';
import { baueLeseuhr } from './stat-leseuhr.js';
import { baueRinge } from './stat-ringe.js';
import { baueSanduhr } from './stat-sanduhr.js';
import { baueStaffelliste } from './staffelansicht.js';
import { alsZahl, zeigeSterne } from './sterne.js';
import { alleWiederholungen } from './wiederholungen.js';
import { alleWoerter, istBehalten, standVon } from './woerter.js';
import { zeitstand } from './zeitmessung.js';

const MONATE = 6;
const themaDesWorts = ({ topic }) => topic || 'Sprache';
const minutenVon = ({ karte, was }) => (was === 'original' ? karte.source?.minutes : karte.explanation.minutes) ?? 0;

// Die drei Ringe, auch klein unter „Mehr“.
export function baueUebersicht(karten) {
  const woerter = alleWoerter();
  return baueRinge([
    { name: 'Artikel', zahl: karten.filter(({ id }) => istGelesen(datenZu(id))).length, von: karten.length, farbe: '#6a4fe0' },
    { name: 'Fakten', zahl: beurteilteFakten().length, von: alleFakten().length, farbe: '#d9730d' },
    { name: 'Wörter', zahl: woerter.filter(({ id }) => standVon(id)).length, von: woerter.length, farbe: '#0f8a72' },
  ]);
}

// beimThema(name) wird aufgerufen, wenn du die Artikel eines Themas sehen willst.
export function baueStatistik(karten, beimThema) {
  const gelesene = karten.filter(({ id }) => istGelesen(datenZu(id)));
  const lesungen = gelesene.flatMap((karte) => lesungenVon(datenZu(karte.id)).map((lesung) => ({ ...lesung, karte })));
  if (gelesene.length === 0 && beurteilteFakten().length === 0) return [baue('p', { class: 'leer' }, 'Hier wächst bald deine Statistik. Lies einen Artikel oder wisch durch ein paar Fakten, dann geht es los.')];

  return [
    abschnitt('', 'Jede Woche kommt Neues dazu. Die Ringe dürfen also auch mal zurückgehen.', baueUebersicht(karten)),
    gelesene.length > 0 && baueKennzahlen(gelesene, lesungen),
    baueStaffeln(),
    abschnitt('Deine Themen', '', baueThemen(karten, lesungen, beimThema)),
    zeitstand().gesamt >= 60 ? abschnitt('Deine Zeit', `Gemessen seit ${datum(zeitstand().seit)}, nur in der App und nur, wenn du sie wirklich benutzt.`, baueSanduhr())
      : abschnitt('Deine Zeit', 'Ab jetzt misst die App, wie viel Zeit du mit Lesen, Entdecken und Spielen verbringst. Nach der ersten Minute steht hier eine Sanduhr. Die Zahlen bleiben auf deinem Gerät.'),
    lesungen.length > 0 && abschnitt('Wann du liest', 'Oben ist Mitternacht, unten Mittag. Tipp eine Stunde an.', baueLeseuhr(lesungen)),
    gelesene.length > 0 && abschnitt('Dein Sternenhimmel', 'Jeder Artikel ist ein Stern, jedes Thema ein Sternbild. Je besser du ihn fandest, desto größer.', baueHimmel(
      gelesene.map((karte) => ({ karte, am: Math.min(...lesungenVon(datenZu(karte.id)).map(({ am }) => am)), sterne: datenZu(karte.id).sterne })).sort((a, b) => a.am - b.am), beurteilteFakten().length, oeffneKartenblatt)),
    baueLieblinge(gelesene),
    lesungen.length > 0 && abschnitt('Wie oft du gelesen hast', '', baueSaeulen(proMonat(lesungen))),
    baueOefter(gelesene),
  ].filter(Boolean);
}

function baueStaffeln() {
  const liste = baueStaffelliste(undefined, true);
  return liste && abschnitt(liste.children.length === 1 ? 'Deine Staffel' : 'Deine Staffeln', '', liste);
}

const datum = (tag) => new Date(`${tag}T12:00`).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' });

const abschnitt = (titel, text, ...inhalt) =>
  baue('section', { class: 'rueckblick' }, titel && baue('h2', {}, titel), text && baue('p', { class: 'leise' }, text), ...inhalt);

function baueKennzahlen(gelesene, lesungen) {
  const minuten = lesungen.reduce((summe, lesung) => summe + minutenVon(lesung), 0);
  const behalten = alleWiederholungen().filter(({ art, merk }) => art === 'begriff' && merk).length + alleWoerter().filter(({ id }) => istBehalten(id)).length;
  const kennzahl = (wert, text, zeige) => baue('p', {}, zaehleHoch(baue('strong', {}), wert, zeige), baue('span', {}, text));
  return baue('div', { class: 'kennzahlen' },
    minuten < 100 ? kennzahl(minuten, 'Minuten Lesestoff') : kennzahl(minuten / 60, 'Stunden Lesestoff', (wert) => alsZahl(Math.round(wert * 10) / 10)),
    kennzahl(gelesene.filter(({ id }) => datenZu(id).originalGelesen).length, 'im Original'),
    kennzahl(behalten, behalten === 1 ? 'Begriff behalten' : 'Begriffe behalten'));
}

function baueThemen(karten, lesungen, beimThema) {
  const zaehle = (eintraege, themaVon, istDa) => {
    const werte = new Map(Object.keys(THEMEN).map((thema) => [thema, { zahl: 0, von: 0 }]));
    for (const eintrag of eintraege) {
      const stand = werte.get(themaVon(eintrag)) ?? { zahl: 0, von: 0 };
      stand.von += 1;
      if (istDa(eintrag)) stand.zahl += 1;
      werte.set(themaVon(eintrag), stand);
    }
    return werte;
  };
  const gesehen = new Set(beurteilteFakten().map(({ fakt }) => fakt.id));
  const ansichten = {
    Artikel: zaehle(karten, ({ topic }) => topic, ({ id }) => istGelesen(datenZu(id))),
    Fakten: zaehle(alleFakten(), ({ topic }) => topic, ({ id }) => gesehen.has(id)),
    Wörter: zaehle(alleWoerter(), themaDesWorts, ({ id }) => Boolean(standVon(id))),
  };
  const zahl = (ansicht, thema) => ansichten[ansicht].get(thema)?.zahl ?? 0;
  const beschreibe = (thema) => {
    const minuten = lesungen.filter(({ karte }) => karte.topic === thema).reduce((summe, lesung) => summe + minutenVon(lesung), 0);
    return [
      `${zahl('Artikel', thema)} Artikel`, zahl('Fakten', thema) === 1 ? '1 Fakt' : `${zahl('Fakten', thema)} Fakten`, zahl('Wörter', thema) === 1 ? '1 Wort' : `${zahl('Wörter', thema)} Wörter`,
      minuten > 0 && `${minuten} Minuten Lesestoff`].filter(Boolean).join(', ');
  };
  return baueBlasen(ansichten, beschreibe, beimThema);
}

// werte: [[Beschriftung, Anzahl]]. Die Zahl steht direkt an der Säule, deshalb keine Achse.
function baueSaeulen(werte) {
  const groesster = Math.max(1, ...werte.map(([, anzahl]) => anzahl));
  const liste = baue('ul', { class: 'saeulen' }, ...werte.map(([name, anzahl], i) => {
    const saeule = baue('i');
    saeule.style.height = `${(anzahl / groesster) * 110}px`;
    saeule.style.transitionDelay = `${i * 70}ms`;
    return baue('li', {}, baue('b', {}, anzahl > 0 ? String(anzahl) : ''), saeule, baue('span', {}, name));
  }));
  return waechst(liste);
}

// Balken und Sterne wachsen, sobald sie ins Bild kommen.
function waechst(element) {
  if (!bewegt()) return element;
  element.classList.add('waechst');
  return sobaldSichtbar(element, () => element.classList.add('offen'));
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

// Durchschnittliche Sterne pro Thema, darunter dein bester Artikel.
function baueLieblinge(gelesene) {
  const bewertete = gelesene.filter(({ id }) => datenZu(id).sterne);
  if (bewertete.length === 0) return null;
  const themen = new Map();
  for (const karte of bewertete) themen.set(karte.topic, [...(themen.get(karte.topic) ?? []), karte]);
  const schnitt = (karten) => karten.reduce((summe, { id }) => summe + datenZu(id).sterne, 0) / karten.length;
  const beste = bewertete.reduce((a, b) => (datenZu(b.id).sterne > datenZu(a.id).sterne ? b : a));
  return abschnitt('Was dir gefällt', 'Deine Sterne im Durchschnitt.',
    waechst(baue('ul', { class: 'lieblinge' }, ...[...themen].map(([thema, karten]) => [thema, schnitt(karten)]).sort(([, a], [, b]) => b - a)
      .map(([thema, wert]) => baue('li', {}, baue('span', {}, thema), zeigeSterne(wert), baue('b', {}, alsZahl(wert)))))),
    baue('button', { type: 'button', class: 'lesetipp', klick: () => oeffneKartenblatt(beste) },
      baue('span', {}, baue('small', {}, 'Dein bester Artikel bisher'), baue('strong', { lang: texteVon(beste).titelSprache }, texteVon(beste).titel))));
}

function baueOefter(gelesene) {
  const mal = ({ id }) => lesungenVon(datenZu(id)).length;
  const oefter = gelesene.filter((karte) => mal(karte) > 1).sort((a, b) => mal(b) - mal(a)).slice(0, 5);
  if (oefter.length === 0) return null;
  return abschnitt('Immer wieder', '', baue('ul', { class: 'lieblinge' }, ...oefter.map((karte) =>
    baue('li', {}, baue('span', { lang: texteVon(karte).titelSprache }, texteVon(karte).titel), baue('b', {}, `${mal(karte)}×`)))));
}
