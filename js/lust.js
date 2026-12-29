// „Worauf hast du Lust?“: Die nächste Runde beginnt mit dem, was gerade passt.
// Das gilt nur für diese eine Runde und sagt nichts über deine Interessen aus.
import { oeffneBlatt } from './blatt.js';
import { baue } from './dom.js';
import { neueFakten } from './fakten.js';
import { LANG_AB, KURZ_BIS, STIMMUNGEN, THEMEN } from './konfiguration.js';
import { zeichneMotiv } from './motive.js';
import { datenZu } from './nutzerdaten.js';
import { nachLust } from './runde.js';
import { faerbe } from './themen.js';
import { offeneWoerter } from './woerter.js';

// Eine Lust hat: name, passt(karte), anlass (steht auf den Karten), thema (nur bei Themen), haeppchen (nur Fakten und Wörter)
const kurz = { name: 'Kurze Artikel', anlass: 'Kurzer Artikel', passt: ({ source }) => source?.minutes <= KURZ_BIS };
const lang = { name: 'Lange Artikel', anlass: 'Zum Vertiefen', passt: ({ source }) => source?.minutes >= LANG_AB };
const haeppchen = { name: 'Häppchen', haeppchen: true, passt: () => false };

// karten: alle, die zur Wahl stehen. waehle(lust) startet die Runde.
export function oeffneLustwahl(karten, waehle) {
  const gibtEs = ({ passt }) => nachLust({ karten, datenZu, passt, groesse: 1 }).length > 0;
  const nimm = (lust) => () => { schliesse(); waehle(lust); };

  const stimmungen = Object.entries(STIMMUNGEN)
    .map(([id, { name, farben, motiv }]) => ({ lust: { name, anlass: name, passt: ({ mood }) => Boolean(mood?.includes(id)) }, farben, motiv }))
    .filter(({ lust }) => gibtEs(lust))
    .map(({ lust, farben, motiv }) => {
      const kachel = baue('button', { type: 'button', class: 'lustkachel', klick: nimm(lust) }, zeichneMotiv(motiv, motiv, 'YMid'), baue('span', {}, lust.name));
      faerbe(kachel, farben);
      return kachel;
    });

  const mengen = [neueFakten().length + offeneWoerter().length > 0 && haeppchen, gibtEs(kurz) && kurz, gibtEs(lang) && lang].filter(Boolean)
    .map((lust) => baue('button', { type: 'button', klick: nimm(lust) }, lust.name));

  const themen = Object.keys(THEMEN)
    .map((thema) => ({ name: thema, thema, passt: ({ topic }) => topic === thema }))
    .filter(gibtEs)
    .map((lust) => {
      const knopf = baue('button', { type: 'button', class: 'farbig', klick: nimm(lust) }, lust.name);
      faerbe(knopf, lust.thema);
      return knopf;
    });

  const gruppe = (titel, klasse, knoepfe) => knoepfe.length > 0 && baue('div', { class: klasse, role: 'group', 'aria-label': titel }, ...knoepfe);
  const schliesse = oeffneBlatt({
    titel: 'Worauf hast du Lust?',
    inhalt: [gruppe('Stimmung', 'lustkacheln', stimmungen), gruppe('Länge', 'lustreihe', mengen), gruppe('Thema', 'lustreihe', themen)].filter(Boolean),
  });
}
