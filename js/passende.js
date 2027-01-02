// Findet Karten, die es zu einem Wunsch schon gibt. Ohne Oberfläche.
import { alsBegriff, findeBegriff } from './begriffsuche.js';
import { videoVon } from './video.js';

const MINDESTENS = 0.4; // So viel vom Gewicht der Wunschwörter muss eine Karte treffen
const FUELLWOERTER = new Set(`aber alle allem allen aller alles also andere anderen auch beim bereits besser dabei damit dann darum dass deine deinen denn dessen deren dich diese diesem diesen dieser dieses doch dort durch eine einem einen einer eines einfach eigentlich erst erste ersten ersten erster erstes etwas fast geht genau gerade gibt hatte haben heißt heute ihre ihrem ihren ihrer immer jahr jahre jahren jede jeden jeder kann kannst kein keine keinen können lange machen macht mehr mein meine menschen muss nach nicht nichts noch oder ohne schon sehr sein seine seinem seinen seiner seit sich sind soll sonst überhaupt über unter viel viele vielen wann warum waren welche welcher wenn werden wieder will wirklich wird wissen wollen woher wurde wurden zeigt zwei zwischen zuerst entsteht entstand funktioniert bedeutet kommt kommen leben welt neue neuen thema geschichte erklärt beginnt erscheint erfindet entdeckt
about does from have into that their there these they this what when which with your`.split(/\s+/));

const woerterAus = (text) => [...new Set((text.match(/[\p{L}\d]{4,}|(?<!\p{L})\p{Lu}{2,3}(?!\p{L})/gu) ?? []).filter((wort) => !FUELLWOERTER.has(wort.toLowerCase())))];
const kopfVon = (karte) => [karte.title, karte.source?.title, karte.subtopic, karte.topic, ...karte.terms.map((eintrag) => alsBegriff(eintrag).term)].join(' · ');
const textVon = (karte) => [karte.blurb, ...(karte.bullets ?? []), karte.sum].join(' · ');

// Gibt höchstens anzahl Karten zurück, die beste zuerst. Seltene Wörter wie ein Name zählen mehr als häufige.
export function passendeKarten({ id, titel, link }, karten, anzahl = 2) {
  const woerter = woerterAus(titel.replace(/https?:\/\/\S+/gi, ''));
  const video = videoVon(link);
  const kennt = (text, wort) => Boolean(findeBegriff(text, { term: wort }));
  const fund = karten.map((karte) => ({ karte, kopf: kopfVon(karte), text: textVon(karte) }));
  const gewichte = woerter.map((wort) => 1 / (1 + fund.filter(({ kopf, text }) => kennt(kopf, wort) || kennt(text, wort)).length));
  const ganz = gewichte.reduce((summe, gewicht) => summe + gewicht, 0);
  return fund.map(({ karte, kopf, text }) => {
    if ((karte.wish && karte.wish === id) || (video && video === videoVon(karte.source?.url))) return { karte, wert: 2 };
    const wert = woerter.reduce((summe, wort, i) => summe + gewichte[i] * (kennt(kopf, wort) ? 1 : kennt(text, wort) ? 0.5 : 0), 0) / ganz;
    return { karte, wert: woerter.some((wort) => kennt(kopf, wort)) ? wert : 0 };
  }).filter(({ wert }) => wert >= MINDESTENS).sort((a, b) => b.wert - a.wert).slice(0, anzahl).map(({ karte }) => karte);
}
