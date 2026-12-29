// Karten oder ein Backup einlesen und Texte für Claude in die Zwischenablage legen.
import { BACKUP_FORMAT, spieleBackupEin } from './backup.js';
import { oeffneBlatt } from './blatt.js';
import { baue, melde } from './dom.js';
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
}

// Auf dem iPhone öffnet sich das Teilen-Menü, dort lässt sich gleich die Claude-App wählen.
export async function schickeAnClaude(text) {
  if (!matchMedia('(pointer: coarse)').matches || !navigator.share) return kopiere(text);
  try {
    await navigator.share({ text });
  } catch (fehler) {
    if (fehler.name !== 'AbortError') await kopiere(text);
  }
}

// fuer: id eines eigenen Eintrags, für den die Antwort gedacht ist. danach() folgt auf jeden Versuch.
export function oeffneImport({ fuer = null, danach = () => {} } = {}) {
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
  const datei = baue('input', { type: 'file', accept: '.json,application/json', class: 'nur-vorlesen', id: 'importdatei' });
  datei.addEventListener('change', async () => datei.files[0] && lies(await datei.files[0].text()));
  const schliesse = oeffneBlatt({
    titel: fuer ? 'Antwort einfügen' : 'Einlesen',
    text: fuer ? 'Kopiere im Chat den ganzen Block und füge ihn hier ein.' : 'Karten von Claude oder ein Backup. Vorhandene Notizen bleiben erhalten.',
    inhalt: [...(fuer ? [] : [datei, baue('label', { class: 'gross', for: 'importdatei' }, 'Datei auswählen')]), feld,
      baue('button', { type: 'button', class: 'gross voll', klick: () => lies(feld.value) }, 'Text einlesen'), ergebnis],
  });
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
  const { karten, fakten, zeitpunkte, woerter, fehler } = await uebernimmDatei(daten);
  for (const { id } of karten) document.dispatchEvent(new CustomEvent('kartenstand', { detail: id }));
  const teile = [
    karten.length > 0 && (karten.length === 1 ? '1 Karte' : `${karten.length} Karten`),
    fakten.length > 0 && (fakten.length === 1 ? '1 Fakt' : `${fakten.length} Fakten`),
    woerter.length > 0 && (woerter.length === 1 ? '1 Wort' : `${woerter.length} Wörter`),
    zeitpunkte.length > 0 && `${zeitpunkte.length} für die Spiele`,
  ].filter(Boolean);
  return { meldung: fuer && karten.length === 1 ? 'Dein Eintrag ist ausgebaut.' : teile.length > 0 ? `${teile.join(' und ')} übernommen` : 'Nichts übernommen', fehler };
}
