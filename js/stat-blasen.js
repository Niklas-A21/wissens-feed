// Deine Themen als schwebende Blasen. Je größer, desto mehr hast du entdeckt. Der Pegel zeigt, wie viel vom ganzen Thema das ist.
// Die Blasen lassen sich anstupsen und ziehen, und beim Scrollen schwappt das Wasser.
import { bewege, pegelFuer, svg, wellenpfad } from './bewegung.js';
import { baue } from './dom.js';
import { prozent } from './stat-ringe.js';
import { themaVon } from './themen.js';

const BREITE = 380;
const HOEHE = 350;
const DICHTE = 0.5; // Dieser Teil der Fläche ist mit Blasen gefüllt.
const KLEIN = 41; // Darunter passt der Name nicht mehr hinein und steht darunter.
let laufnummer = 0;

// ansichten: { Artikel: Map(thema → { zahl, von }), … }, beschreibe(thema) gibt den Text unter den Blasen, beimThema(thema) öffnet die Liste.
export function baueBlasen(ansichten, beschreibe, beimThema) {
  const themen = [...new Set(Object.values(ansichten).flatMap((werte) => [...werte.keys()]))];
  let ansicht = Object.keys(ansichten)[0];
  let gewaehlt = null;
  let schwappen = 0;

  const blasen = themen.map((thema, i) => {
    const { farbe, tief, hell } = themaVon(thema);
    const nr = ++laufnummer;
    const winkel = i * 2.4; // Der goldene Winkel verteilt sie gleichmäßig.
    const teile = {
      kreis: svg('circle', { fill: tief[0] }), ausschnitt: svg('circle', {}), wasser: svg('path', { fill: farbe }), glanz: svg('ellipse', { fill: '#fff', opacity: 0.16 }),
      rand: svg('circle', { fill: 'none', stroke: hell, class: 'blasenrand' }), zahl: svg('text', { class: 'blasenzahl', 'text-anchor': 'middle' }), name: svg('text', { class: 'blasenname', 'text-anchor': 'middle' }, thema),
    };
    const gruppe = svg('g', { class: 'blase', role: 'button', tabindex: '0' },
      svg('clipPath', { id: `blase-${nr}` }, teile.ausschnitt), teile.kreis, svg('g', { 'clip-path': `url(#blase-${nr})` }, teile.wasser), teile.glanz, teile.rand, teile.zahl, teile.name);
    return { thema, gruppe, teile, phase: i * 1.7, x: BREITE / 2 + Math.cos(winkel) * (60 + i * 12), y: HOEHE / 2 + Math.sin(winkel) * (50 + i * 10), vx: 0, vy: 0, r: 4, zielR: 4, pegel: -1, zielPegel: -1, schwung: 3, neigung: 0 };
  });
  const bild = svg('svg', { viewBox: `0 0 ${BREITE} ${HOEHE}`, class: 'blasen', role: 'group', 'aria-label': 'Deine Themen' }, ...blasen.map(({ gruppe }) => gruppe));
  const info = baue('div', { class: 'blasen-info', 'aria-live': 'polite' });
  const reiter = baue('div', { class: 'reiter', role: 'group', 'aria-label': 'Was soll gezählt werden?' }, ...Object.keys(ansichten).map((name) => baue('button', { type: 'button', klick: () => zeige(name) }, name)));

  // Die Fläche einer Blase steht für die Anzahl. Was es noch gar nicht gibt, schwebt als kleiner leerer Kreis mit.
  function zeige(name) {
    ansicht = name;
    for (const knopf of reiter.children) knopf.setAttribute('aria-pressed', knopf.textContent === name);
    const werte = ansichten[name];
    const summe = themen.reduce((bisher, thema) => bisher + (werte.get(thema)?.zahl ?? 0), 0);
    const proStueck = (BREITE * HOEHE * DICHTE) / Math.max(1, summe) / Math.PI;
    for (const blase of blasen) {
      const { zahl, von } = werte.get(blase.thema) ?? { zahl: 0, von: 0 };
      blase.zielR = zahl > 0 ? Math.min(92, Math.max(23, Math.sqrt(zahl * proStueck))) : 17;
      blase.zielPegel = pegelFuer(von > 0 ? zahl / von : 0);
      blase.schwung = 7;
      blase.teile.zahl.textContent = zahl;
      blase.gruppe.classList.toggle('leer-blase', zahl === 0);
      blase.gruppe.setAttribute('aria-label', `${blase.thema}: ${zahl} von ${von}, ${prozent(von > 0 ? (zahl / von) * 100 : 0)}`);
    }
    zeigeInfo();
  }

  function zeigeInfo() {
    for (const { thema, gruppe } of blasen) gruppe.classList.toggle('gewaehlt', thema === gewaehlt);
    if (!gewaehlt) return info.replaceChildren(baue('p', { class: 'leise' }, 'Große Blase: viel entdeckt. Hoher Pegel: Das Thema kennst du schon fast ganz. Tipp eine an.'));
    const { zahl, von } = ansichten[ansicht].get(gewaehlt) ?? { zahl: 0, von: 0 };
    info.replaceChildren(
      baue('p', {}, baue('strong', {}, gewaehlt), ` · ${zahl} von ${von} ${ansicht === 'Artikel' ? 'Artikeln' : ansicht === 'Fakten' ? 'Fakten' : 'Wörtern'} (${prozent(von > 0 ? (zahl / von) * 100 : 0)})`),
      baue('p', { class: 'leise' }, beschreibe(gewaehlt)),
      ...((ansichten.Artikel?.get(gewaehlt)?.zahl ?? 0) > 0 ? [baue('button', { type: 'button', class: 'textknopf', klick: () => beimThema(gewaehlt) }, 'Gelesene Artikel zeigen')] : []));
  }

  let zug = null;
  const ortVon = ({ clientX, clientY }) => {
    const { left, top, width } = bild.getBoundingClientRect();
    return { x: ((clientX - left) / width) * BREITE, y: ((clientY - top) / width) * BREITE };
  };
  const waehle = (blase) => {
    gewaehlt = gewaehlt === blase.thema ? null : blase.thema;
    blase.schwung = 9;
    blase.vy -= 50;
    zeigeInfo();
  };
  for (const blase of blasen) {
    blase.gruppe.addEventListener('pointerdown', (ereignis) => {
      zug = { blase, ...ortVon(ereignis), start: ereignis.clientX + ereignis.clientY, gezogen: false };
      blase.gruppe.setPointerCapture(ereignis.pointerId);
    });
    blase.gruppe.addEventListener('pointermove', (ereignis) => {
      if (zug?.blase !== blase) return;
      Object.assign(zug, ortVon(ereignis));
      if (Math.abs(ereignis.clientX + ereignis.clientY - zug.start) > 8) zug.gezogen = true;
    });
    blase.gruppe.addEventListener('pointercancel', () => (zug = null)); // Senkrecht wischen scrollt die Seite.
    blase.gruppe.addEventListener('pointerup', () => setTimeout(() => (zug = null)));
    blase.gruppe.addEventListener('click', () => !zug?.gezogen && waehle(blase));
    blase.gruppe.addEventListener('keydown', (ereignis) => {
      if (!['Enter', ' '].includes(ereignis.key)) return;
      ereignis.preventDefault();
      waehle(blase);
    });
  }

  // Beim Scrollen schwappt alles ein wenig mit.
  let scrollVorher = null;
  function miss() {
    const { top } = bild.getBoundingClientRect();
    const weg = scrollVorher === null ? 0 : top - scrollVorher;
    scrollVorher = top;
    schwappen += (Math.max(-30, Math.min(30, weg)) - schwappen) * 0.25;
  }

  function schritt(dauer, zeit) {
    miss();
    for (const blase of blasen) {
      blase.r += (blase.zielR - blase.r) * Math.min(1, dauer * 5);
      blase.pegel += (blase.zielPegel - blase.pegel) * Math.min(1, dauer * 2.2);
      blase.vx += ((BREITE / 2 - blase.x) * 1.1 + Math.sin(zeit * 0.7 + blase.phase) * 16) * dauer;
      blase.vy += ((HOEHE / 2 - blase.y) * 1.5 + Math.cos(zeit * 0.6 + blase.phase * 1.3) * 16 + schwappen * 28) * dauer;
      if (zug?.blase === blase && zug.gezogen) {
        blase.vx = (zug.x - blase.x) * 12;
        blase.vy = (zug.y - blase.y) * 12;
      }
    }
    for (let i = 0; i < blasen.length; i++) {
      for (let j = i + 1; j < blasen.length; j++) stosse(blasen[i], blasen[j]);
    }
    for (const blase of blasen) {
      const vorher = blase.vx;
      blase.vx *= 1 - Math.min(1, dauer * 1.6);
      blase.vy *= 1 - Math.min(1, dauer * 1.6);
      const unten = blase.zielR < KLEIN ? 17 : 2; // Platz für den Namen unter kleinen Blasen
      blase.x = Math.max(blase.r + 2, Math.min(BREITE - blase.r - 2, blase.x + blase.vx * dauer));
      blase.y = Math.max(blase.r + 2, Math.min(HOEHE - blase.r - unten, blase.y + blase.vy * dauer));
      blase.neigung += (Math.max(-0.35, Math.min(0.35, -vorher / 260)) - blase.neigung) * Math.min(1, dauer * 4);
      blase.schwung += (1.6 + Math.min(6, Math.abs(schwappen) * 0.5) - blase.schwung) * Math.min(1, dauer * 1.5);
      male(blase, zeit);
    }
  }

  zeige(ansicht);
  const huelle = baue('div', { class: 'blasen-box' }, reiter, bild, info);
  bewege(bild, schritt);
  return huelle;
}

function stosse(a, b) {
  // Kleine Blasen brauchen unten noch Platz für ihren Namen. Ihr Kreis ist deshalb größer und sitzt etwas tiefer.
  const extra = (blase) => (blase.zielR < KLEIN ? 9 : 0);
  const platz = (blase) => blase.r + 1.5 + extra(blase);
  const [dx, dy] = [b.x - a.x, b.y + extra(b) - a.y - extra(a)];
  const abstand = Math.hypot(dx, dy) || 0.01;
  const zuNah = platz(a) + platz(b) - abstand;
  if (zuNah <= 0) return;
  const [nx, ny] = [dx / abstand, dy / abstand];
  const anteilA = b.r ** 2 / (a.r ** 2 + b.r ** 2); // Die Kleinere weicht aus.
  a.x -= nx * zuNah * anteilA * 0.5;
  a.y -= ny * zuNah * anteilA * 0.5;
  b.x += nx * zuNah * (1 - anteilA) * 0.5;
  b.y += ny * zuNah * (1 - anteilA) * 0.5;
  const tempo = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (tempo >= 0) return;
  a.vx += tempo * nx * anteilA;
  a.vy += tempo * ny * anteilA;
  b.vx -= tempo * nx * (1 - anteilA);
  b.vy -= tempo * ny * (1 - anteilA);
}

function male({ gruppe, teile, x, y, r, pegel, zielR, schwung, neigung, phase }, zeit) {
  const klein = zielR < KLEIN;
  gruppe.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
  for (const teil of [teile.kreis, teile.ausschnitt, teile.rand]) teil.setAttribute('r', r.toFixed(1));
  teile.wasser.setAttribute('d', wellenpfad(r, pegel, zeit + phase, schwung * Math.min(1, r / 50), neigung));
  teile.glanz.setAttribute('cx', -r * 0.34);
  teile.glanz.setAttribute('cy', -r * 0.5);
  teile.glanz.setAttribute('rx', r * 0.26);
  teile.glanz.setAttribute('ry', r * 0.13);
  teile.glanz.setAttribute('transform', `rotate(-32 ${-r * 0.34} ${-r * 0.5})`);
  teile.zahl.setAttribute('font-size', Math.max(16, Math.min(38, r * 0.56)).toFixed(1));
  teile.zahl.setAttribute('y', klein ? 6 : 3);
  teile.name.setAttribute('y', klein ? r + 13 : Math.min(24, r * 0.38) + 2);
  teile.name.setAttribute('font-size', klein ? 11.5 : Math.min(14.5, r * 0.27).toFixed(1));
  gruppe.classList.toggle('klein', klein);
}
