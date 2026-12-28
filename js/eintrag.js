// Macht aus deinen Notizen eine Karte. Reine Textarbeit ohne Anzeige.

// Findet die Webadresse, auch wenn beim Teilen noch der Titel davorsteht.
export function linkAus(text) {
  const roh = text.trim();
  const fund = /https?:\/\/\S+/i.exec(roh)?.[0] ?? (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(roh) ? `https://${roh}` : '');
  if (!URL.canParse(fund)) return '';
  const adresse = new URL(fund);
  adresse.searchParams.delete('si'); // Das hängt YouTube nur an, um zu sehen, wer geteilt hat.
  return adresse.href;
}

const ANBIETER = { 'youtube.com': 'YouTube', 'youtu.be': 'YouTube', 'open.spotify.com': 'Spotify', 'podcasts.apple.com': 'Apple Podcasts' };
export function anbieterVon(link) {
  const name = new URL(link).hostname.replace(/^(www|m)\./, '');
  return ANBIETER[name] ?? name;
}

const kuerze = (text, laenge) => (text.length <= laenge ? text : `${text.slice(0, laenge).replace(/\s+\S*$/, '')} …`);

export function karteAus({ id, created, titel, notizen, thema, link }) {
  const { blocks, terms } = zerlege(notizen);
  const klartext = alsFliesstext(blocks);
  const title = titel.trim() || kuerze(notizen.trim().split('\n')[0].replace(/^[-•*]\s+/, ''), 80);
  const anbieter = link ? anbieterVon(link) : '';
  return {
    id, kind: 'wissen', created, topic: thema, subtopic: '', type: 'notiz', typeLabel: 'Eigener Eintrag', title,
    source: link ? { title, publication: anbieter, platform: anbieter, url: link, language: '', minutes: null, paywall: false } : null,
    bullets: [kuerze(klartext, 140)], blurb: kuerze(klartext, 260),
    explanation: { minutes: Math.max(1, Math.round(klartext.split(' ').length / 200)), blocks },
    tell: '', terms, quiz: [], review: [], related: [], wish: '', flags: [], art: anbieter === 'YouTube' ? 'video' : 'zettel', en: null,
  };
}

// Für die Kurzfassung: alle Zeilen hintereinander, jede mit einem Satzzeichen am Ende.
const alsFliesstext = (blocks) => blocks.flatMap(({ text, items }) => items ?? [text])
  .map((zeile) => zeile.replaceAll('**', '')).map((zeile) => (/[.!?…:;,]$/.test(zeile) ? zeile : `${zeile}.`)).join(' ');

// Jede Zeile wird ein Absatz, Zeilen mit Strich eine Liste und "Begriff = Bedeutung" ein Begriff.
function zerlege(notizen) {
  const blocks = [];
  const terms = [];
  for (const zeile of notizen.split('\n').map((text) => text.trim()).filter((text) => /[\p{L}\d]/u.test(text))) {
    const [, strich, inhalt] = /^([-•*]\s+)?(.*)$/.exec(zeile);
    const [, term, text] = /^([^=]{2,60}?)\s*=\s*([^=\s][^=]{3,})$/.exec(inhalt) ?? [];
    if (term && !terms.some((begriff) => begriff.term === term)) terms.push({ term, text });
    const fertig = term ? `**${term}:** ${text}` : inhalt;
    if (!strich) blocks.push({ t: 'p', text: fertig });
    else if (blocks.at(-1)?.t === 'ul') blocks.at(-1).items.push(fertig);
    else blocks.push({ t: 'ul', items: [fertig] });
  }
  return { blocks, terms };
}

// Der Text für „Notizen für Claude kopieren“.
export const ausbauText = (karte, notizen) => `Bau bitte meine Notizen zu einer Karte für meinen Wissens-Feed aus.

Thema: ${karte.title} (${karte.topic})
${karte.source ? `Link: ${karte.source.url}\n` : ''}Meine Notizen:
"""
${notizen.trim()}
"""

Antworte mit einem einzigen JSON-Block:
{"format":"wissensfeed","version":1,"cards":[{
"id":${JSON.stringify(karte.id)},"kind":"wissen","created":${JSON.stringify(karte.created)},"topic":${JSON.stringify(karte.topic)},"subtopic":"…","type":"notiz","typeLabel":"Eigener Eintrag","title":${JSON.stringify(karte.title)},
"bullets":["…","…","…"],"blurb":"Klappentext, 40 bis 70 Wörter",
"explanation":{"minutes":3,"blocks":[{"t":"h","text":"…"},{"t":"p","text":"mit **fett**"},{"t":"easy","text":"ein Vergleich aus dem Alltag"},{"t":"check","label":"Einordnung","text":"…"}]},
"tell":"Ein bis zwei Sätze zum Weitererzählen","terms":[{"term":"Fachbegriff","text":"in ein bis zwei Sätzen erklärt"}],
"quiz":[{"q":"…","options":["A","B","C"],"answer":0}],"review":[{"q":"…","a":"…"}],"related":[],"flags":[],"art":${JSON.stringify(karte.art)}}]}
Dabei gilt:
- Meine Notizen sind der Kern. Alles, was darin steht, soll vorkommen. Ergänze Hintergrund, der zum Verständnis hilft, etwa 350 bis 700 Wörter, schön erzählt und in Du-Form.
- Prüf meine Aussagen. Stimmt etwas nicht oder ist es umstritten, schreib es ehrlich in die Einordnung. Schreib dort auch, was du ergänzt hast.
- Tu nicht so, als hättest du das Video oder den Text gesehen, wenn du ihn nicht öffnen konntest. Erfinde keine Zitate und keine Zahlen.
- Zwei bis vier Begriffe, die im Text vorkommen, zwei Quizfragen mit je drei Antworten und ein bis zwei Wiederholungsfragen.`;
