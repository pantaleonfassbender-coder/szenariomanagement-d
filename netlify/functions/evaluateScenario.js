import Anthropic from '@anthropic-ai/sdk';
import { GoogleGenAI } from '@google/genai';

// Vorübergehende Störungen des Gateways oder des Anbieters, bei denen ein
// zweiter Versuch sinnvoll ist: Ratenbegrenzung (429) und Überlastung
// (500/502/503/529). Ein kurzer, wachsender Abstand lässt das Minutenbudget
// sich erholen.
const RETRYABLE_STATUS = new Set([429, 500, 502, 503, 529]);

// Alle Modelle müssen vom Netlify AI Gateway unterstützt sein. Unbekannte Namen
// reicht das Gateway an OpenRouter weiter, das dann mit 404 antwortet.
//
// Die Function-Logs zeigen, dass die leeren 404 des Anbieters hinter dem
// Gateway nicht einzelne Modelle treffen, sondern minutenlang ALLE
// Claude-Modelle gleichzeitig. Ein Ausweichen auf ein anderes Claude-Modell
// hilft dann nicht. Deshalb steht am Ende der Kette ein zweiter Anbieter
// (Google Gemini), ebenfalls über das Netlify AI Gateway, ohne eigenen
// API-Schlüssel. Die Claude-Versuche sind knapp gehalten, damit die Nutzerin
// im Störungsfall nicht lange wartet, bevor Gemini einspringt.
const MODEL = process.env.SCENARIO_MODEL || 'claude-sonnet-5-5';
const MODEL_CHAIN = [
  { provider: 'anthropic', model: MODEL, attempts: 2 },
  ...(MODEL !== 'claude-sonnet-5' ? [{ provider: 'anthropic', model: 'claude-sonnet-5', attempts: 1 }] : []),
  { provider: 'gemini', model: 'gemini-3.8-flash', attempts: 2 },
  { provider: 'gemini', model: 'gemini-3.5-flash', attempts: 1 },
];

// Obergrenzen für das, was aus der Oberfläche kommt. Ohne sie geht beliebig
// viel Text in den Prompt, und der Endpunkt steht offen im Netz.
const MAX_FACTORS = 12;
const MAX_NAME = 120;
const MAX_NOTE = 400;

// Hängt an einen am Ausgabelimit abgeschnittenen Szenariotext, damit niemand
// einen mitten im Satz endenden Bericht für vollständig hält.
const TRUNCATION_NOTE =
  '\n\n---\n*Hinweis: Der Text wurde am Ausgabelimit des Sprachmodells abgeschnitten und ist unvollständig. Bitte die Auswertung erneut starten.*\n';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const statusOf = (error) => error?.status ?? error?.code;

// Ein 404 OHNE Inhalt kommt nicht vom Gateway (unbekannte Modelle liefern
// eine HTML-Fehlerseite), sondern als Störung vom Anbieter dahinter
// (Gateway-Header x-nf-provider-err-status: 404, content-length: 0).
const isEmptyProviderNotFound = (error) =>
  statusOf(error) === 404 && (error?.error == null || error?.error === '');

// Lohnt ein zweiter Versuch mit demselben Modell?
const isRetryable = (error) =>
  RETRYABLE_STATUS.has(statusOf(error)) ||
  error?.name === 'APIConnectionError' ||
  isEmptyProviderNotFound(error);

// Lohnt das nächste Modell der Kette? Zusätzlich zu den vorübergehenden
// Fehlern jeder 404: Auch ein vom Gateway nicht (mehr) geführtes Modell soll
// die Auswertung nicht verhindern, solange ein anderes verfügbar ist.
const shouldFallOver = (error) => isRetryable(error) || statusOf(error) === 404;

// Fehlermeldung für die Oberfläche. Den nackten SDK-Text "404 status code (no
// body)" kann niemand deuten.
const describeError = (error, fallback) => {
  if (statusOf(error) === 404) {
    return 'Die KI-Dienste (Anthropic und Google über das Netlify AI Gateway) waren gerade nicht erreichbar. Bitte in einer Minute erneut versuchen.';
  }
  return error?.message || fallback;
};

// Zugangsdaten holt das Netlify AI Gateway zur Laufzeit in die Function. Es
// setzt je Anbieter ein eigenes Paar (vom SDK selbst erkannt) und zusätzlich
// das gateway-eigene Paar als Rückfallweg. Beides existiert erst nach
// mindestens einem Production-Deploy.
const gatewayUrl = () => (process.env.NETLIFY_AI_GATEWAY_URL || '').replace(/\/$/, '');
const hasGateway = () => Boolean(process.env.NETLIFY_AI_GATEWAY_KEY && process.env.NETLIFY_AI_GATEWAY_URL);

const buildAnthropicClient = () => {
  if (process.env.ANTHROPIC_API_KEY) return new Anthropic();
  if (hasGateway()) {
    return new Anthropic({ apiKey: process.env.NETLIFY_AI_GATEWAY_KEY, baseURL: `${gatewayUrl()}/anthropic` });
  }
  return null;
};

const buildGeminiClient = () => {
  if (process.env.GEMINI_API_KEY) return new GoogleGenAI({});
  if (hasGateway()) {
    return new GoogleGenAI({
      apiKey: process.env.NETLIFY_AI_GATEWAY_KEY,
      httpOptions: { baseUrl: gatewayUrl() },
    });
  }
  return null;
};

// Einheitliche Schnittstelle für beide Anbieter: complete() liefert den ganzen
// Text, stream() einen bereits geöffneten Strom von Textstücken. Beide werfen
// beim Öffnen, wenn der Anbieter gestört ist, sodass die Kette weitergehen kann.
const PROVIDERS = {
  anthropic: {
    build: buildAnthropicClient,
    async complete(client, model, { system, user, maxTokens }) {
      const res = await client.messages.create({
        model,
        max_tokens: maxTokens,
        system,
        messages: [{ role: 'user', content: user }],
      });
      const text = (res?.content ?? []).filter((b) => b.type === 'text').map((b) => b.text).join('');
      return { text, truncated: res?.stop_reason === 'max_tokens' };
    },
    async stream(client, model, { system, user, maxTokens }) {
      const stream = await client.messages.create({
        model,
        max_tokens: maxTokens,
        system,
        messages: [{ role: 'user', content: user }],
        stream: true,
      });
      return (async function* () {
        for await (const ev of stream) {
          if (ev.type === 'content_block_delta' && ev.delta?.type === 'text_delta') yield ev.delta.text;
          if (ev.type === 'message_delta' && ev.delta?.stop_reason === 'max_tokens') yield TRUNCATION_NOTE;
        }
      })();
    },
  },
  gemini: {
    build: buildGeminiClient,
    // Gemini rechnet internes Nachdenken auf das Ausgabelimit an; deshalb
    // bekommt es mehr Spielraum als Claude für dieselbe Antwortlänge.
    request: (model, { system, user, maxTokens }) => ({
      model,
      contents: [{ role: 'user', parts: [{ text: user }] }],
      config: { systemInstruction: system, maxOutputTokens: maxTokens * 3 },
    }),
    async complete(client, model, opts) {
      const res = await client.models.generateContent(this.request(model, opts));
      const reason = res?.candidates?.[0]?.finishReason;
      return { text: res?.text ?? '', truncated: reason === 'MAX_TOKENS' };
    },
    async stream(client, model, opts) {
      const stream = await client.models.generateContentStream(this.request(model, opts));
      return (async function* () {
        for await (const chunk of stream) {
          if (chunk?.text) yield chunk.text;
          if (chunk?.candidates?.[0]?.finishReason === 'MAX_TOKENS') yield TRUNCATION_NOTE;
        }
      })();
    },
  },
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

// Geht die Modellkette durch. Vorübergehende Fehler werden mit demselben
// Modell wiederholt; bleibt es gestört, kommt das nächste Modell bzw. der
// nächste Anbieter dran. Nicht vorübergehende Fehler (400, 401 ...) brechen
// sofort ab, weil ein anderes Modell an ihnen nichts ändert.
const callWithFallback = async (mode, opts) => {
  let lastError;
  const clients = {};
  for (const [index, step] of MODEL_CHAIN.entries()) {
    const provider = PROVIDERS[step.provider];
    if (!(step.provider in clients)) clients[step.provider] = provider.build();
    const client = clients[step.provider];
    if (!client) continue;
    if (index > 0) console.warn(`evaluateScenario: weiche auf ${step.provider}/${step.model} aus`);
    for (let attempt = 1; attempt <= step.attempts; attempt++) {
      try {
        return await provider[mode](client, step.model, opts);
      } catch (error) {
        lastError = error;
        console.warn(
          `evaluateScenario: Fehler bei ${step.provider}/${step.model} (Versuch ${attempt}/${step.attempts}):`,
          statusOf(error) ?? error?.name
        );
        if (!shouldFallOver(error)) throw error;
        if (!isRetryable(error)) break;
        if (attempt < step.attempts) await sleep(600 * attempt);
      }
    }
  }
  throw lastError ?? new Error('Keine KI-Zugangsdaten verfügbar (Netlify AI Gateway nicht aktiv).');
};

export default async (req) => {
  if (req.method !== 'POST') return new Response('Method Not Allowed', { status: 405 });

  let data;
  try {
    data = await req.json();
  } catch {
    data = {};
  }

  if (!process.env.ANTHROPIC_API_KEY && !process.env.GEMINI_API_KEY && !hasGateway()) {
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
      const { text, truncated } = await callWithFallback('complete', {
        maxTokens: 4000,
        system: FACTORS_SYSTEM,
        user: `Branche: ${industry}\nZeithorizont: ${clean(data.horizon, 40) || 'offen'}\n\nSchlage Schlüsselfaktoren vor.`,
      });
      // Am Token-Limit abgeschnittenes JSON lässt sich nicht parsen; das als
      // "Modell nicht erreichbar" zu melden würde die Fehlersuche in die
      // Irre führen.
      if (truncated) {
        return jsonError('Die Antwort wurde am Token-Limit abgeschnitten und ist unvollständig.', 502);
      }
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
    stream = await callWithFallback('stream', {
      // Vier ausformulierte Szenarien auf Deutsch plus internes Nachdenken des
      // Modells sprengen 4096 Token; der Text brach dann mitten im Satz ab.
      maxTokens: 12000,
      system: SCENARIOS_SYSTEM,
      user: buildScenarioPrompt(briefing),
    });
  } catch (error) {
    console.error('evaluateScenario (scenarios):', error);
    return jsonError(describeError(error, 'Unbekannter Fehler bei der Szenarienbildung.'));
  }

  const encoder = new TextEncoder();
  const body = new ReadableStream({
    async start(controller) {
      try {
        for await (const text of stream) controller.enqueue(encoder.encode(text));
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
  // Ein Lauf kostet bis zu 12000 Ausgabe-Token, und der Endpunkt steht offen im
  // Netz. Diese Schicht greift am Edge, bevor die Function überhaupt startet.
  rateLimit: { windowSize: 60, windowLimit: 6, aggregateBy: ['ip', 'domain'] },
};
