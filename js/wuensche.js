// Kartenwünsche: Was dich neugierig macht oder was du selbst einträgst, kann eine eigene Karte werden.
// Die App schreibt selbst keine Karten. Sie merkt sich den Wunsch, und du gibst die Liste an Claude weiter.
import { oeffneBlatt } from './blatt.js';
import { baue, melde, symbol } from './dom.js';
import { einstellungen } from './einstellungen.js';
import { WUNSCHERINNERUNG } from './konfiguration.js';
import { baueSammlung } from './sammlung.js';

const sammlung = baueSammlung('wuensche'); // Felder: titel, genauer (was daran interessiert), seit, link, geschicktAm. Die id gehört zum Fakt oder Zeitpunkt oder beginnt mit "wunsch-".

export const ladeWuensche = sammlung.lade;
export const istGewuenscht = (id) => Boolean(sammlung.hole(id));
export const vergissWunsch = sammlung.entferne;

// Wünsche, zu denen es noch keine Karte gibt, der älteste zuerst.
export function offeneWuensche(karten) {
  const erfuellt = new Set(karten.map(({ wish }) => wish));
  return sammlung.alle().filter(({ id }) => !erfuellt.has(id)).sort((a, b) => a.seit - b.seit);
}

// Wünsche, die Claude noch nicht kennt.
export const neueWuensche = (karten) => offeneWuensche(karten).filter(({ geschicktAm }) => !geschicktAm);

export async function merkeGeschickt(wuensche) {
  for (const { id } of wuensche) await sammlung.aendere(id, { geschicktAm: Date.now() });
}

// Hat sich genug angesammelt, um freundlich daran zu erinnern?
export function erinnerungFaellig(karten, jetzt = Date.now()) {
  const vorTagen = (tage) => jetzt - tage * 24 * 60 * 60 * 1000;
  if (einstellungen.wunschErinnertAm > vorTagen(WUNSCHERINNERUNG.pauseTage)) return false;
  const neue = neueWuensche(karten);
  return neue.length >= WUNSCHERINNERUNG.abAnzahl || neue[0]?.seit < vorTagen(WUNSCHERINNERUNG.nachTagen);
}

// Ein eigener Wunsch: ein Thema, ein Wort, eine Person oder nur ein Link.
export const merkeWunsch = (titel, link = '') => sammlung.aendere(`wunsch-${Date.now()}`, { titel, link, seit: Date.now() });

// Wünsche, zu denen die Karte schon da ist: [{ id, karte }]
export function erfuellteWuensche(karten) {
  return karten.filter(({ wish }) => wish && istGewuenscht(wish)).map((karte) => ({ id: karte.wish, karte }));
}

// Zum Ändern eines Wunschs: worum es geht und was daran besonders interessiert. Gespeichert wird beim Tippen.
// fertig() läuft nach „Fertig“ und nach „Wunsch entfernen“.
export function baueWunschfelder(id, fertig) {
  const start = { ...sammlung.hole(id) };
  const titel = baue('input', { class: 'notizfeld', type: 'text', maxlength: '300', autocomplete: 'off', 'aria-label': 'Worum geht es?' });
  const genauer = baue('textarea', { class: 'notizfeld', rows: '3', maxlength: '600', 'aria-label': 'Was genau interessiert dich?', placeholder: 'Zum Beispiel: vor allem sein Hauptwerk. Dürfen auch zwei Karten sein.' });
  titel.value = start.titel;
  genauer.value = start.genauer ?? '';
  const sichere = () => {
    const neu = { titel: titel.value.trim() || start.titel, genauer: genauer.value.trim() };
    const anders = neu.titel !== start.titel || neu.genauer !== (start.genauer ?? '');
    // Was Claude noch in der alten Fassung kennt, wird beim nächsten Mal wieder mitgeschickt.
    versuche(sammlung.aendere(id, { ...neu, geschicktAm: anders ? null : start.geschicktAm }));
  };
  for (const feld of [titel, genauer]) feld.addEventListener('input', sichere);
  const entferne = () => versuche(vergissWunsch(id)).then(fertig);
  return baue('div', { class: 'wunschfelder' },
    baue('label', {}, 'Worum geht es?', titel), baue('label', {}, 'Was genau interessiert dich? (freiwillig)', genauer),
    baue('button', { type: 'button', class: 'gross voll', klick: fertig }, 'Fertig'),
    baue('button', { type: 'button', class: 'textknopf', klick: entferne }, 'Wunsch entfernen'));
}

const versuche = (vorgang) => vorgang.catch((fehler) => {
  console.error(fehler);
  melde('Das konnte leider nicht gespeichert werden.');
});

// „Dazu will ich mehr“. Ein Tipp genügt, danach kannst du noch sagen, was genau dich interessiert.
export function baueWunschknopf({ id, title }) {
  const wort = baue('span', {});
  const knopf = baue('button', { type: 'button', class: 'wunschknopf', klick: () => tippe() }, symbol('herz'), wort);
  const mehr = baue('button', { type: 'button', class: 'textknopf', klick: () => oeffne() });
  const zeige = () => {
    const gewuenscht = istGewuenscht(id);
    knopf.setAttribute('aria-pressed', gewuenscht);
    wort.textContent = gewuenscht ? 'Karte gewünscht' : 'Dazu will ich mehr';
    mehr.hidden = !gewuenscht;
    mehr.textContent = sammlung.hole(id)?.genauer ? 'Ändern' : 'Was genau?';
  };
  const oeffne = () => {
    const schliesse = oeffneBlatt({ titel: 'Dazu will ich mehr', inhalt: [baueWunschfelder(id, () => schliesse())], beimSchliessen: zeige });
  };
  function tippe() {
    // Was du dazugeschrieben hast, soll nicht durch einen Tipp aufs Herz verschwinden.
    if (sammlung.hole(id)?.genauer) return oeffne();
    const neu = !istGewuenscht(id);
    versuche(neu ? sammlung.aendere(id, { titel: title, seit: Date.now() }) : sammlung.entferne(id));
    zeige();
    if (neu) melde('Gemerkt. Deine Wünsche stehen unter „Mein Wissen“.');
  }
  zeige();
  return baue('div', { class: 'wunschzeile' }, knopf, mehr);
}

export const wunschText = (karten, wuensche = offeneWuensche(karten)) => wuensche.map(({ id, titel, link, genauer }) =>
  `- ${titel}${link && !titel.includes(link) ? ` ${link}` : ''}${genauer ? `. Genauer: ${genauer.replace(/\s+/g, ' ')}` : ''} ("wish":"${id}")`).join('\n');
