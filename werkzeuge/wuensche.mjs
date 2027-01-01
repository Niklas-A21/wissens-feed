// Zeigt die offenen Kartenwünsche aus dem privaten Repository, für die wöchentliche Redaktion.
// Aufruf: node werkzeuge/wuensche.mjs
// Die Ausgabe ist privat: nicht in Dateien des Projekts schreiben, nicht hochladen.
import { execFile } from 'node:child_process';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { WUNSCHABLAGE } from '../js/konfiguration.js';

const lies = async (datei) => JSON.parse(await readFile(datei, 'utf8'));
const ordner = await mkdtemp(join(tmpdir(), 'wuensche-'));
try {
  // Nie nach einem Passwort fragen, sonst wartet der Lauf am Sonntag ewig.
  const env = { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' };
  await promisify(execFile)('git', ['clone', '--quiet', '--depth', '1', `https://github.com/${WUNSCHABLAGE.repository}.git`, ordner], { env, timeout: 60_000 });
  const { wuensche } = await lies(join(ordner, WUNSCHABLAGE.datei));

  const inhalte = new URL('../inhalte/', import.meta.url);
  const dateien = (await readdir(inhalte)).filter((name) => name.endsWith('.json') && name !== 'index.json');
  const karten = (await Promise.all(dateien.map((name) => lies(new URL(name, inhalte))))).flatMap(({ cards }) => cards ?? []);
  const offen = wuensche.filter(({ wish, kannte = [] }) => !karten.some((karte) => karte.wish === wish && !kannte.includes(karte.id)));

  console.log(`${offen.length} offene Wünsche, der älteste zuerst (${wuensche.length - offen.length} schon erfüllt)`);
  for (const { wish, titel, genauer, link, vorhanden, seit } of offen) {
    console.log(`\n- ${titel}\n  wish: ${wish}, seit ${seit}`);
    if (genauer) console.log(`  Genauer: ${genauer}`);
    if (link) console.log(`  Link: ${link}`);
    if (vorhanden?.length) console.log(`  Habe ich schon: ${vorhanden.join(' | ')}`);
  }
} catch (fehler) {
  const text = String(fehler.stderr || fehler.message);
  if (/not found|could not read|terminal prompts|interactiv/i.test(text)) console.log('Keine Wunschablage erreichbar: Sie ist noch nicht eingerichtet, oder git darf sie hier nicht lesen.');
  else if (fehler.code === 'ENOENT') console.log('Die Wunschablage ist noch leer.');
  else {
    console.error(text.trim());
    process.exitCode = 1;
  }
} finally {
  await rm(ordner, { recursive: true, force: true });
}
