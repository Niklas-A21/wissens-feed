// Die Einladung zu einer Staffel im Feed, die Übersicht mit allen Folgen und die Zeile in den Listen.
import { oeffneBlatt } from './blatt.js';
import { baue, melde, symbol } from './dom.js';
import { oeffneLeseansicht } from './leseansicht.js';
import { motivFuer } from './motive.js';
import { datenZu, istGelesen } from './nutzerdaten.js';
import { baueSorte } from './sorte.js';
import { anteilDerFolge, anteilDerStaffel, beginne, folgenVon, istBegonnen, istDurch, istPausiert, lassRuhen, naechsteFolge, pausiere } from './staffeln.js';
import { baueAbschluss, baueFolgenbalken, baueFuellstand, kurztitel, staffelnNachStand } from './staffelteile.js';
import { zeigeSterne } from './sterne.js';
import { faerbe } from './themen.js';

const sichere = (vorgang) => vorgang.catch((fehler) => console.error(fehler));
const minuten = (folge) => folge.explanation.minutes ?? 4;

function lies(staffel, folge) {
  sichere(beginne(staffel));
  oeffneLeseansicht(folge);
}

const umfang = (staffel) => {
  const folgen = folgenVon(staffel);
  return `${folgen.length} Folgen, je etwa ${Math.round(folgen.reduce((summe, folge) => summe + minuten(folge), 0) / folgen.length)} Minuten`;
};

// Eine ganze Seite im Feed. Ist die Staffel schon angefangen, steht hier stattdessen, wie es weitergeht.
export function baueEinladung(staffel, weiter) {
  const begonnen = istBegonnen(staffel);
  const naechste = naechsteFolge(staffel);
  const seite = baue('section', { class: 'platz staffelseite', 'aria-label': `Staffel: ${staffel.title}` },
    baue('div', { class: 'bild' }, motivFuer(staffel)),
    baue('header', { class: 'kopf' }, baueSorte('staffel', 'Staffel', staffel.topic, umfang(staffel))),
    baue('div', { class: 'staffel-text' },
      baue('h2', {}, staffel.title),
      begonnen && baueFolgenbalken(staffel),
      baue('p', {}, staffel.blurb),
      baue('ol', { class: 'folgenvorschau' }, ...folgenVon(staffel).map((folge) => baue('li', { class: istGelesen(datenZu(folge.id)) ? 'fertig' : '' }, kurztitel(folge))))),
    baue('div', { class: 'staffel-knoepfe' },
      naechste && baue('button', { type: 'button', class: 'gross voll', klick: () => lies(staffel, naechste) }, begonnen ? `Weiter mit Folge ${naechste.series.part}` : `Staffel anfangen · ${minuten(naechste)} Min`),
      begonnen ? baue('button', { type: 'button', class: 'textknopf', klick: () => oeffneStaffel(staffel) }, 'Alle Folgen ansehen')
        : baue('button', { type: 'button', class: 'textknopf', klick: () => {
          sichere(lassRuhen(staffel, 'geradeNicht'));
          melde('Liegt unter „Mein Wissen“, falls du doch magst.');
          weiter();
        } }, 'Gerade nicht')));
  faerbe(seite, staffel.topic, 1);
  return seite;
}

// Alle Folgen auf einen Blick. Nichts ist gesperrt, jede Folge lässt sich auch einzeln lesen.
export function oeffneStaffel(staffel, danach = () => {}) {
  const naechste = naechsteFolge(staffel);
  const begonnen = istBegonnen(staffel);
  const weiterlesen = naechste && baue('button', { type: 'button', class: 'gross voll', klick: () => { schliesse(); lies(staffel, naechste); } }, begonnen ? `Weiter mit Folge ${naechste.series.part} · ${minuten(naechste)} Min` : `Staffel anfangen · ${minuten(naechste)} Min`);
  if (weiterlesen) faerbe(weiterlesen, staffel.topic);
  const schliesse = oeffneBlatt({
    titel: staffel.title,
    text: umfang(staffel),
    beimSchliessen: () => danach(),
    inhalt: [
      baue('div', { class: 'staffel-stand' }, baueFuellstand(anteilDerStaffel(staffel), staffel.topic), baue('p', {}, staffel.blurb)),
      weiterlesen,
      baueWeg(staffel, (folge) => { schliesse(); lies(staffel, folge); }),
      ...(naechste ? [] : baueAbschluss(staffel)),
      naechste && begonnen && baue('button', { type: 'button', class: 'textknopf', klick: () => {
        const ruht = istPausiert(staffel);
        sichere(ruht ? beginne(staffel) : pausiere(staffel));
        schliesse();
        melde(ruht ? 'Die nächste Folge kommt wieder in den Feed.' : 'Die Staffel kommt nicht mehr von selbst in den Feed.');
      } }, istPausiert(staffel) ? 'Folgen wieder im Feed zeigen' : 'Nicht mehr im Feed zeigen'),
    ].filter(Boolean),
  });
}

// Die Folgen als Stationen an einer Linie, die sich mit dem Lesen füllt.
function baueWeg(staffel, oeffne) {
  const weg = baue('ol', { class: 'folgenweg' }, ...folgenVon(staffel).map((folge) => {
    const anteil = anteilDerFolge(folge);
    const { sterne } = datenZu(folge.id);
    const station = baue('li', { class: anteil === 1 ? 'fertig' : anteil > 0 ? 'angefangen' : '' },
      baue('button', { type: 'button', klick: () => oeffne(folge) },
        baue('b', {}, anteil === 1 ? symbol('haken') : String(folge.series.part)),
        baue('span', {}, baue('strong', {}, kurztitel(folge)), sterne > 0 && zeigeSterne(sterne),
          baue('small', {}, anteil === 1 ? 'Gelesen' : anteil > 0 ? `Angefangen, ${Math.round(anteil * 100)} %` : `${minuten(folge)} Min`))));
    station.style.setProperty('--anteil', anteil);
    return station;
  }));
  faerbe(weg, staffel.topic);
  return weg;
}

// Alle Staffeln untereinander, für „Gelesen“ und die Statistik. null, solange es keine gibt.
export function baueStaffelliste(danach, nurAngefangene = false) {
  const alle = staffelnNachStand().filter(({ staffel }) => !nurAngefangene || istBegonnen(staffel));
  if (alle.length === 0) return null;
  return baue('div', { class: 'staffelliste' }, ...alle.map(({ staffel, anteil }) => {
    const naechste = naechsteFolge(staffel);
    const zeile = baue('button', { type: 'button', class: 'staffelzeile', klick: () => oeffneStaffel(staffel, danach) },
      baueFuellstand(anteil, staffel.topic),
      baue('span', {}, baue('small', {}, istDurch(staffel) ? 'Staffel, ganz gelesen' : istBegonnen(staffel) ? 'Deine Staffel' : 'Neue Staffel'), baue('strong', {}, staffel.title),
        baueFolgenbalken(staffel, istBegonnen(staffel) ? naechste : undefined),
        baue('small', {}, !naechste ? 'Alle Folgen und der Abschluss' : istBegonnen(staffel) ? `Als Nächstes: Folge ${naechste.series.part}` : umfang(staffel))));
    faerbe(zeile, staffel.topic);
    return zeile;
  }));
}
