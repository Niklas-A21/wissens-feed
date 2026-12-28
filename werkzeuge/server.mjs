// Kleiner Testserver für den Laptop. Start: node werkzeuge/server.mjs
// Nötig, weil Browser ES-Module nicht direkt aus einer Datei laden.
// Nur zum Entwickeln, auf dem iPhone übernimmt später GitHub Pages.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const WURZEL = normalize(fileURLToPath(new URL('..', import.meta.url)));
const PORT = 4173;
const TYPEN = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};

createServer(async (anfrage, antwort) => {
  try {
    let pfad = decodeURIComponent(new URL(anfrage.url, 'http://localhost').pathname);
    if (pfad.endsWith('/')) pfad += 'index.html';
    const datei = normalize(join(WURZEL, pfad));
    if (!datei.startsWith(WURZEL.endsWith(sep) ? WURZEL : WURZEL + sep)) throw new Error('außerhalb');
    const inhalt = await readFile(datei);
    antwort.writeHead(200, {
      'Content-Type': TYPEN[extname(datei)] ?? 'application/octet-stream',
      'Cache-Control': 'no-store', // Immer die neueste Fassung zeigen.
    });
    antwort.end(inhalt);
  } catch {
    antwort.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    antwort.end('Nicht gefunden');
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Wissens-Feed läuft auf http://localhost:${PORT}`));
