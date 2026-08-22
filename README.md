# Zukunfts- & Szenariomanagement

Ein geführter Szenarioprozess für zehn deutsche Branchen: Branche wählen, stabile Treiber und kritische Unsicherheiten benennen, einen Simulationsschritt durchlaufen, und am Ende eine KI-gestützte SWOT-Analyse lesen.

React und Vite, eine Netlify-Function, keine Datenbank, kein Benutzerkonto.

> **Wofür das nicht taugt.** Die Auswertung ist von einem Sprachmodell verfasst — keine Unternehmensberatung, keine Marktprognose, keine Entscheidungsgrundlage. Und ein Teil des Ablaufs trägt weniger, als er aussieht; das steht weiter unten unter *Der Simulationsschritt*, offen und ohne Beschönigung.

---

## Der Ablauf

| Schritt | Was passiert |
|---|---|
| 1 · Einführung | Kurze Einordnung des Verfahrens |
| 2 · Branche | Auswahl aus zehn Branchen der deutschen Wirtschaft |
| 3 · Grundlagen | Zwei Freitextfelder: stabile Treiber, kritische Unsicherheiten |
| 4 · Digital Twin | 25–100 Iterationen, animierte Balken, vier Kennzahlen |
| 5 · Auswertung | Claude Sonnet 4.5 erstellt Zukunftsmodell und SWOT, gestreamt |

Nur Schritt 5 verlässt das Gerät. Alles davor läuft im Browser.

---

## Der Simulationsschritt — was er tatsächlich tut

Das ist der wichtigste Abschnitt dieser Datei, und er steht bewusst weit oben.

Der Schritt „Digital Twin Validierung" erzeugt **Zufallszahlen**. In jeder Iteration werden zwanzig gleichverteilte Werte zwischen 20 und 100 gezogen und gemittelt; aus der Folge dieser Mittelwerte entstehen Best Case, Worst Case, Mittelwert und Volatilität.

**Die Eingaben der Nutzerin gehen nicht ein.** Weder die gewählte Branche noch die beiden Freitexte kommen in der Rechnung vor. Die einzige Größe, die etwas bewirkt, ist die Zahl der Iterationen — und die bestimmt nur, wie oft gewürfelt wird.

Weil der Mittelwert von zwanzig Ziehungen sehr eng um 60 streut, sind die Ergebnisse praktisch vorbestimmt. Gemessen über 20.000 Durchläufe je Einstellung:

| Kennzahl | 25 Iterationen | 50 | 100 |
|---|---|---|---|
| Mittlerer Trend | Median **60** (56–65) | 60 (57–63) | 60 (58–62) |
| Volatilität σ | Median **5** (3–8) | 5 (3–7) | 5 (4–7) |

Daraus folgt unmittelbar: Die Textvariante **„Moderates, aber stark volatiles Wachstum"** hängt an der Bedingung `volatility > 20` und ist damit **unerreichbar** — in 60.000 simulierten Durchläufen kein einziges Mal ausgelöst. Ebenso sind die Sätze zu Best und Worst Case fest verdrahtete Konstanten, unabhängig von Branche und Eingabe.

Diese Kennzahlen gehen anschließend in den Auswertungsprompt ein, und zwar als Tatsachenbehauptung:

> *„Die Simulation (über N Iterationen) hat folgende Parametergrenzen und Trends für kritische Stellgrößen ergeben: …"*

Das Modell hält sich daran und baut auf ihnen auf. Wo die erzeugte SWOT sich auf „die Simulation", auf Bandbreiten oder auf Volatilität beruft, stützt sie sich auf nichts.

**Was inhaltlich trägt**, sind die Angaben der Nutzerin: Branche, Treiber, Unsicherheiten. Die gehen vollständig in den Prompt ein, und aus ihnen entsteht der brauchbare Teil der Analyse.

### Was daraus folgen sollte

Drei Wege, in aufsteigendem Aufwand:

1. **Ehrlich benennen.** Den Schritt als das ausweisen, was er ist — eine Veranschaulichung von Streuung —, die Kennzahlen aus dem Prompt nehmen und die Auswertung allein auf die Nutzereingaben stützen. Wenige Zeilen Arbeit.
2. **Parametrisieren.** Die Freitexte in Größen mit Verteilungsannahmen überführen (etwa Energiepreis, Fachkräfteangebot, Regulierungsdichte je mit Erwartungswert und Streuung) und wirklich Monte Carlo darüber rechnen. Dann bedeuten Bandbreite und Volatilität etwas.
3. **Szenarien statt Index.** Die klassische Szenariotechnik bildet aus zwei kritischen Unsicherheiten vier konsistente Zukünfte. Das passt zum Aufbau der Schritte 2 und 3 und wäre der fachlich naheliegende Ausbau.

---

## Weitere Befunde aus der Durchsicht

**Behoben:**

- **Die Datenschutzerklärung beschrieb ein anderes Projekt.** Sie sprach von „anonymen Antworten auf die Likert-Skala" — die es hier nicht gibt — und nannte als Modell *Gemini 2.5 Flash*, während die Function Anthropic *Claude Sonnet 4.5* aufruft. Eine falsche Angabe zum Empfänger von Daten ist der Punkt, an dem eine Datenschutzerklärung schadet statt zu schützen.
- **Die Behauptung, es würden nur anonyme Daten übertragen**, war nicht haltbar: Zwei Freitextfelder gehen vollständig an den Modellanbieter, und was jemand hineinschreibt, kann die Seite nicht wissen. Jetzt steht eine Warnung darüber.
- **`@google/genai`** stand in den Abhängigkeiten, wurde aber nirgends importiert — offenbar Rest einer früheren Fassung, und vermutlich die Quelle der Gemini-Angabe. Entfernt.
- **Inter und Outfit kamen per `@import` von Google Fonts**, gaben also bei jedem Aufruf die Besucher-IP an einen Dritten. Jetzt in `public/fonts/` (latin + latin-ext, OFL-Texte dabei); im Browser geprüft: keine Anfrage mehr nach außen.
- **`§5 TMG`** im Impressum — das TMG ist seit Mai 2024 durch das DDG ersetzt. Korrigiert, mit dem Hinweis, dass deutsches Anbieterrecht mangels Niederlassung ohnehin nicht über eine Niederlassung greift.
- **Die Telefonnummer** war als `+1 1 941 248 7144` notiert, mit doppelter Landesvorwahl.
- **Seitentitel und README** waren die Vite-Vorlage.

**Offen — bewusst nicht angefasst:**

- **Keine Ratenbegrenzung** an `/api/evaluateScenario`. Ein Aufruf kostet bis zu 4096 Ausgabe-Token, der Endpunkt steht offen im Netz. Die Schwesterseiten nutzen `config.rateLimit` am Edge plus Tagesgrenzen in Netlify Blobs.
- **Kein Eingabelimit.** Die beiden Freitextfelder nehmen beliebig viel Text entgegen; er geht ungekürzt in den Prompt.
- **Keine Lizenz.** Öffentliches Repo ohne `LICENSE` heißt: alle Rechte vorbehalten.

Nicht zu beanstanden war die Function selbst: Sie wiederholt nur bei tatsächlich vorübergehenden Fehlern (429, 5xx, Verbindungsabbruch), wartet mit wachsendem Abstand, streamt die Antwort und meldet fehlende Gateway-Zugangsdaten mit einer verständlichen deutschen Begründung statt eines rohen Providerfehlers.

---

## Entwicklung

```bash
npm install
npm run dev
npm run build
npm run lint
```

Deployment über Netlify: `npm run build`, veröffentlicht wird `dist`, Functions aus `netlify/functions`.

Einen eigenen API-Schlüssel braucht es nicht: Netlifys **AI Gateway** stellt `ANTHROPIC_API_KEY` und `ANTHROPIC_BASE_URL` zur Laufzeit bereit; die Function nutzt ersatzweise das gateway-eigene Paar `NETLIFY_AI_GATEWAY_KEY` / `_BASE_URL`. Beides existiert erst nach mindestens einem Production-Deploy — vorher meldet die Seite das ausdrücklich, statt an einem Authentifizierungsfehler zu scheitern.

---

## Rechtliches

Impressum und Datenschutzerklärung stehen im Fuß jeder Seite. Kurz: keine Cookies, keine Reichweitenmessung, kein Browser-Speicher, keine Fremdabrufe. Es verlässt nur das Gerät, was Sie zur Auswertung schicken — Branche, Ihre beiden Freitexte und die Simulationskennzahlen.

© 2026 — Dr. Pantaleon Fassbender · Twisters Management Consulting LLC
