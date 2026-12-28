// Der Faktenstapel im Feed: nach rechts wischen heißt interessant, nach links eher nicht.
// Hoch und runter wischen bleibt dem Feed vorbehalten.
import { baue, melde, symbol } from './dom.js';
import { beurteile, holeFakt, nimmUrteilZurueck, urteilZu } from './fakten.js';
import { motivFuer, varianteVon } from './motive.js';
import { faerbe } from './themen.js';

const WEIT_GENUG = 90; // Pixel
const FLUG = { interessant: [130, 0, 16], weiter: [-130, 0, -16], gewusst: [0, -120, 0] }; // x %, y %, Drehung

// danach() wird aufgerufen, wenn der Stapel leer ist.
export function baueFaktenstapel(ids, danach) {
  const stapel = baue('div', { class: 'stapel' });
  const zurueck = baue('button', { type: 'button', class: 'textknopf', klick: nimmZurueck }, 'Rückgängig');
  const knopf = (urteil, zeichen, text) => baue('button', { type: 'button', class: `klein wahl-${urteil}`, klick: () => entscheide(urteil) }, symbol(zeichen), text);
  const knoepfe = baue('footer', { class: 'fuss' }, knopf('weiter', 'zu', 'Eher nicht'), knopf('gewusst', 'haken', 'Wusste ich'), knopf('interessant', 'herz', 'Interessant'));
  const platz = baue('article', { class: 'platz fakten', 'aria-label': 'Fakten zum Wischen' },
    baue('header', { class: 'fakten-kopf' }, baue('p', {}, baue('strong', {}, 'Kurz und gut'), ' · Fakten'), zurueck), stapel, knoepfe);
  let letzter = null;
  let fliegt = false;

  function zeichne() {
    const offene = ids.map(holeFakt).filter((fakt) => fakt && !urteilZu(fakt.id));
    zurueck.hidden = !letzter;
    knoepfe.classList.toggle('unsichtbar', offene.length === 0);
    knoepfe.inert = offene.length === 0;
    if (offene.length === 0) {
      stapel.replaceChildren(baue('div', { class: 'stapel-ende' }, baue('h2', {}, 'Das waren die Fakten'), baue('p', {}, 'Was du interessant fandest, liegt unter „Mein Wissen“ bei „Gemerkt“.')));
      return;
    }
    // Der nächste Fakt schaut schon hinter dem obersten hervor.
    stapel.replaceChildren(...offene.slice(0, 2).reverse().map(baueFaktkarte));
    const oben = stapel.lastElementChild;
    [...stapel.children].forEach((karte) => (karte.inert = karte !== oben));
    macheWischbar(oben, entscheide);
    faerbe(platz, offene[0].topic, varianteVon(offene[0].id));
  }

  function entscheide(urteil) {
    const oben = stapel.lastElementChild;
    if (fliegt || !oben?.dataset.fakt) return;
    fliegt = true;
    letzter = oben.dataset.fakt;
    beurteile(letzter, urteil).catch((fehler) => {
      console.error(fehler);
      melde('Das konnte leider nicht gespeichert werden.');
    });
    const [x, y, drehung] = FLUG[urteil];
    zeigeStempel(oben, urteil, 1);
    oben.classList.add('fliegt');
    oben.style.transform = `translate(${x}%, ${y}%) rotate(${drehung}deg)`;
    setTimeout(() => {
      fliegt = false;
      zeichne();
      if (!stapel.querySelector('[data-fakt]')) danach();
    }, 280);
  }

  function nimmZurueck() {
    if (fliegt || !letzter) return;
    nimmUrteilZurueck(letzter);
    // Der zurückgeholte Fakt soll wieder oben liegen.
    ids.splice(0, ids.length, letzter, ...ids.filter((id) => id !== letzter));
    letzter = null;
    zeichne();
  }

  zeichne();
  return platz;
}

function baueFaktkarte(fakt) {
  const karte = baue('div', { class: 'faktkarte', 'data-fakt': fakt.id },
    baue('div', { class: 'bild' }, motivFuer(fakt, 'YMid')),
    baue('div', { class: 'fakt-text' },
      baue('p', { class: 'fakt-thema' }, fakt.topic),
      baue('h2', {}, fakt.title),
      baue('p', {}, fakt.text),
      baue('a', { class: 'fakt-quelle', href: fakt.source.url, target: '_blank', rel: 'noopener noreferrer', draggable: 'false' }, `Quelle: ${fakt.source.title}`)),
    baue('span', { class: 'stempel stempel-interessant', 'aria-hidden': 'true' }, 'Interessant'),
    baue('span', { class: 'stempel stempel-weiter', 'aria-hidden': 'true' }, 'Eher nicht'),
    baue('span', { class: 'stempel stempel-gewusst', 'aria-hidden': 'true' }, 'Wusste ich'));
  faerbe(karte, fakt.topic, varianteVon(fakt.id));
  return karte;
}

function zeigeStempel(karte, urteil, staerke) {
  for (const stempel of karte.querySelectorAll('.stempel')) stempel.style.opacity = stempel.classList.contains(`stempel-${urteil}`) ? staerke : 0;
}

function macheWischbar(karte, entscheide) {
  let start = null; // { x, y, zeit }
  let zieht = false;
  const lasseLos = () => {
    start = null;
    zieht = false;
    karte.classList.remove('gezogen');
    karte.style.transform = '';
    zeigeStempel(karte, '', 0);
  };
  karte.addEventListener('pointerdown', (ereignis) => {
    if (ereignis.target.closest('a')) return;
    start = { x: ereignis.clientX, y: ereignis.clientY, zeit: ereignis.timeStamp };
  });
  karte.addEventListener('pointermove', (ereignis) => {
    if (!start) return;
    const x = ereignis.clientX - start.x;
    if (!zieht) {
      if (Math.abs(x) < 8 || Math.abs(x) < Math.abs(ereignis.clientY - start.y)) return;
      zieht = true;
      karte.setPointerCapture(ereignis.pointerId);
      karte.classList.add('gezogen');
    }
    karte.style.transform = `translateX(${x}px) rotate(${x / 22}deg)`;
    zeigeStempel(karte, x > 0 ? 'interessant' : 'weiter', Math.min(1, Math.abs(x) / WEIT_GENUG));
  });
  karte.addEventListener('pointerup', (ereignis) => {
    if (!zieht) return lasseLos();
    const x = ereignis.clientX - start.x;
    const schnell = Math.abs(x) > 35 && Math.abs(x) / (ereignis.timeStamp - start.zeit) > 0.6;
    if (Math.abs(x) < WEIT_GENUG && !schnell) return lasseLos();
    karte.classList.remove('gezogen');
    start = null;
    entscheide(x > 0 ? 'interessant' : 'weiter');
  });
  karte.addEventListener('pointercancel', lasseLos);
}
