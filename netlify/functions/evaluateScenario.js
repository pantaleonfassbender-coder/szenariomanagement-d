import Anthropic from '@anthropic-ai/sdk';

// Transient gateway/provider conditions worth retrying: rate limiting (429)
// and upstream overload/unavailability (500/502/503/529). A short backoff lets
// the per-minute token budget recover before the next attempt.
const RETRYABLE_STATUS = new Set([429, 500, 502, 503, 529]);
const MAX_ATTEMPTS = 3;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const isRetryable = (error) =>
  RETRYABLE_STATUS.has(error?.status) || error?.name === 'APIConnectionError';

// Build an Anthropic client from whatever credentials the Netlify AI Gateway has
// injected into the function runtime. The gateway sets ANTHROPIC_API_KEY /
// ANTHROPIC_BASE_URL (auto-detected by the SDK) in every compute context, and
// always sets the gateway-native NETLIFY_AI_GATEWAY_KEY / _BASE_URL pair as a
// fallback that routes via the gateway's /anthropic path. These variables only
// appear once the site has had at least one production deploy. Returns null when
// no credentials are present so the caller can surface an actionable message.
const buildAnthropicClient = () => {
  // Preferred path: the SDK auto-detects ANTHROPIC_API_KEY and ANTHROPIC_BASE_URL.
  if (process.env.ANTHROPIC_API_KEY) {
    return new Anthropic();
  }

  // Fallback: use the gateway-native variables explicitly.
  if (process.env.NETLIFY_AI_GATEWAY_KEY && process.env.NETLIFY_AI_GATEWAY_BASE_URL) {
    return new Anthropic({
      apiKey: process.env.NETLIFY_AI_GATEWAY_KEY,
      baseURL: `${process.env.NETLIFY_AI_GATEWAY_BASE_URL}/anthropic`,
    });
  }

  return null;
};

// Errors that happen before any tokens have been sent are returned as a clean
// JSON 500 so the frontend can show the precise German reason. Once streaming
// has started the status line is already committed, so mid-stream failures are
// surfaced by aborting the stream and letting the client detect truncation.
const jsonError = (details, status = 500) =>
  new Response(
    JSON.stringify({ error: 'KI-Auswertung fehlgeschlagen', details }),
    { status, headers: { 'Content-Type': 'application/json' } }
  );

export default async (req) => {
  // Only allow POST
  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  let data;
  try {
    data = await req.json();
  } catch {
    data = {};
  }

  // Inference is routed through the Netlify AI Gateway. The gateway injects the
  // credentials below into the function runtime, but only after the site has had
  // at least one production deploy. Before that they are absent, so we surface an
  // actionable message instead of letting the SDK fall back to the public
  // endpoint and fail with an opaque authentication error.
  const anthropic = buildAnthropicClient();

  if (!anthropic) {
    return jsonError(
      'Keine KI-Zugangsdaten verfügbar (Netlify AI Gateway nicht aktiv). ' +
        'Das Gateway wird erst nach mindestens einem Production-Deploy aktiviert.'
    );
  }

  const iterations =
    data?.simulationResults?.iterationsRun ?? data?.iterations ?? 'mehreren';

  // Construct the prompt based on the user's simulation data
  const prompt = `Du bist ein hochqualifizierter KI-Berater für Zukunfts- und Szenariomanagement.
    Analysiere die folgenden Digital Twin Simulationsdaten für die Branche "${data.industry}" in der Bundesrepublik Deutschland.
    Die Nutzer haben folgende Grundlagen erarbeitet:
    ${JSON.stringify(data.basics, null, 2)}

    Die Simulation (über ${iterations} Iterationen) hat folgende Parametergrenzen und Trends für kritische Stellgrößen ergeben:
    ${JSON.stringify(data.simulationResults, null, 2)}

    Erstelle ein präzises, professionelles Modell der Zukunft (auf Deutsch) und leite daraus eine detaillierte SWOT-Analyse ab.
    Strukturiere deine Antwort übersichtlich (gerne mit Markdown).`;

  // Stream the response. A full SWOT analysis can take far longer to generate
  // than a synchronous function should hold a buffered connection open, which
  // would surface as a timeout. Streaming sends tokens as soon as they are
  // produced, so the connection stays active and the user sees the analysis
  // build up progressively. Opening the stream is retried with a short
  // exponential backoff so a momentary rate limit or overload does not surface
  // as a hard failure.
  // Use Claude Sonnet 4.5 (supported by the Netlify AI Gateway).
  let stream;
  for (let attempt = 1; ; attempt++) {
    try {
      stream = await anthropic.messages.create({
        model: 'claude-sonnet-4-5',
        max_tokens: 4096,
        messages: [{ role: 'user', content: prompt }],
        stream: true,
      });
      break;
    } catch (error) {
      if (attempt >= MAX_ATTEMPTS || !isRetryable(error)) {
        console.error('Error in evaluateScenario function:', error);
        return jsonError(error?.message || 'Unbekannter Fehler bei der KI-Auswertung.');
      }
      console.warn(
        `evaluateScenario: transient error (attempt ${attempt}/${MAX_ATTEMPTS}), retrying:`,
        error?.status ?? error?.name
      );
      await sleep(500 * 2 ** (attempt - 1));
    }
  }

  const encoder = new TextEncoder();
  const body = new ReadableStream({
    async start(controller) {
      try {
        for await (const messageEvent of stream) {
          if (
            messageEvent.type === 'content_block_delta' &&
            messageEvent.delta?.type === 'text_delta'
          ) {
            controller.enqueue(encoder.encode(messageEvent.delta.text));
          }
        }
        controller.close();
      } catch (error) {
        console.error('Error while streaming evaluateScenario response:', error);
        controller.error(error);
      }
    },
  });

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
};
