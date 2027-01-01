// Das Blatt, auf dem du die automatische Übertragung deiner Wünsche einrichtest oder wieder abschaltest.
import { oeffneBlatt } from './blatt.js';
import { baue, melde } from './dom.js';
import { WUNSCHABLAGE } from './konfiguration.js';
import { istVerbunden, problemDerAblage, trenne, verbinde } from './uebertragung.js';

const NEUES_REPOSITORY = `https://github.com/new?name=${WUNSCHABLAGE.name}&visibility=private`;
const NEUER_SCHLUESSEL = 'https://github.com/settings/personal-access-tokens/new?name=Wissens-Feed&expires_in=365&contents=write';

// danach() läuft nach dem Verbinden, nach dem Abschalten und wenn du das Blatt schließt.
export function oeffneVerbinden(danach = () => {}) {
  const verbunden = istVerbunden() && !problemDerAblage();
  const schliesse = oeffneBlatt({
    titel: 'Wünsche automatisch schicken',
    text: verbunden ? 'Ist eingerichtet. Deine offenen Wünsche liegen in deinem privaten GitHub-Repository, und Claude liest sie jeden Sonntag.'
      : 'Einmal einrichten, dann gehen deine Wünsche von selbst an Claude. Es kostet nichts und dauert etwa fünf Minuten.',
    inhalt: verbunden ? [baueTrennknopf(() => schliesse())] : baueAnleitung(() => schliesse()),
    beimSchliessen: danach,
  });
}

function baueAnleitung(fertig) {
  const link = (adresse, text) => baue('a', { class: 'gross', href: adresse, target: '_blank', rel: 'noopener noreferrer' }, text);
  const feld = baue('input', { class: 'notizfeld', type: 'password', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'Schlüssel von GitHub', placeholder: 'github_pat_…' });
  const hinweis = baue('p', { class: 'verbinden-hinweis', role: 'status' }, problemDerAblage());
  const knopf = baue('button', { type: 'submit', class: 'gross voll' }, 'Verbinden');
  const formular = baue('form', { class: 'wunschformular' }, feld, knopf, hinweis);
  formular.addEventListener('submit', async (ereignis) => {
    ereignis.preventDefault();
    knopf.disabled = true;
    hinweis.textContent = 'Ich probiere es aus …';
    try {
      await verbinde(feld.value);
      feld.value = '';
      fertig();
      melde('Verbunden. Deine Wünsche gehen jetzt von selbst an Claude.');
    } catch (fehler) {
      hinweis.textContent = fehler.message;
    }
    knopf.disabled = false;
  });
  return [
    baue('ol', { class: 'schritte verbinden' },
      baue('li', {}, baue('p', {}, 'Leg ein privates Repository an. Name und „Private“ sind schon eingetragen, du tippst unten auf „Create repository“.'), link(NEUES_REPOSITORY, 'Repository anlegen')),
      baue('li', {}, baue('p', {}, `Leg einen Schlüssel an, der nur dafür gilt: Wähl bei „Repository access“ die Option „Only select repositories“ und dann „${WUNSCHABLAGE.name}“. Unter „Permissions“ muss bei „Contents“ „Read and write“ stehen. Dann unten auf „Generate token“ und den Schlüssel kopieren.`), link(NEUER_SCHLUESSEL, 'Schlüssel anlegen')),
      baue('li', {}, baue('p', {}, 'Füg den Schlüssel hier ein. Er bleibt auf diesem Gerät. Gib ihn niemandem, auch nicht Claude im Chat.'), formular)),
    baue('p', { class: 'leise' }, 'Übertragen werden nur deine offenen Wünsche. Notizen, Sterne und Markierungen bleiben auf dem Gerät. Der Schlüssel gilt ein Jahr, danach sagt dir die App Bescheid.')];
}

const baueTrennknopf = (fertig) => baue('button', { type: 'button', class: 'gross', klick: async () => {
  await trenne();
  fertig();
  melde('Abgeschaltet. Neue Wünsche bleiben auf dem Gerät.');
} }, 'Abschalten');
