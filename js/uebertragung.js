// Schickt deine offenen Wünsche von selbst in ein privates GitHub-Repository, aus dem Claude samstags liest.
// Nur wenn du es eingerichtet hast, und nur die Wünsche: Notizen, Sterne und alles andere bleiben auf dem Gerät.
// Der Zugangsschlüssel steht in den Einstellungen auf dem Gerät und kommt in kein Backup.
import { einstellungen, setze } from './einstellungen.js';
import { alleKarten } from './karten.js';
import { WUNSCHABLAGE } from './konfiguration.js';
import { merkeGeschickt, offeneWuensche, wunschListe } from './wuensche.js';

const ADRESSE = `https://api.github.com/repos/${WUNSCHABLAGE.repository}`;
const RUHE = 2500; // Millisekunden ohne Änderung, bevor etwas abgeschickt wird

export const istVerbunden = () => Boolean(einstellungen.ablage?.schluessel);
export const problemDerAblage = () => einstellungen.ablage?.problem ?? '';

// Fehler, die du selbst beheben kannst. Alles andere, zum Beispiel kein Internet, versucht die App später noch einmal.
class Ablageproblem extends Error {}

async function frage(pfad, schluessel, rest = {}) {
  const antwort = await fetch(ADRESSE + pfad, { cache: 'no-store', ...rest, headers: { Authorization: `Bearer ${schluessel}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' } });
  if (antwort.status === 401) throw new Ablageproblem('Der Schlüssel gilt nicht oder ist abgelaufen. Leg einen neuen an.');
  return antwort;
}

// Prüft den Schlüssel, bevor er gespeichert wird. Wirft einen Fehler mit einem Satz, der weiterhilft.
export async function verbinde(eingabe) {
  const schluessel = eingabe.trim();
  if (!/^[\w-]{20,}$/.test(schluessel)) throw new Error('Das sieht nicht nach einem Schlüssel aus. Er beginnt mit „github_pat_“.');
  const antwort = await frage('', schluessel).catch((fehler) => {
    throw fehler instanceof Ablageproblem ? fehler : new Error('GitHub ist gerade nicht erreichbar. Bist du online?');
  });
  if (antwort.status === 404) throw new Error(`Der Schlüssel findet das Repository „${WUNSCHABLAGE.name}“ nicht. Hast du es angelegt und beim Schlüssel ausgewählt?`);
  if (!antwort.ok) throw new Error(`GitHub antwortet mit Fehler ${antwort.status}. Versuch es später noch einmal.`);
  if ((await antwort.json()).private !== true) throw new Error('Das Repository ist öffentlich. Stell es erst auf privat, damit nur du deine Wünsche siehst.');
  const vorher = einstellungen.ablage;
  await setze({ ablage: { schluessel, stand: null, problem: '' } });
  await uebertrage();
  const { problem, stand } = einstellungen.ablage;
  if (problem || stand === null) {
    await setze({ ablage: vorher ?? null });
    throw new Error(problem || 'Die Verbindung hat nicht geklappt. Versuch es noch einmal.');
  }
}

export const trenne = () => setze({ ablage: null });

let laeuft = null;
let nochmal = false;

// Läuft immer nur einmal gleichzeitig. Was währenddessen dazukommt, geht danach auf die Reise.
export function uebertrage() {
  if (!istVerbunden()) return Promise.resolve();
  if (laeuft) {
    nochmal = true;
    return laeuft;
  }
  laeuft = schicke().catch((fehler) => console.warn('Wünsche später übertragen:', fehler.message)).finally(() => {
    laeuft = null;
    if (!nochmal) return;
    nochmal = false;
    return uebertrage();
  });
  return laeuft;
}

async function schicke() {
  const { ablage } = einstellungen;
  const karten = await alleKarten();
  const offene = offeneWuensche(karten);
  const stand = JSON.stringify(wunschListe(karten, offene));
  if (stand === ablage.stand) return;
  const merke = (neu) => einstellungen.ablage === ablage && setze({ ablage: { ...ablage, ...neu } });
  try {
    const pfad = `/contents/${WUNSCHABLAGE.datei}`;
    const alte = await frage(pfad, ablage.schluessel);
    if (!alte.ok && alte.status !== 404) throw new Error(`Fehler ${alte.status} beim Lesen`);
    const sha = alte.ok ? (await alte.json()).sha : undefined;
    const inhalt = JSON.stringify({ format: 'wissensfeed-wuensche', version: 1, wuensche: JSON.parse(stand) }, null, 1);
    const antwort = await frage(pfad, ablage.schluessel, { method: 'PUT', body: JSON.stringify({ message: 'Wünsche aus dem Wissens-Feed', content: alsBase64(inhalt), sha }) });
    if ([403, 404].includes(antwort.status)) throw new Ablageproblem('Der Schlüssel darf nichts ablegen. Er braucht bei „Contents“ das Recht „Read and write“.');
    if (!antwort.ok) throw new Error(`Fehler ${antwort.status} beim Ablegen`);
  } catch (fehler) {
    if (fehler instanceof Ablageproblem) await merke({ problem: fehler.message });
    throw fehler;
  }
  await merke({ stand, problem: '' });
  // Wer inzwischen geändert wurde, ist noch nicht in dieser Fassung bei Claude.
  const unveraendert = new Set(offeneWuensche(karten).filter((wunsch) => offene.includes(wunsch)));
  await merkeGeschickt([...unveraendert].filter(({ geschicktAm }) => !geschicktAm));
  document.dispatchEvent(new Event('wuenscheuebertragen'));
}

const alsBase64 = (text) => btoa(Array.from(new TextEncoder().encode(text), (zahl) => String.fromCharCode(zahl)).join(''));

export function starteUebertragung() {
  let warten;
  document.addEventListener('wunschgeaendert', () => {
    clearTimeout(warten);
    warten = setTimeout(uebertrage, RUHE);
  });
  addEventListener('online', uebertrage);
  // Wer die App gleich nach dem Wünschen weglegt, soll nicht bis zum nächsten Öffnen warten müssen.
  document.addEventListener('visibilitychange', uebertrage);
  uebertrage();
}
