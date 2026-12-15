# Szenariomanagement D

Ein geführter Durchgang durch die klassische Szenariotechnik für zehn Branchen in
Deutschland. Die Nutzerin benennt Schlüsselfaktoren und schätzt jeden nach Einfluss
und Ungewissheit ein; daraus folgen zwingend zwei Achsen, ein Szenariokreuz und vier
gleichrangige Zukünfte. Ein Sprachmodell formuliert diese vier Felder aus.

## Der Ablauf

1. **Einstieg** — was das Verfahren ist.
2. **Branche wählen** — zehn Branchen, Betrachtungsraum Bundesrepublik Deutschland.
3. **Schlüsselfaktoren bewerten** — Faktoren eintragen, jeden auf zwei Skalen von 1
   bis 5 einschätzen: Einfluss und Ungewissheit. Ein Raster zeigt, welche Faktoren im
   kritischen Feld landen. Auf Wunsch schlägt das Modell Faktoren vor — bewerten darf
   es sie nicht, die Vorschläge kommen unbewertet an.
4. **Szenariokreuz** — die zwei Faktoren mit dem höchsten Produkt aus Einfluss und
   Ungewissheit bilden die Achsen. Achsen und Pole sind änderbar; die vier Quadranten
   folgen aus ihnen.
5. **Szenarien** — das Modell erzählt die vier Zukünfte aus, benennt, was in allen
   vieren trägt, nennt Frühindikatoren und sagt, was das Kreuz nicht abdeckt.

## Was gerechnet wird und was nicht

Der Kern ist deterministisch und liegt in [`src/scenario.js`](src/scenario.js):
Kritikalität ist das Produkt der beiden Skalenwerte, die Rangfolge sortiert danach
(bei Gleichstand entscheidet der Einfluss, dann die Eingabereihenfolge), die vier
Quadranten sind die Pol-Kombinationen der beiden Achsen. Gleiche Eingabe, gleiches
Kreuz — kein Zufall, keine Zahl, die nicht aus einer Eingabe stammt.

Das Verfahren weigert sich, wenn die Grundlage fehlt: unter vier benannten Faktoren
oder ohne zwei kritische Ungewissheiten geht es nicht weiter.

Es entstehen **keine Eintrittswahrscheinlichkeiten**. Die vier Felder sind
gleichrangig; hätte das Verfahren Wahrscheinlichkeiten, wäre es eine Prognose und
keine Szenarioanalyse. Die Ausformulierung stammt von einem Sprachmodell und ist
gegen keine Daten geprüft.

## Was das Gerät verlässt

`briefing()` in [`src/scenario.js`](src/scenario.js) baut das einzige Paket, das
gesendet wird: Branche, Zeithorizont, die beiden Achsen mit ihren Polen sowie die
Namen der übrigen Faktoren, getrennt nach stabilen Trends und zu Beobachtendem. Die
Zahlenbewertungen und die Notizen zu einzelnen Faktoren bleiben im Browser.
Empfänger sind Netlify als Hoster und Anthropic als Modellanbieter. Die Function
speichert nichts.

Schriften (Inter, Outfit) liegen unter `public/fonts/` und werden selbst
ausgeliefert; die Seite ruft keine fremden Hosts auf.

## Technik

- React 19 + Vite, ohne UI-Framework; Stile in `src/index.css`.
- Eine Netlify Function,
  [`netlify/functions/evaluateScenario.js`](netlify/functions/evaluateScenario.js),
  mit zwei Aufgaben: `factors` liefert Faktorvorschläge als JSON, der Standardpfad
  streamt die Szenarien als Markdown. Sechs Aufrufe pro Minute und IP.
- Modell `claude-sonnet-5-5`, über `SCENARIO_MODEL` austauschbar. Bleibt es nach drei
  Versuchen gestört (etwa leere 404 des Anbieters), übernehmen `claude-sonnet-5` und
  danach `claude-sonnet-4-6`. Der Schlüssel kommt
  aus `ANTHROPIC_API_KEY` oder vom Netlify AI Gateway und erreicht den Browser nie.
- Getestet: der deterministische Kern (`src/scenario.test.mjs`) und die
  Serverfunktion gegen einen lokalen Stub des Modellendpunkts
  (`tests/evaluateScenario.test.mjs`) — ohne Netz und ohne
  Schlüssel. Beides zusammen mit `npm test`.

## Lokal

```bash
npm install
npm run dev            # Oberfläche ohne Serverfunktion
netlify dev            # mit Serverfunktion, benötigt ANTHROPIC_API_KEY
npm test
```
