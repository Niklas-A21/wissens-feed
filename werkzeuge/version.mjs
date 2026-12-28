// Vor jedem Hochladen ausführen: node werkzeuge/version.mjs
// Trägt alle Dateien der App und eine neue Versionsnummer in sw.js ein. Nur dann merken
// die Geräte, dass es eine neue Version gibt.
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';

const wurzel = new URL('../', import.meta.url);
const dateien = ['index.html', 'manifest.webmanifest'];
for (const ordner of ['css', 'icons', 'js']) {
  for (const name of (await readdir(new URL(`${ordner}/`, wurzel))).sort()) dateien.push(`${ordner}/${name}`);
}

const pruefsumme = createHash('sha256');
for (const datei of dateien) pruefsumme.update(datei).update(await readFile(new URL(datei, wurzel)));
const version = pruefsumme.digest('hex').slice(0, 10);

const sw = new URL('sw.js', wurzel);
const liste = ['./', ...dateien.slice(1)].map((datei) => `  '${datei}',`).join('\n');
const inhalt = (await readFile(sw, 'utf8'))
  .replace(/const VERSION = '.*';/, `const VERSION = '${version}';`)
  .replace(/const DATEIEN = \[[^\]]*\];/, `const DATEIEN = [\n${liste}\n];`);
await writeFile(sw, inhalt);
console.log(`Version ${version}, ${dateien.length} Dateien`);
