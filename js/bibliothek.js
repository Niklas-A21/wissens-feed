// Alles, was du gelesen hast: durchsuchen, nach Thema filtern, sortieren.
import { baue } from './dom.js';
import { einstellungen, setze } from './einstellungen.js';
import { oeffneKartenblatt, suchtext } from './kartenliste.js';
import { datenZu, istGelesen, lesungenVon } from './nutzerdaten.js';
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

export function baueBibliothek() {
  let karten = [];
  let thema = null;
  const suche = baue('input', { type: 'search', class: 'suche', placeholder: 'Suchen', 'aria-label': 'Gelesenes durchsuchen', enterkeyhint: 'search' });
  const auswahl = baue('select', { 'aria-label': 'Sortieren' }, ...Object.entries(SORTIERUNGEN).map(([wert, [name]]) => baue('option', { value: wert }, name)));
  const anzahl = baue('span', { class: 'leise' });
  const kopf = baue('div', { class: 'sortierung' }, anzahl, auswahl);
  const filter = baue('div', { class: 'filter', role: 'group', 'aria-label': 'Nach Thema filtern' });
  const liste = baue('div', { class: 'liste' });
  suche.addEventListener('input', zeichne);
  auswahl.addEventListener('change', () => {
    setze({ sortierung: auswahl.value });
    zeichne();
  });

  function zeichne() {
    const gelesene = karten.filter((karte) => istGelesen(datenZu(karte.id)));
    const themen = [...new Set(gelesene.map((karte) => karte.topic))].sort((a, b) => a.localeCompare(b, 'de'));
    if (!themen.includes(thema)) thema = null;
    const sortierung = Object.hasOwn(SORTIERUNGEN, einstellungen.sortierung) ? einstellungen.sortierung : 'neu';
    auswahl.value = sortierung;
    for (const element of [suche, kopf]) element.hidden = gelesene.length === 0;
    filter.replaceChildren(...(themen.length > 1 ? [null, ...themen] : []).map((name) =>
      baue('button', { type: 'button', 'aria-pressed': name === thema, klick: () => { thema = name; zeichne(); } }, name ?? 'Alle')));

    const wort = suche.value.trim().toLowerCase();
    const sichtbar = gelesene
      .filter((karte) => (!thema || karte.topic === thema) && (!wort || suchtext(karte).includes(wort)))
      .sort(SORTIERUNGEN[sortierung][1]);
    anzahl.textContent = sichtbar.length === 1 ? '1 Artikel' : `${sichtbar.length} Artikel`;

    liste.replaceChildren(...sichtbar.flatMap((karte, i) => [
      sortierung === 'thema' && !thema && karte.topic !== sichtbar[i - 1]?.topic && baue('h2', { class: 'gruppe' }, karte.topic),
      baueZeile(karte, beschreibe(karte), () => oeffneKartenblatt(karte), sterne(karte)),
    ].filter(Boolean)));
    if (sichtbar.length === 0) {
      liste.append(baue('p', { class: 'leer' }, gelesene.length > 0 ? 'Dazu habe ich nichts gefunden.'
        : 'Hier steht bald alles, was du gelesen hast. Eine Erklärung landet hier, sobald du ihr Sterne gibst oder „Fertig gelesen“ antippst, ein Original, sobald du „Hab ihn gelesen“ antippst.'));
    }
  }

  return {
    element: baue('div', {}, suche, filter, kopf, liste),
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

function beschreibe(karte) {
  const daten = datenZu(karte.id);
  const mal = lesungenVon(daten).length;
  return [
    new Date(zuletzt(karte)).toLocaleDateString('de-DE', { day: 'numeric', month: 'short', year: 'numeric' }),
    daten.originalGelesen ? 'Original' : 'Erklärung',
    mal > 1 && `${mal}× gelesen`,
  ];
}
