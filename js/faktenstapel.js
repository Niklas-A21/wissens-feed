// Der Faktenstapel im Feed: nach rechts wischen heißt interessant, nach links eher nicht.
// Hoch und runter wischen bleibt dem Feed vorbehalten. Am Ende liegt noch einmal da, was dich interessiert hat,
// und du kannst dir zu jedem Fakt eine ganze Karte wünschen.
import { baue, melde, symbol } from './dom.js';
import { holeFakt, istOffen, istWiederDran, nimmWischenZurueck, urteilZu, wische } from './fakten.js';
import { motivFuer, varianteVon } from './motive.js';
import { baueSorte } from './sorte.js';
import { faerbe } from './themen.js';
import { baueWunschknopf, istGewuenscht, vergissWunsch, wuenscheMehr } from './wuensche.js';

const WEIT_GENUG = 90; // Pixel
const FLUG = { interessant: [130, 0, 16], weiter: [-130, 0, -16], gewusst: [0, -120, 0], mehr: [130, -20, 16] }; // x %, y %, Drehung

// danach() wird aufgerufen, wenn der Stapel leer ist und nichts Interessantes dabei war.
export function baueFaktenstapel(ids, danach) {
  const stapel = baue('div', { class: 'stapel frisch' }); // „frisch“ lässt die oberste Karte kurz winken, bis du sie anfasst.
  const zurueck = baue('button', { type: 'button', class: 'textknopf', klick: nimmZurueck }, 'Rückgängig');
  const knopf = (urteil, zeichen, text) => baue('button', { type: 'button', class: `klein wahl-${urteil}`, klick: () => entscheide(urteil) }, symbol(zeichen), text);
  const zaehler = baue('p', { class: 'fakten-zaehler' });
  const knoepfe = baue('footer', { class: 'fuss' }, knopf('weiter', 'zu', 'Eher nicht'), knopf('gewusst', 'haken', 'Wusste ich'), knopf('interessant', 'herz', 'Interessant'), knopf('mehr', 'lupe', 'Mehr wissen'));
  const platz = baue('article', { class: 'platz fakten', 'aria-label': 'Fakten zum Wischen' },
    baue('header', { class: 'fakten-kopf' }, baueSorte('stapel', 'Fakten'), zaehler, zurueck), stapel, knoepfe);
  let letzter = null;
  let mitWunsch = false; // Kam der Wunsch zum letzten Fakt erst durch „Mehr wissen“ dazu?
  let kannteSchon = false; // War der letzte Fakt einer von früher?
  let fliegt = false;
  const wahl = new Map(); // id → was du eben gewählt hast

  function zeichne() {
    const alle = ids.map(holeFakt).filter(Boolean);
    const offene = alle.filter(({ id }) => istOffen(id));
    zaehler.textContent = offene.length > 0 ? `${alle.length - offene.length + 1} von ${alle.length}` : '';
    zurueck.hidden = !letzter;
    knoepfe.classList.toggle('unsichtbar', offene.length === 0);
    knoepfe.inert = offene.length === 0;
    if (offene.length === 0) {
      stapel.replaceChildren(baueEnde(alle.filter(({ id }) => ['interessant', 'mehr'].includes(wahl.get(id) ?? urteilZu(id)))));
      return;
    }
    // Die nächsten Fakten schauen schon hinter dem obersten hervor.
    stapel.replaceChildren(...offene.slice(0, 3).reverse().map(baueFaktkarte));
    const oben = stapel.lastElementChild;
    [...stapel.children].forEach((karte) => (karte.inert = karte !== oben));
    macheWischbar(oben, entscheide);
  }

  function entscheide(urteil) {
    const oben = stapel.lastElementChild;
    if (fliegt || !oben?.dataset.fakt) return;
    fliegt = true;
    stapel.classList.remove('frisch');
    letzter = oben.dataset.fakt;
    mitWunsch = urteil === 'mehr' && !istGewuenscht(letzter);
    kannteSchon = istWiederDran(letzter);
    wahl.set(letzter, urteil);
    sichere(wische(letzter, urteil));
    if (mitWunsch) {
      sichere(wuenscheMehr(holeFakt(letzter)));
      melde('Steht auf deiner Wunschliste.');
    }
    const [x, y, drehung] = FLUG[urteil];
    zeigeStempel(oben, urteil, 1);
    oben.classList.add('fliegt');
    oben.style.transform = `translate(${x}%, ${y}%) rotate(${drehung}deg)`;
    setTimeout(() => {
      fliegt = false;
      zeichne();
      if (!stapel.querySelector('[data-fakt], .fundliste')) danach();
    }, 280);
  }

  function nimmZurueck() {
    if (fliegt || !letzter) return;
    wahl.delete(letzter);
    sichere(nimmWischenZurueck(letzter, kannteSchon));
    if (mitWunsch) sichere(vergissWunsch(letzter));
    mitWunsch = false;
    // Der zurückgeholte Fakt soll wieder oben liegen.
    ids.splice(0, ids.length, letzter, ...ids.filter((id) => id !== letzter));
    letzter = null;
    zeichne();
  }

  zeichne();
  return platz;
}

const sichere = (vorgang) => vorgang.catch((fehler) => {
  console.error(fehler);
  melde('Das konnte leider nicht gespeichert werden.');
});

// Der Stapel ist leer. Zu allem, was dich interessiert hat, kannst du jetzt in Ruhe mehr verlangen.
function baueEnde(interessante) {
  if (interessante.length === 0) return baue('div', { class: 'stapel-ende leer' }, baue('h2', {}, 'Das waren die Fakten'), baue('p', {}, 'Weiter geht es mit den Artikeln.'));
  return baue('div', { class: 'stapel-ende' },
    baue('h2', {}, interessante.length === 1 ? 'Der hat dir gefallen' : 'Die haben dir gefallen'),
    baue('p', {}, 'Willst du zu etwas mehr wissen? Dann kommt samstags eine ganze Karte dazu.'),
    baue('ul', { class: 'fundliste' }, ...interessante.map((fakt) => {
      const wunsch = baueWunschknopf(fakt);
      wunsch.querySelector('.schonda').before(baue('a', { class: 'textknopf', href: fakt.source.url, target: '_blank', rel: 'noopener noreferrer' }, 'Gleich nachlesen'));
      const eintrag = baue('li', {}, baue('strong', {}, fakt.title), wunsch);
      faerbe(eintrag, fakt.topic);
      return eintrag;
    })),
    baue('p', { class: 'leise' }, 'Alle bleiben unter „Mein Wissen“ bei „Gemerkt“.'));
}

function baueFaktkarte(fakt) {
  const karte = baue('div', { class: 'faktkarte', 'data-fakt': fakt.id },
    baue('div', { class: 'bild' }, motivFuer(fakt, 'YMid')),
    baue('div', { class: 'fakt-text' },
      baue('p', { class: 'fakt-thema' }, istWiederDran(fakt.id) ? `${fakt.topic} · Hat dir gefallen` : fakt.topic),
      baue('h2', {}, fakt.title),
      baue('p', {}, fakt.text),
      baue('a', { class: 'fakt-quelle', href: fakt.source.url, target: '_blank', rel: 'noopener noreferrer', draggable: 'false' }, `Quelle: ${fakt.source.title}`)),
    baue('span', { class: 'stempel stempel-interessant', 'aria-hidden': 'true' }, 'Interessant'),
    baue('span', { class: 'stempel stempel-mehr', 'aria-hidden': 'true' }, 'Mehr wissen'),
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
    karte.parentElement.classList.remove('frisch');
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
