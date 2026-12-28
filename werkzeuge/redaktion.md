# Redaktion: neue Artikel und Fakten

Regeln für alle, die Inhalte für den Wissens-Feed schreiben. Leitgedanke: ein Magazin, das Spaß macht. Kein Lernprogramm, kein Druck, lieber wenig und gut.

## Menge pro Woche

- 5 Artikel und 10 Fakten in einer Datei `inhalte/JJJJ-MM-TT.json`, der Name kommt ans Ende von `inhalte/index.json`.
- Findet sich weniger Gutes, dann weniger. Nie mit Mittelmaß auffüllen.

## Artikel auswählen

- **Frei lesbar:** ganz, ohne Anmeldung, ohne Bezahlung, ohne Probeabo. Mit `node werkzeuge/artikel.mjs <Adresse>` holen und **vollständig lesen**. Bricht der Text ab oder kommt eine Bezahlschranke, fällt der Artikel weg.
- **Gute Quellen:** Aeon, Psyche, Quanta Magazine, The Conversation, Works in Progress, Nautilus (nur freie), Public Domain Review, JSTOR Daily, Knowable Magazine, bpb/APuZ, Spektrum (nur freie), dekoder, Max-Planck-Gesellschaft. Andere sind erlaubt, wenn Autor und Herkunft klar sind.
- **Mischung:** mindestens 4 verschiedene Themen, höchstens 2 Artikel von derselben Seite, mindestens 1 auf Deutsch. Kurze (4 bis 7 Minuten) und lange (10 bis 20 Minuten) gemischt. Zeitlos statt tagesaktuell.
- **Reizvoll:** eine überraschende These, eine gute Geschichte oder etwas, das man abends jemandem erzählt. Keine Ratgeber-Floskeln, keine Selbstoptimierung.
- Themen: Psychologie, Sprache, Gesellschaft, Philosophie, Wissenschaft, Geschichte, Natur, Alltag.
- Gibt es im Projektordner eine Datei `interessen.md`, bestimmt sie die Gewichtung. Trotzdem immer 1 Artikel außerhalb der üblichen Interessen.
- Kein Artikel, der schon in `inhalte/` vorkommt.

## Karten schreiben

Aufbau genau wie in den vorhandenen Dateien, am besten `inhalte/2026-12-runde-2.json` als Vorlage nehmen.

- **Nur eigene Worte.** Nichts abschreiben oder nah übersetzen. Höchstens ein Zitat pro Karte, unter 15 Wörter, mit Nennung der Person.
- Jede Aussage muss im Artikel stehen. Namen, Zahlen und Jahreszahlen am Text gegenprüfen. Nichts dazuerfinden.
- `title` ist der deutsche Titel, `source.title` der Originaltitel. `source.paywall` ist `false`, `source.language` ist `en` oder `de`, `source.minutes` die Lesezeit.
- `bullets`: 3 Stichpunkte, die neugierig machen. `blurb`: 40 bis 70 Wörter.
- `explanation.blocks`: etwa 230 bis 320 Wörter, 3 bis 4 Zwischenüberschriften, genau ein `easy` mit einem Vergleich aus dem Alltag, am Ende immer `check` („Einordnung“, englisch „In context“): Was für ein Text ist das, was ist unsicher oder umstritten?
- `terms`: 2 bis 4 Begriffe als `{ "term", "text" }`. Steht der Begriff im Text anders da, nennt `"wort"` die genaue Textstelle.
- `quiz`: 2 Fragen mit 3 Antworten, richtige Antwort nicht immer an derselben Stelle. `review`: 1 bis 2 Fragen zum Kern, nicht zu Kleinkram.
- `related`: 1 bis 2 ids von Karten, die wirklich dazu passen, auch ältere.
- `art`: das Bild, Namen stehen in `js/motive.js`.
- Englische Artikel: `en` enthält dieselben Texte auf Englisch, gleich aufgebaut, mit natürlichem britischem Englisch.
- Sprache: „du“, klar, warm, konkret. Keine Gedankenstriche, keine Werbesprache, keine Gendersternchen.

## Fakten schreiben

- Ungefähr die Hälfte **nützlich im Alltag**, die andere Hälfte **zum Staunen**. Mindestens 5 Themen.
- Nur, was in der Quelle steht. Quelle ist eine frei lesbare Seite, meist der passende Wikipedia-Artikel. **Seite öffnen und die Aussage dort finden**, nicht aus dem Gedächtnis schreiben.
- Keine Legenden und keine Rekorde, die sich dauernd ändern. Ist etwas umstritten, steht das dabei.
- Gesundheit, Sicherheit und Recht nur, wenn die Quelle eindeutig ist. Keine Ratschläge, die schaden könnten, wenn sie falsch verstanden werden.
- Titel: der ganze Fakt in einem Satz, höchstens 95 Zeichen. Text: ein bis zwei Sätze dazu, höchstens 230 Zeichen.
- Keine Wiederholung vorhandener Fakten, auch nicht anders formuliert. ids beginnen mit `fakt-`.

## Prüfen und hochladen

1. `node werkzeuge/pruefe.mjs --links JJJJ-MM-TT.json` muss „0 Probleme“ melden. Blockt eine Seite nur automatische Abfragen, den Artikel lieber austauschen.
2. Alle neuen Texte noch einmal langsam gegen die Quellen lesen.
3. Nur Dateien in `inhalte/` ändern. `werkzeuge/version.mjs` ist dafür nicht nötig, die App lädt Inhalte immer frisch.
4. Commit auf Deutsch, dann auf `main` hochladen.
