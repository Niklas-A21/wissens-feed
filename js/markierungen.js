// Lieblingsstellen: speichern, wiederfinden und im Text anzeigen.
//
// Eine Markierung merkt sich Block, Listenpunkt und Zeichenpositionen, dazu den Text selbst.
// Ändert sich die Erklärung später, wird die Stelle über den Text wiedergefunden.
import { findeBegriff } from './begriffsuche.js';
import { baue } from './dom.js';
import { baueSammlung } from './sammlung.js';

const sammlung = baueSammlung('markierungen');

export const ladeMarkierungen = sammlung.lade;
export const alleMarkierungen = sammlung.alle;
export const aendereMarkierung = sammlung.aendere;
export const entferneMarkierung = sammlung.entferne;

export const markierungenZu = (karte) =>
  sammlung.alle().filter((stelle) => stelle.karte === karte).sort((a, b) => a.block - b.block || (a.punkt ?? 0) - (b.punkt ?? 0) || a.start - b.start);

// "**fett**" wird zu Teilen mit und ohne Fettschrift.
function zerlege(roh) {
  return roh.split(/\*\*(.+?)\*\*/).map((text, i) => ({ text, fett: i % 2 === 1 })).filter((teil) => teil.text);
}

// Schreibt Text samt Fettschrift, Markierungen und erklärten Begriffen in ein Element.
// Gibt die Begriffe zurück, die darin vorkamen.
export function fuelleText(element, roh, stellen = [], begriffe = []) {
  const teile = zerlege(roh);
  const klartext = teile.map((teil) => teil.text).join('');
  const bereiche = stellen.map((stelle) => finde(stelle, klartext)).filter(Boolean);

  const woerter = begriffe.map((begriff) => ({ begriff, ...findeBegriff(klartext, begriff) })).filter(({ ende }) => ende);

  const stuecke = [];
  let position = 0;
  for (const { text, fett } of teile) {
    const ende = position + text.length;
    const grenzen = new Set([position, ende]);
    for (const b of [...bereiche, ...woerter]) for (const g of [b.start, b.ende]) if (g > position && g < ende) grenzen.add(g);
    const sortiert = [...grenzen].sort((a, b) => a - b);
    for (let i = 0; i < sortiert.length - 1; i++) {
      const [von, bis] = [sortiert[i], sortiert[i + 1]];
      const treffer = bereiche.find((b) => b.start <= von && b.ende >= bis);
      let stueck = klartext.slice(von, bis);
      if (fett) stueck = baue('strong', {}, stueck);
      const wort = woerter.find((w) => w.start <= von && w.ende >= bis);
      if (wort) stueck = baue('span', { class: 'begriff', role: 'button', tabindex: '0', 'data-begriff': wort.begriff.term }, stueck);
      stuecke.push(treffer ? baue('mark', { 'data-stelle': treffer.id }, stueck) : stueck);
    }
    position = ende;
  }
  element.replaceChildren(...stuecke);
  return woerter.map(({ begriff }) => begriff);
}

function finde({ id, start, ende, text }, klartext) {
  if (klartext.slice(start, ende) === text) return { id, start, ende };
  const neu = klartext.indexOf(text);
  return neu < 0 ? null : { id, start: neu, ende: neu + text.length };
}

// Speichert die ausgewählten Stellen. behaelter: Elemente mit data-block und evtl. data-punkt.
// Geht die Auswahl über mehrere Absätze, wird jeder Absatz einzeln markiert.
export async function markiere(karte, sprache, auswahl, behaelter) {
  let anzahl = 0;
  for (const element of behaelter) {
    if (!auswahl.intersectsNode(element)) continue;
    const ganz = element.textContent;
    let start = element.contains(auswahl.startContainer) ? abstand(element, auswahl.startContainer, auswahl.startOffset) : 0;
    let ende = element.contains(auswahl.endContainer) ? abstand(element, auswahl.endContainer, auswahl.endOffset) : ganz.length;
    while (start < ende && /\s/.test(ganz[start])) start++;
    while (ende > start && /\s/.test(ganz[ende - 1])) ende--;
    if (start >= ende) continue;

    // Überlappt eine vorhandene Markierung? Dann werden beide zu einer.
    const block = Number(element.dataset.block);
    const punkt = element.dataset.punkt === undefined ? null : Number(element.dataset.punkt);
    const notizen = [];
    for (const alte of markierungenZu(karte)) {
      if (alte.sprache !== sprache || alte.block !== block || alte.punkt !== punkt || alte.ende < start || alte.start > ende) continue;
      start = Math.min(start, alte.start);
      ende = Math.max(ende, alte.ende);
      if (alte.notiz) notizen.push(alte.notiz);
      await sammlung.entferne(alte.id);
    }
    await sammlung.aendere(crypto.randomUUID(), {
      karte, sprache, block, punkt, start, ende, text: ganz.slice(start, ende), notiz: notizen.join('\n'), am: Date.now(),
    });
    anzahl++;
  }
  return anzahl;
}

function abstand(element, knoten, offset) {
  const bereich = document.createRange();
  bereich.selectNodeContents(element);
  bereich.setEnd(knoten, offset);
  return bereich.toString().length;
}
