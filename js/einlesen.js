// Karten oder ein Backup einlesen und Texte für Claude in die Zwischenablage legen.
import { BACKUP_FORMAT, spieleBackupEin } from './backup.js';
import { oeffneBlatt } from './blatt.js';
import { baue, melde } from './dom.js';
import { merkeAlsEigenen } from './eigenes.js';
import { quelleAus } from './eintrag.js';
import { uebernimmDatei } from './karten.js';

export async function kopiere(text) {
  try {
    await navigator.clipboard.writeText(text);
    melde('Kopiert. Jetzt in den Chat mit Claude einfügen.');
  } catch {
    // Manche Browser verbieten das Kopieren. Dann zeigen wir den Text zum Selberkopieren.
    const feld = baue('textarea', { class: 'notizfeld', rows: '10', readonly: '' });
    feld.value = text;
    oeffneBlatt({ titel: 'Text für Claude', text: 'Halte den Text gedrückt, um ihn zu kopieren.', inhalt: [feld] });
  }
  return true;
}

// Auf dem iPhone öffnet sich das Teilen-Menü, dort lässt sich gleich die Claude-App wählen.
// Gibt false zurück, wenn du das Teilen abbrichst, sonst true.
export async function schickeAnClaude(text) {
  if (!matchMedia('(pointer: coarse)').matches || !navigator.share) return kopiere(text);
  try {
    await navigator.share({ text });
    return true;
  } catch (fehler) {
    return fehler.name === 'AbortError' ? false : kopiere(text);
  }
}

// fuer: id eines eigenen Eintrags, für den die Antwort gedacht ist. antwort: Es geht um eine Antwort von Claude,
// nicht um ein Backup. danach() folgt auf jeden Versuch.
export function oeffneImport({ fuer = null, antwort = Boolean(fuer), danach = () => {} } = {}) {
  const feld = baue('textarea', { class: 'notizfeld', rows: '6', 'aria-label': 'Karten als Text', placeholder: 'Text aus dem Chat mit Claude hier einfügen …', autocapitalize: 'off', spellcheck: 'false' });
  const ergebnis = baue('ul', { class: 'probleme', role: 'status' });
  const zeige = (zeilen) => ergebnis.replaceChildren(...zeilen.map((text) => baue('li', {}, text)));
  const lies = async (text) => {
    try {
      const { meldung, fehler } = await importiere(text, fuer);
      melde(meldung);
      if (fehler.length === 0) schliesse();
      else zeige(fehler);
      danach();
    } catch (fehler) {
      zeige([fehler.message]);
    }
  };
  // Ein Tipp statt Gedrückthalten. Das iPhone fragt kurz nach, ob die App die Zwischenablage lesen darf.
  const ausZwischenablage = async () => {
    const text = await navigator.clipboard.readText().catch(() => '');
    if (text.trim()) return lies(text);
    zeige(['Da war nichts zum Einfügen. Kopiere die Antwort noch einmal oder füge sie unten von Hand ein.']);
  };
  const datei = baue('input', { type: 'file', accept: '.json,application/json', class: 'nur-vorlesen', id: 'importdatei' });
  datei.addEventListener('change', async () => datei.files[0] && lies(await datei.files[0].text()));
  const schliesse = oeffneBlatt({
    titel: antwort ? 'Antwort einfügen' : 'Einlesen',
    text: antwort ? 'Kopiere im Chat den ganzen Block und tippe dann hier auf „Einfügen“.' : 'Karten von Claude oder ein Backup. Vorhandene Notizen bleiben erhalten.',
    inhalt: [
      navigator.clipboard?.readText && baue('button', { type: 'button', class: 'gross voll', klick: ausZwischenablage }, 'Einfügen'),
      ergebnis,
      ...(antwort ? [] : [datei, baue('label', { class: 'gross', for: 'importdatei' }, 'Datei auswählen')]),
      feld, baue('button', { type: 'button', class: 'gross', klick: () => lies(feld.value) }, 'Text einlesen'),
    ].filter(Boolean),
  });
}

// Karten aus fotografierten Notizen erkennt man am Feld „notes“ mit der Abschrift. Gibt id → Abschrift zurück.
function bereitePapierVor(daten) {
  const papier = new Map();
  if (!Array.isArray(daten?.cards)) return papier;
  for (const karte of daten.cards) {
    if (typeof karte?.notes !== 'string' || !/^eigen-\d+$/.test(karte.id)) continue;
    papier.set(karte.id, karte.notes);
    Object.assign(karte, { kind: 'wissen', source: quelleAus(karte.link, karte.title) });
  }
  return papier;
}

// Erkennt selbst, ob es Karten oder ein Backup sind.
async function importiere(text, fuer) {
  let daten;
  try {
    // Kopiert man aus einem Chat, steht um das JSON oft noch anderer Text.
    daten = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
  } catch {
    throw new Error('Das ist kein vollständiges JSON. Kopiere am besten den ganzen Block noch einmal.');
  }
  if (fuer) {
    if (daten?.cards?.length !== 1) throw new Error('Hier wird genau eine Karte erwartet. Mehrere Karten kannst du unter „Mehr“ einlesen.');
    daten.cards[0] = { ...daten.cards[0], id: fuer, kind: 'wissen', source: null };
  } else if (daten?.format === BACKUP_FORMAT) {
    await spieleBackupEin(daten);
    // Neu starten, damit alle Bereiche die eingelesenen Daten kennen.
    setTimeout(() => location.reload(), 1200);
    return { meldung: 'Backup eingelesen', fehler: [] };
  }
  const papier = fuer ? new Map() : bereitePapierVor(daten);
  const { karten, fakten, zeitpunkte, raetsel, woerter, fehler } = await uebernimmDatei(daten);
  for (const karte of karten) if (papier.has(karte.id)) await merkeAlsEigenen(karte, papier.get(karte.id));
  for (const { id } of karten) document.dispatchEvent(new CustomEvent('kartenstand', { detail: id }));
  const teile = [
    karten.length > 0 && (karten.length === 1 ? '1 Karte' : `${karten.length} Karten`),
    fakten.length > 0 && (fakten.length === 1 ? '1 Fakt' : `${fakten.length} Fakten`),
    woerter.length > 0 && (woerter.length === 1 ? '1 Wort' : `${woerter.length} Wörter`),
    zeitpunkte.length + raetsel.length > 0 && `${zeitpunkte.length + raetsel.length} für die Spiele`,
  ].filter(Boolean);
  if (papier.size > 0 && karten.length === 1 && papier.has(karten[0].id)) return { meldung: 'Deine Notizen stehen jetzt in deinem Wissen.', fehler };
  return { meldung: fuer && karten.length === 1 ? 'Dein Eintrag ist ausgebaut.' : teile.length > 0 ? `${teile.join(' und ')} übernommen` : 'Nichts übernommen', fehler };
}
