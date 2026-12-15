import Anthropic from '@anthropic-ai/sdk';

// Vorübergehende Störungen des Gateways oder des Anbieters, bei denen ein
// zweiter Versuch sinnvoll ist: Ratenbegrenzung (429) und Überlastung
// (500/502/503/529). Ein kurzer, wachsender Abstand lässt das Minutenbudget
// sich erholen.
const RETRYABLE_STATUS = new Set([429, 500, 502, 503, 529]);
const MAX_ATTEMPTS = 3;
// Muss ein vom Netlify AI Gateway unterstütztes Modell sein. Unbekannte Namen
// reicht das Gateway an OpenRouter weiter, das dann mit 404 antwortet.
const MODEL = process.env.SCENARIO_MODEL || 'claude-sonnet-5-5';
// Ausweichmodelle, ebenfalls vom Gateway unterstützt. Die leeren 404 des
// Anbieters treten schubweise auf und halten mehrere Sekunden an; sie betreffen
// jeweils ein Modell. Bleibt das Hauptmodell nach allen Versuchen gestört, geht
// die Anfrage an das nächste Modell, statt die Nutzerin mit einem Fehler
// stehen zu lassen.
const FALLBACK_MODELS = ['claude-sonnet-5', 'claude-sonnet-4-6'];
const MODEL_CHAIN = [MODEL, ...FALLBACK_MODELS.filter((m) => m !== MODEL)];

// Obergrenzen für das, was aus der Oberfläche kommt. Ohne sie geht beliebig
// viel Text in den Prompt, und der Endpunkt steht offen im Netz.
const MAX_FACTORS = 12;
const MAX_NAME = 120;
const MAX_NOTE = 400;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Ein 404 OHNE Inhalt kommt nicht vom Gateway (unbekannte Modelle liefern
// eine HTML-Fehlerseite), sondern als kurzzeitige Störung vom Anbieter
// dahinter (Gateway-Header x-nf-provider-err-status: 404, content-length: 0).
// Ein zweiter Versuch geht in der Regel durch.
const isEmptyProviderNotFound = (error) =>
  error?.status === 404 && (error?.error == null || error?.error === '');

const isRetryable = (error) =>
  RETRYABLE_STATUS.has(error?.status) ||
  error?.name === 'APIConnectionError' ||
  isEmptyProviderNotFound(error);

// Fehlermeldung für die Oberfläche. Den nackten SDK-Text "404 status code (no
// body)" kann niemand deuten.
const describeError = (error, fallback) => {
  if (isEmptyProviderNotFound(error)) {
    return 'Der KI-Dienst war kurzzeitig nicht erreichbar (404 ohne Inhalt). Bitte in einem Moment erneut versuchen.';
  }
  return error?.message || fallback;
};

// Zugangsdaten holt das Netlify AI Gateway zur Laufzeit in die Function. Es
// setzt ANTHROPIC_API_KEY / ANTHROPIC_BASE_URL (vom SDK selbst erkannt) und
// zusätzlich das gateway-eigene Paar als Rückfallweg. Beides existiert erst
// nach mindestens einem Production-Deploy; fehlt es, wird das gesagt, statt das
// SDK in einen unverständlichen Authentifizierungsfehler laufen zu lassen.
const buildAnthropicClient = () => {
  if (process.env.ANTHROPIC_API_KEY) return new Anthropic();
  if (process.env.NETLIFY_AI_GATEWAY_KEY && process.env.NETLIFY_AI_GATEWAY_URL) {
    return new Anthropic({
      apiKey: process.env.NETLIFY_AI_GATEWAY_KEY,
      baseURL: `${process.env.NETLIFY_AI_GATEWAY_URL}/anthropic`,
    });
  }
  return null;
};

const jsonError = (details, status = 500) =>
  new Response(JSON.stringify({ error: 'KI-Auswertung fehlgeschlagen', details }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const clean = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

/* ------------------------------------------------------------------------ */
/* Aufgabe 1: Schlüsselfaktoren zur Branche vorschlagen                       */
/* ------------------------------------------------------------------------ */
// Das Modell schlägt vor, bewertet aber nicht. Einfluss und Ungewissheit
// einzuschätzen ist die Arbeit, um die es in diesem Verfahren geht; sie einem
// Modell zu überlassen hiesse, den Kern der Methode auszulagern.
const FACTORS_SYSTEM = `Du unterstützt eine Szenarioanalyse nach klassischer Szenariotechnik für eine Branche in Deutschland. Deine Aufgabe ist eng begrenzt: Schlüsselfaktoren vorschlagen, damit die Nutzerin nicht vor einem leeren Blatt sitzt.

Du bewertest NICHT, wie einflussreich oder wie ungewiss ein Faktor ist. Diese Einschätzung trifft die Nutzerin; sie ist der eigentliche Gehalt des Verfahrens.

Antworte AUSSCHLIESSLICH mit gültigem JSON, ohne Vorrede und ohne Code-Zäune:
{
  "factors": [
    {
      "name": "kurze Bezeichnung, 2-5 Wörter",
      "note": "ein Satz: worum es geht und warum es für diese Branche zählt",
      "poleHigh": "wie die Welt aussieht, wenn dieser Faktor stark ausgeprägt ist (3-6 Wörter)",
      "poleLow": "wie sie aussieht, wenn er schwach ausgeprägt ist (3-6 Wörter)"
    }
  ]
}

Regeln:
1. Acht bis zehn Faktoren.
2. Mische die Ebenen: Politik und Regulierung, Wirtschaft, Technologie, Gesellschaft und Arbeitsmarkt, Ökologie. Eine Liste nur aus Technologiethemen führt zu einem einseitigen Kreuz.
3. Mische auch das Ausmass der Ungewissheit: Manches ist absehbar (Demografie), anderes offen (Energiepreise, Regulierung). Beides wird gebraucht — das Verfahren lebt davon, das eine vom anderen zu unterscheiden.
4. Faktoren müssen ergebnisoffen formuliert sein. "Fachkräfteangebot" ist ein Faktor, "Fachkräftemangel verschärft sich" ist bereits ein Ergebnis.
5. Die beiden Pole müssen einander wirklich ausschliessen und beide plausibel sein.
6. Konkret für die genannte Branche in Deutschland, nicht allgemein.`;

/* ------------------------------------------------------------------------ */
/* Aufgabe 2: Die vier Szenarien ausformulieren                               */
/* ------------------------------------------------------------------------ */
const SCENARIOS_SYSTEM = `Du bist ein erfahrener Szenarioanalyst und arbeitest nach klassischer Szenariotechnik (Szenariokreuz aus zwei kritischen Ungewissheiten).

Dir wird ein fertiges Szenariokreuz übergeben: zwei Achsen mit je zwei Polen, daraus vier Quadranten. Dazu die stabilen Trends, die in allen vier Zukünften gelten, und die Faktoren, die beobachtet werden sollen. All das hat die Nutzerin bestimmt.

Verbindliche Regeln:
1. Genau vier Szenarien, eines je Quadrant, in der übergebenen Reihenfolge. Erfinde keine fünfte Zukunft und lasse keine aus.
2. Jedes Szenario muss aus der Kombination SEINER beiden Pole folgen. Wenn zwei deiner Szenarien austauschbar wären, hast du das Kreuz nicht genutzt.
3. Die stabilen Trends gelten in allen vier Szenarien. Benutze sie als gemeinsamen Boden, nicht als Unterscheidungsmerkmal.
4. Gib jedem Szenario einen einprägsamen Namen (2-4 Wörter), der seine Logik trifft und nicht bloss "Optimistisch" oder "Krise" lautet.
5. Keine Eintrittswahrscheinlichkeiten, keine Prozentzahlen, keine Ranglisten. Szenarien sind gleichrangige Möglichkeiten; eine Wahrscheinlichkeit hättest du nicht.
6. Keine erfundenen Zahlen, keine erfundenen Studien, keine erfundenen Unternehmensnamen.
7. Sachliches Deutsch, keine Werbesprache, kein Beratungsjargon.

Baue die Antwort in Markdown genau so auf:

## Gemeinsame Grundannahmen
Zwei bis vier Sätze zu dem, was in allen vier Zukünften gilt.

## Szenario 1 bis 4
Je Szenario:
### N. «Name» — «Pol A» / «Pol B»
Vier bis sechs Sätze Erzählung: Wie kam es dazu, wie sieht die Branche im Zieljahr aus?
**Kennzeichen:** drei Stichpunkte, an denen man dieses Szenario erkennt.
**Was hier schwierig wird:** ein Satz.

## Was in allen vier Szenarien trägt
Drei bis fünf Maßnahmen oder Fähigkeiten, die sich in jeder der vier Zukünfte auszahlen — der praktisch wertvollste Teil einer Szenarioanalyse.

## Frühindikatoren
Je Achse zwei bis drei beobachtbare Ereignisse, an denen sich früh zeigt, in welche Richtung sie kippt. Konkret und überprüfbar, keine Stimmungslagen.

## Was dieses Kreuz nicht abdeckt
Zwei bis drei Sätze: Welche wesentliche Ungewissheit bleibt aussen vor, weil nur zwei Achsen gewählt wurden? Das gehört dazu und wird nicht beschönigt.`;

const buildScenarioPrompt = (b) => {
  const q = (b.matrix?.quadrants || [])
    .map((x) => `${x.n}. [${x.pos}] ${x.a}  ×  ${x.b}`)
    .join('\n');
  return `BRANCHE: ${clean(b.industry, 120) || 'nicht angegeben'}
ZEITHORIZONT: ${clean(b.horizon, 40) || 'nicht angegeben'}

SZENARIOKREUZ
Achse A — ${clean(b.matrix?.axisA?.name, MAX_NAME)}
  Pol hoch:   ${clean(b.matrix?.axisA?.high, MAX_NAME)}
  Pol niedrig: ${clean(b.matrix?.axisA?.low, MAX_NAME)}
Achse B — ${clean(b.matrix?.axisB?.name, MAX_NAME)}
  Pol hoch:   ${clean(b.matrix?.axisB?.high, MAX_NAME)}
  Pol niedrig: ${clean(b.matrix?.axisB?.low, MAX_NAME)}

QUADRANTEN
${q}

STABILE TRENDS (gelten in allen vier Szenarien)
${(b.trends || []).slice(0, MAX_FACTORS).map((t) => `- ${clean(t, MAX_NAME)}`).join('\n') || '- keine benannt'}

ZU BEOBACHTEN (offen, aber wenig folgenreich)
${(b.watch || []).slice(0, MAX_FACTORS).map((t) => `- ${clean(t, MAX_NAME)}`).join('\n') || '- keine benannt'}

Formuliere die vier Szenarien aus.`;
};

const parseLenient = (text) => {
  const c = String(text || '').replace(/```json/gi, '').replace(/```/g, '').trim();
  const s = c.indexOf('{');
  const e = c.lastIndexOf('}');
  if (s === -1 || e <= s) return null;
  try {
    return JSON.parse(c.slice(s, e + 1));
  } catch {
    return null;
  }
};

// Öffnet den Modellaufruf und wiederholt ihn bei vorübergehenden Störungen.
// Bleibt ein Modell nach MAX_ATTEMPTS gestört, wird das nächste der Kette
// versucht. Nicht vorübergehende Fehler (400, 401 ...) brechen sofort ab.
const callWithRetry = async (fn) => {
  let lastError;
  for (const [index, model] of MODEL_CHAIN.entries()) {
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      try {
        if (index > 0 && attempt === 1) {
          console.warn(`evaluateScenario: weiche auf Modell ${model} aus`);
        }
        return await fn(model);
      } catch (error) {
        if (!isRetryable(error)) throw error;
        lastError = error;
        console.warn(
          `evaluateScenario: vorübergehender Fehler bei ${model} (Versuch ${attempt}/${MAX_ATTEMPTS}):`,
          error?.status ?? error?.name
        );
        if (attempt < MAX_ATTEMPTS) await sleep(700 * 2 ** (attempt - 1));
      }
    }
  }
  throw lastError;
};

export default async (req) => {
  if (req.method !== 'POST') return new Response('Method Not Allowed', { status: 405 });

  let data;
  try {
    data = await req.json();
  } catch {
    data = {};
  }

  const anthropic = buildAnthropicClient();
  if (!anthropic) {
    return jsonError(
      'Keine KI-Zugangsdaten verfügbar (Netlify AI Gateway nicht aktiv). ' +
        'Das Gateway wird erst nach mindestens einem Production-Deploy aktiviert.'
    );
  }

  /* ---- Aufgabe 1: Faktoren vorschlagen (kurz, kein Streaming) ---------- */
  if (data?.task === 'factors') {
    const industry = clean(data.industry, 120);
    if (industry.length < 3) return jsonError('Bitte zuerst eine Branche wählen.', 400);
    try {
      const res = await callWithRetry((model) =>
        anthropic.messages.create({
          model,
          max_tokens: 4000,
          system: FACTORS_SYSTEM,
          messages: [
            {
              role: 'user',
              content: `Branche: ${industry}\nZeithorizont: ${clean(data.horizon, 40) || 'offen'}\n\nSchlage Schlüsselfaktoren vor.`,
            },
          ],
        })
      );
      // Am Token-Limit abgeschnittenes JSON lässt sich nicht parsen; das als
      // "Modell nicht erreichbar" zu melden würde die Fehlersuche in die
      // Irre führen.
      if (res?.stop_reason === 'max_tokens') {
        return jsonError('Die Antwort wurde am Token-Limit abgeschnitten und ist unvollständig.', 502);
      }
      const text = (res?.content ?? [])
        .filter((b) => b.type === 'text')
        .map((b) => b.text)
        .join('');
      const parsed = parseLenient(text);
      if (!Array.isArray(parsed?.factors) || !parsed.factors.length) {
        return jsonError('Das Modell hat keine verwertbare Faktorenliste geliefert.', 502);
      }
      const factors = parsed.factors.slice(0, MAX_FACTORS).map((f) => ({
        name: clean(f.name, MAX_NAME),
        note: clean(f.note, MAX_NOTE),
        poleHigh: clean(f.poleHigh, MAX_NAME),
        poleLow: clean(f.poleLow, MAX_NAME),
      }));
      return new Response(JSON.stringify({ factors }), {
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
      });
    } catch (error) {
      console.error('evaluateScenario (factors):', error);
      return jsonError(describeError(error, 'Unbekannter Fehler beim Vorschlagen der Faktoren.'));
    }
  }

  /* ---- Aufgabe 2: Szenarien ausformulieren (lang, gestreamt) ----------- */
  const briefing = data?.briefing;
  if (!briefing?.matrix?.quadrants?.length) {
    return jsonError('Es wurde kein vollständiges Szenariokreuz übergeben.', 400);
  }

  // Gestreamt, weil vier ausformulierte Szenarien deutlich länger brauchen, als
  // eine synchrone Function eine gepufferte Verbindung offen halten sollte. So
  // bleibt die Verbindung aktiv und der Text baut sich sichtbar auf.
  let stream;
  try {
    stream = await callWithRetry((model) =>
      anthropic.messages.create({
        model,
        max_tokens: 4096,
        system: SCENARIOS_SYSTEM,
        messages: [{ role: 'user', content: buildScenarioPrompt(briefing) }],
        stream: true,
      })
    );
  } catch (error) {
    console.error('evaluateScenario (scenarios):', error);
    return jsonError(describeError(error, 'Unbekannter Fehler bei der Szenarienbildung.'));
  }

  const encoder = new TextEncoder();
  const body = new ReadableStream({
    async start(controller) {
      try {
        for await (const ev of stream) {
          if (ev.type === 'content_block_delta' && ev.delta?.type === 'text_delta') {
            controller.enqueue(encoder.encode(ev.delta.text));
          }
        }
        controller.close();
      } catch (error) {
        console.error('evaluateScenario: Fehler im Stream:', error);
        controller.error(error);
      }
    },
  });

  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  });
};

export const config = {
  path: '/api/evaluateScenario',
  method: 'POST',
  // Ein Lauf kostet bis zu 4096 Ausgabe-Token, und der Endpunkt steht offen im
  // Netz. Diese Schicht greift am Edge, bevor die Function überhaupt startet.
  rateLimit: { windowSize: 60, windowLimit: 6, aggregateBy: ['ip', 'domain'] },
};
