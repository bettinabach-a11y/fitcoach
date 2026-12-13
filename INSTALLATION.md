# Installationsanleitung

Diese Anleitung beschreibt, wie FitCoach im Internet veröffentlicht und auf dem iPhone oder iPad installiert wird. Die Veröffentlichung läuft kostenlos über **GitHub Pages**.

> **Gut zu wissen:** Die App-Dateien sind öffentlich abrufbar, wie bei jeder Webseite. **Deine Trainings- und Gesundheitsdaten sind es nicht.** Sie werden nur auf deinem Gerät gespeichert und nie zu GitHub übertragen.

---

## Teil A – Einmalig: App auf GitHub Pages veröffentlichen

### 1. Neues Repository auf GitHub anlegen

1. Auf <https://github.com> anmelden.
2. Oben rechts auf **+** › **New repository** klicken.
3. Bei *Repository name* zum Beispiel `fitcoach` eingeben.
4. **Public** wählen. GitHub Pages ist bei kostenlosen Konten nur für öffentliche Repositories verfügbar.
5. Keine README, .gitignore oder Lizenz hinzufügen, da diese Dateien schon vorhanden sind.
6. **Create repository** klicken.

### 2. GitHub Pages einschalten

1. Im neuen Repository **Settings** › **Pages** öffnen.
2. Bei *Build and deployment* › *Source* **GitHub Actions** wählen.

### 3. Projekt hochladen (Windows, PowerShell)

Im Projektordner ausführen und `DEIN-NAME` durch den eigenen GitHub-Benutzernamen ersetzen:

```powershell
git init -b main
git add .
git commit -m "FitCoach Etappe 1"
git remote add origin https://github.com/DEIN-NAME/fitcoach.git
git push -u origin main
```

Beim ersten `git push` öffnet sich ein Anmeldefenster von GitHub. Dort im Browser anmelden.

Falls `git` beim Commit nach Name und E-Mail fragt, diese einmalig eintragen. Die E-Mail wird in den öffentlichen Commits sichtbar, deshalb eignet sich die anonyme Adresse von GitHub (*Settings › Emails › «Keep my email addresses private»*):

```powershell
git config --global user.name "Dein Name"
git config --global user.email "ID+DEIN-NAME@users.noreply.github.com"
```

### 4. Warten, bis die App online ist

1. Im Repository den Reiter **Actions** öffnen. Der Ablauf «Auf GitHub Pages veröffentlichen» läuft automatisch: Er testet, baut und veröffentlicht die App (ca. 1–2 Minuten).
2. Danach ist die App unter folgender Adresse erreichbar:
   **`https://DEIN-NAME.github.io/fitcoach/`**

Jede weitere Änderung, die mit `git push` hochgeladen wird, wird automatisch neu veröffentlicht. Die installierte App aktualisiert sich beim nächsten Öffnen selbst.

---

## Teil B – Auf dem iPhone oder iPad installieren

1. Die Adresse `https://DEIN-NAME.github.io/fitcoach/` in **Safari** öffnen. Andere Browser können auf iOS keine Apps zum Home-Bildschirm hinzufügen.
2. Unten auf das **Teilen-Symbol** tippen (Quadrat mit Pfeil nach oben).
3. Nach unten scrollen und **«Zum Home-Bildschirm»** wählen.
4. Namen bestätigen und auf **Hinzufügen** tippen.
5. FitCoach ab jetzt **immer über das neue Symbol** auf dem Home-Bildschirm öffnen. Die App läuft dann im Vollbild und funktioniert auch offline.

**Beim ersten Start** führt die App durch die Einrichtung: Hinweis, persönliche Angaben, Gesundheit, Geräte und Trainingszeiten.

### Empfohlene Einstellungen auf dem iPhone

- **Ton:** Den Lautlos-Schalter ausschalten und die Lautstärke hochstellen. Ist das Gerät lautlos geschaltet, spielt iOS keine Signaltöne ab.
- **Deutsche Stimme** für die Sprachausgabe: *Einstellungen › Bedienungshilfen › Gesprochene Inhalte › Stimmen › Deutsch* (z. B. eine Schweizer oder deutsche Stimme laden).
- **Datensicherung:** In der App unter *Profil › Daten exportieren* regelmässig eine Sicherung erstellen und z. B. in der Dateien-App speichern.

---

## Teil C – Für den Partner oder die Partnerin

Die zweite Person öffnet dieselbe Adresse auf **ihrem eigenen Gerät** und installiert die App wie in Teil B. Sie richtet dort ihr eigenes Profil ein, und die Daten der beiden Geräte bleiben getrennt.

---

## Teil D – Lokal auf dem Computer starten (optional, für Änderungen)

Voraussetzung: Node.js 20 oder neuer und Git.

```powershell
npm install
npm run dev
```

Danach <http://localhost:5173> im Browser öffnen. Zum Testen auf dem iPhone im selben WLAN:

```powershell
npm run dev -- --host
```

Die angezeigte «Network»-Adresse auf dem iPhone öffnen. Hinweis: Der Service Worker (Offline-Modus) ist nur in der veröffentlichten Version aktiv.

---

## Häufige Fragen

**Die App zeigt nach einem Update noch die alte Version.**
Die App schliessen (im App-Umschalter nach oben wischen) und neu öffnen. Updates werden beim Start automatisch geladen.

**Meine Daten sind weg.**
Wahrscheinlich wurde die App einmal in Safari und einmal über das Home-Bildschirm-Symbol geöffnet. Diese beiden haben getrennte Speicher. Unter *Profil › Sicherung importieren* lässt sich eine exportierte Sicherung wiederherstellen.

**Kann ich die App auf mehreren Geräten mit denselben Daten nutzen?**
Noch nicht automatisch. Man kann aber auf dem einen Gerät exportieren und auf dem anderen importieren. Eine verschlüsselte Synchronisation ist als spätere Erweiterung vorgesehen.
