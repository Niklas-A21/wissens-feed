// Alles, was du gelesen hast: nach Thema filtern und sortieren. Die Suche findet auch Ungelesenes.
import { baue, symbol } from './dom.js';
import { oeffneEintrag } from './eigenes.js';
import { einstellungen, setze } from './einstellungen.js';
import { enthaelt, oeffneKartenblatt, suchtext, trifftGenau } from './kartenliste.js';
import { datenZu, istEigen, istGelesen, lesungenVon } from './nutzerdaten.js';
import { istVideo } from './original.js';
import { baueStaffelliste } from './staffelansicht.js';
import { erfuellteWuensche, neueWuensche } from './wuensche.js';
import { oeffneWunschfeld } from './wunschfeld.js';
import { baueZeile } from './zeile.js';

const zuletzt = (karte) => Math.max(0, ...lesungenVon(datenZu(karte.id)).map(({ am }) => am));
const sterne = (karte) => datenZu(karte.id).sterne ?? 0;
const nachZeit = (a, b) => zuletzt(b) - zuletzt(a);

const SORTIERUNGEN = {
  neu: ['Zuletzt gelesen', nachZeit],
  best: ['Beste Bewertung', (a, b) => sterne(b) - sterne(a) || nachZeit(a, b)],
  thema: ['Nach Thema', (a, b) => a.topic.localeCompare(b.topic, 'de') || nachZeit(a, b)],
  oft: ['Am häufigsten gelesen', (a, b) => lesungenVon(datenZu(b.id)).length - lesungenVon(datenZu(a.id)).length || nachZeit(a, b)],
  lang: ['Längste Artikel', (a, b) => (b.source?.minutes ?? 0) - (a.source?.minutes ?? 0)],
  alt: ['Zuerst gelesen', (a, b) => nachZeit(b, a)],
};

const EIGENE = 'Eigene Einträge'; // steht im Filter neben den Themen
const gehoertZu = (karte, thema) => !thema || (thema === EIGENE ? istEigen(datenZu(karte.id)) : karte.topic === thema);

export function baueBibliothek() {
  let karten = [];
  let thema = null;
  const suche = baue('input', { type: 'search', class: 'suche', placeholder: 'Suchen', 'aria-label': 'Alle Karten durchsuchen', enterkeyhint: 'search' });
  const auswahl = baue('select', { 'aria-label': 'Sortieren' }, ...Object.entries(SORTIERUNGEN).map(([wert, [name]]) => baue('option', { value: wert }, name)));
  const anzahl = baue('span', { class: 'leise' });
  const kopf = baue('div', { class: 'sortierung' }, anzahl, auswahl);
  const filter = baue('div', { class: 'filter', role: 'group', 'aria-label': 'Nach Thema filtern' });
  const liste = baue('div', { class: 'liste' });
  const staffeln = baue('div', {});
  const wunschkachel = baueNeu('lupe', 'Will ich wissen', '', oeffneWunschfeld);
  suche.addEventListener('input', zeichne);
  auswahl.addEventListener('change', () => {
    setze({ sortierung: auswahl.value });
    zeichne();
  });

  function zeichne() {
    const wartend = neueWuensche(karten).length;
    const sindDa = erfuellteWuensche(karten).some(({ karte }) => !istGelesen(datenZu(karte.id)));
    wunschkachel.querySelector('small').textContent = wartend === 0 ? (sindDa ? 'Deine Karten sind da' : 'Thema, Wort, Person oder Videolink') : wartend === 1 ? '1 Wunsch noch nicht verschickt' : `${wartend} Wünsche noch nicht verschickt`;
    staffeln.replaceChildren(...[baueStaffelliste(zeichne)].filter(Boolean));
    const gelesene = karten.filter((karte) => istGelesen(datenZu(karte.id)));
    const themen = [...new Set(gelesene.map((karte) => karte.topic))].sort((a, b) => a.localeCompare(b, 'de'));
    const mitEigenen = gelesene.some((karte) => istEigen(datenZu(karte.id)));
    if (mitEigenen) themen.unshift(EIGENE);
    if (!themen.includes(thema)) thema = null;
    const sortierung = Object.hasOwn(SORTIERUNGEN, einstellungen.sortierung) ? einstellungen.sortierung : 'neu';
    auswahl.value = sortierung;
    kopf.hidden = gelesene.length === 0;
    filter.replaceChildren(...(themen.length > 1 ? [null, ...themen] : []).map((name) =>
      baue('button', { type: 'button', 'aria-pressed': name === thema, klick: () => { thema = name; zeichne(); } }, name ?? 'Alle')));

    const wort = suche.value.trim().toLowerCase();
    const sichtbar = gelesene
      .filter((karte) => gehoertZu(karte, thema) && (!wort || enthaelt(suchtext(karte), wort)))
      .sort(SORTIERUNGEN[sortierung][1]);
    const wortFuer = mitEigenen ? (sichtbar.length === 1 ? 'Eintrag' : 'Einträge') : 'Artikel';
    anzahl.textContent = `${sichtbar.length} ${wortFuer}`;

    liste.replaceChildren(...sichtbar.flatMap((karte, i) => [
      sortierung === 'thema' && (!thema || thema === EIGENE) && karte.topic !== sichtbar[i - 1]?.topic && baue('h2', { class: 'gruppe' }, karte.topic),
      baueZeile(karte, beschreibe(karte), () => oeffneKartenblatt(karte), sterne(karte)),
    ].filter(Boolean)));
    // Wer sucht, meint oft auch eine Karte, die er noch gar nicht gelesen hat.
    const ungelesen = wort ? karten.filter((karte) => !gelesene.includes(karte) && gehoertZu(karte, thema) && enthaelt(suchtext(karte), wort)).sort((a, b) => trifftGenau(b, wort) - trifftGenau(a, wort)) : [];
    if (ungelesen.length > 0) liste.append(baue('h2', { class: 'gruppe' }, 'Noch nicht gelesen'), ...ungelesen.map((karte) => baueZeile(karte, [karte.topic, istVideo(karte) && 'Video', karte.explanation.minutes && `Erklärung, ${karte.explanation.minutes} Min`], () => oeffneKartenblatt(karte))));
    if (sichtbar.length === 0 && ungelesen.length === 0) {
      liste.append(baue('p', { class: 'leer' }, gelesene.length > 0 || wort ? 'Dazu habe ich nichts gefunden.'
        : 'Hier steht bald alles, was du gelesen hast. Eine Erklärung landet hier, sobald du ihr Sterne gibst oder „Fertig gelesen“ antippst, ein Original, sobald du „Hab ihn gelesen“ antippst.'));
    }
  }

  return {
    element: baue('div', {}, baue('div', { class: 'neues' },
      wunschkachel,
      baueNeu('notiz', 'Eigener Eintrag', 'Deine Notizen zu Video oder Buch', () => oeffneEintrag(null, oeffneKartenblatt))), staffeln, suche, filter, kopf, liste),
    zeige(neueKarten, neuesThema) {
      karten = neueKarten;
      if (neuesThema !== undefined) {
        thema = neuesThema;
        suche.value = '';
      }
      zeichne();
    },
  };
}

const baueNeu = (zeichen, titel, text, klick) => baue('button', { type: 'button', class: 'neuer-eintrag', klick }, symbol(zeichen), baue('strong', {}, titel), baue('small', {}, text));

function beschreibe(karte) {
  const daten = datenZu(karte.id);
  const mal = lesungenVon(daten).length;
  return [
    new Date(zuletzt(karte)).toLocaleDateString('de-DE', { day: 'numeric', month: 'short', year: 'numeric' }),
    istEigen(daten) ? 'Eigener Eintrag' : daten.originalGelesen ? 'Original' : 'Erklärung',
    mal > 1 && `${mal}× gelesen`,
  ];
}
