// Zeigt, was YouTube über ein Video verrät: node werkzeuge/video.mjs <Link>
// Titel, Kanal, Länge, Beschreibung (oft mit Kapiteln) und ob es Untertitel gibt.
// Das Transkript selbst gibt YouTube nur im Browser heraus, siehe redaktion.md.
import { videoVon } from '../js/video.js';

const video = videoVon(process.argv[2]);
if (!video) {
  console.error('Das ist kein Link zu einem einzelnen YouTube-Video.');
  process.exit(1);
}
const antwort = await fetch(`https://www.youtube.com/watch?v=${video}&hl=de`, { signal: AbortSignal.timeout(20_000), headers: { 'user-agent': 'Mozilla/5.0', 'accept-language': 'de' } });
const daten = /ytInitialPlayerResponse\s*=\s*(\{.+?\});(?:var|<\/script>)/s.exec(await antwort.text())?.[1];
if (!daten) {
  console.error(`YouTube zeigt das Video hier nicht (Status ${antwort.status}). Im Browser öffnen.`);
  process.exit(1);
}
const { videoDetails, playabilityStatus, captions, microformat } = JSON.parse(daten);
const sekunden = Number(videoDetails?.lengthSeconds ?? 0);
if (!videoDetails?.title) {
  console.error(`Nicht abspielbar: ${playabilityStatus?.reason ?? 'kein Grund genannt'}`);
  process.exit(1);
}
const spuren = captions?.playerCaptionsTracklistRenderer?.captionTracks ?? [];
console.log(`Titel: ${videoDetails.title}
Kanal: ${videoDetails.author}
Länge: ${sekunden} Sekunden, source.minutes: ${Math.max(1, Math.round(sekunden / 60))}
Veröffentlicht: ${microformat?.playerMicroformatRenderer?.publishDate?.slice(0, 10) ?? 'unbekannt'}
Abspielbar: ${playabilityStatus?.status === 'OK' ? 'ja' : `nein (${playabilityStatus?.reason ?? playabilityStatus?.status})`}
Untertitel: ${spuren.map(({ languageCode, kind }) => languageCode + (kind === 'asr' ? ' (automatisch)' : '')).join(', ') || 'keine, also auch kein Transkript'}

${videoDetails.shortDescription}`);
