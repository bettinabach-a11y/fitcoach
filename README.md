# FitCoach – persönlicher Trainingsbegleiter

FitCoach ist eine installierbare Web-App (PWA) für ein angeleitetes Heimtraining. Sie richtet sich an Einsteigerinnen und Einsteiger und an Menschen mit Kniebeschwerden oder Osteopenie. Das Training ist knieschonend und knochenfreundlich.

Alle Daten bleiben **ausschliesslich lokal auf dem Gerät** (IndexedDB). Es gibt kein Konto, keinen Server und keine Übertragung an Dritte.

> FitCoach ist kein Medizinprodukt. Die App stellt keine Diagnosen und ersetzt keine ärztliche oder physiotherapeutische Beratung.

---

## Funktionen (Etappe 1)

| Bereich | Inhalt |
|---|---|
| **Heute** | Begrüssung, Training des Tages mit Start-Knopf, Wochenfortschritt, Programmwoche und Phase, Gewicht, Knieschmerz, Richtwerte für Protein und Flüssigkeit, Empfehlung des Coaches und letzte Anpassung mit Begründung |
| **Training** | Wochenplan mit Vor-/Zurückblättern und Editor, freie Einheiten, Übungsbibliothek (82 Übungen, 14 Kategorien, Suche, Filter «nur geeignete»), Detailansicht mit animierter Figur, Verlauf der Coach-Anpassungen |
| **Geführter Trainingsmodus** | Check-in vorher (Befinden, Energie, Schlaf, Knieschmerz, Muskelkater, Warnzeichen), Vorschau mit Begründung der Anpassungen, Countdown, animierte Figur für die ganze Übungsdauer, Wiederholungen im Tempo gezählt, Töne und optional Sprachausgabe, automatische Pausen und Seitenwechsel, Pause/Weiter/Zurück/Überspringen/Ersetzen, Schmerz-Knopf mit schonender Alternative, Feedback danach |
| **Ernährung** | Richtwerte (Kalorien, Protein, Calcium, Flüssigkeit) mit Erklärung, Zähler für Wasser, Protein und Calcium, 7-Tage-Übersicht, Beispiele für Portionen |
| **Fortschritt** | Erfassung von Gewicht, Bauch- und Hüftumfang. Diagramme für Gewicht, Umfänge, Trainingshäufigkeit, Knieschmerz, Energie, Schlaf, Wiederholungen und Gewichte. Zeitraum Woche/Monat/Gesamt |
| **Profil** | Persönliche Angaben, Gesundheit, Geräte, Wochenplan, Programmstart, Töne/Sprache, Export/Import/Löschen der Daten, Hinweise, geplante Erweiterungen |

### Das 12-Wochen-Programm

| Wochen | Phase | Schwerpunkt |
|---|---|---|
| 1–4 | Eingewöhnung | Bewegungen lernen, Gelenke an die Belastung gewöhnen, Regelmässigkeit aufbauen |
| 5–8 | Muskel- und Kraftaufbau | mehr Sätze und Wiederholungen, Stabilität |
| 9–12 | Progressive Intensivierung | anspruchsvollere Varianten, längere Haltezeiten – immer im Rahmen der Sicherheitsregeln |

### Sicherheitsregeln (fest eingebaut, nicht übersteuerbar)

- **Bei Kniebeschwerden:** keine Sprünge, keine tiefen Kniebeugen und keine belasteten Ausfallschritte. Auf dem Bellicon nur sanftes Wippen.
- **Bei Osteopenie:** keine belastete Rumpfbeugung oder -rotation (z. B. Crunch, Russian Twist).
- **Tagesform:** Bei Knieschmerz 4–5 von 10 sinkt die erlaubte Kniebelastung, ab 6 gibt es nur Übungen ohne Kniebelastung und ab 8 nur Regeneration.
- **Keine Steigerung bei Schmerzen.** Der Coach steigert nur, wenn eine Einheit zweimal hintereinander «zu leicht» war und keine Schmerzen gemeldet wurden.
- **Warnzeichen** im Check-in (z. B. Schwellung, Instabilität, Brustschmerz, Atemnot, Schwindel) brechen das Training ab. Bei Notfallzeichen wird die Notrufnummer 144 angezeigt.
- **Nächtliche Knieschmerzen:** Ist «ärztlich bekannt» nicht gesetzt, erscheint ein Hinweis, die Beschwerden abklären zu lassen. Ist es gesetzt, erscheint der Hinweis nur bei deutlicher Zunahme oder bei mehreren Tagen mit Schmerz ≥ 6.
- Eine Übung, die als schmerzhaft gemeldet wurde, pausiert 14 Tage. Im Bereich Training › Anpassungen lässt sie sich wieder aktivieren.

---

## Technik

React 19 · TypeScript · Vite · Tailwind CSS 4 · Lucide-Icons · Recharts · Dexie (IndexedDB) · vite-plugin-pwa (Service Worker, offline) · Web Audio / Web Speech API · Vitest

```
src/
  domain/        Fachlogik ohne Oberfläche: Übungen, Sicherheitsregeln, Planer, Coach, Programm, Ernährung (+ Tests)
  data/          Datenbank (IndexedDB), Export/Import, Abfragen
  figures/       Eigene SVG-Strichfiguren mit Gelenk-Animation (Skelett, Posen, Darstellung)
  player/        Geführter Trainingsmodus, Töne, Sprachausgabe, Bildschirm-Wachhalten
  features/      Seiten: Heute, Training, Ernährung, Fortschritt, Profil, Onboarding, Check-in
  integrations/  Vorbereitete Schnittstellen (KI-Coach, Apple Health, Garmin, Sync) – nicht aktiv
  ui/            Gemeinsame Bausteine (Karten, Knöpfe, Schalter …)
```

### Befehle

Voraussetzung: Node.js 20 oder neuer.

```powershell
npm install        # Abhängigkeiten installieren (einmalig)
npm run dev        # Entwicklungsserver: http://localhost:5173
npm test           # automatische Tests
npm run build      # Produktionsversion nach dist/
npm run preview    # Produktionsversion lokal ansehen
npm run icons      # App-Icons aus public/favicon.svg neu erzeugen
```

Wie man die App auf GitHub Pages veröffentlicht und auf dem iPhone/iPad installiert, steht in **[INSTALLATION.md](INSTALLATION.md)**.

### Tests

Die Tests decken die sicherheitsrelevante Logik ab:

- **Sicherheitsregeln:** Ausschluss von Sprüngen, tiefen Kniebeugen, belasteten Ausfallschritten und Rumpfbeugung, Schmerzgrenzen, Warnzeichen, ärztlicher Hinweis
- **Planer:** Dauer passt in 10 bzw. 20 Minuten, nur vorhandene Geräte, Ersatzübungen
- **Coach:** Steigerung nur nach zweimal «zu leicht», Reduktion bei Schmerz, pausierte Übungen
- **Programm und Ernährung:** Phasen und Wochen, Kalorienuntergrenze, Proteinbereich
- **Datensicherung:** Export, Validierung und Import
- **Figuren:** Jede Übung hat eine Animation, und alle Posen sind jederzeit gültig

---

## Datenschutz

- Gesundheitsdaten werden standardmässig **nur lokal** gespeichert (IndexedDB des Browsers). Die App fordert «persistenten Speicher» an, damit der Browser die Daten nicht automatisch löscht.
- **Export** erstellt eine JSON-Datei mit allen Daten. Sie enthält Gesundheitsdaten, also sicher aufbewahren.
- **Import** ersetzt alle Daten nach einer Bestätigung. Die Datei wird vorher geprüft.
- **Löschen** entfernt alle Daten unwiderruflich. Zur Bestätigung muss man «LÖSCHEN» eintippen.
- Im Quellcode stehen keine persönlichen Daten. Die Angaben erfasst jede Person beim ersten Start selbst.
- **Keine API-Schlüssel im Frontend.** Eine spätere KI-Anbindung braucht einen eigenen Server-Proxy (siehe `src/integrations/index.ts`) und eine ausdrückliche Zustimmung.

## Mehrere Personen

Jedes Gerät hat sein eigenes Profil. Eine zweite Person (z. B. Partner/in) öffnet dieselbe Adresse auf ihrem eigenen Gerät und richtet dort ihr eigenes Profil ein. Die Daten werden nicht geteilt.

---

## Annahmen

- Programmstart: Montag, 14. Dezember 2026 (im Profil änderbar).
- Bellicon: nur sanftes Wippen ohne Sprünge. Laufen und Hampelmann auf dem Bellicon sind bei Kniebeschwerden gesperrt.
- Kraftübungen nutzen Körpergewicht, Stuhl und Wasserflaschen (0,5–1,5 kg). Kurzhanteln und Bänder sind standardmässig aus und lassen sich im Profil einschalten.
- Kalorien: Grundumsatz nach Mifflin-St Jeor × 1,4. Das Defizit beträgt höchstens 500 kcal. Die Untergrenze ist der Grundumsatz, aber mindestens 1400 kcal (Frauen) bzw. 1600 kcal (Männer).
- Protein: 1,2–1,5 g/kg, Calcium 1000 mg/Tag, Flüssigkeit 30–35 ml/kg. Alles sind Richtwerte.
- Tempo bei Wiederholungen: Jede Übung hat eine eigene Dauer pro Wiederholung (meist 3–4 s). Die Figur bewegt sich im selben Takt.

## Bekannte Einschränkungen

- **iOS-Sprachausgabe:** Ob die Sprachausgabe funktioniert, hängt von den installierten Stimmen ab. Bei Bedarf unter Einstellungen › Bedienungshilfen › Gesprochene Inhalte › Stimmen eine deutsche Stimme laden. Auf iOS sind Ton und Sprache erst nach dem ersten Antippen von «Training starten» aktiv.
- **Bildschirm wach halten** (Wake Lock) funktioniert unter iOS ab Version 16.4 und nur bei geöffneter App.
- **Daten pro Gerät und Browser:** Safari und die installierte Home-Bildschirm-App haben auf dem iPhone getrennte Speicher. Darum die App immer über das Home-Bildschirm-Symbol öffnen und regelmässig eine Sicherung exportieren.
- Die Figuren sind bewusst schematisch. Sie zeigen den Bewegungsablauf, aber nicht jedes Detail der Ausführung.
- Zu Rudergerät, Reformer und Kraftstation werden die Geräte bereits gespeichert, passende Übungen folgen später.

## Offene Punkte / Etappe 2

- Rezeptvorschläge und Wochenübersicht der Ernährung (Mahlzeitenerfassung optional)
- Wöchentlicher Check-in am Sonntag mit Wochenrückblick
- Fortschrittsfotos (lokal gespeichert)
- Später, mit zusätzlicher Infrastruktur: KI-Chat, Garmin, Apple Health, Erinnerungen, Synchronisation zwischen Geräten (siehe Profil › Geplante Erweiterungen)
