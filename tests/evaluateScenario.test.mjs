/* Prueft die Serverfunktion gegen einen lokalen Stub des Anthropic-Endpunkts —
   ohne Netz, ohne Schluessel, ohne Kosten. Geprueft wird, was die Function
   selbst verantwortet: Eingabepruefung, Faktorenpfad, Streampfad und was im
   Prompt landet.
   Lauf: node tests/evaluateScenario.test.mjs

   Die beiden Haelften laufen in getrennten Prozessen. Grund: Folgt im selben
   Prozess auf eine gepufferte Antwort eine gestreamte, bricht Node unter
   Windows beim Herunterfahren mit einer libuv-Assertion ab — nachdem alle
   Pruefungen durch sind. Ein Fehler des Testaufbaus, nicht der Function, aber
   ein Exitcode, der nichts mehr aussagt. Getrennt laeuft beides sauber. */
import { createServer } from "node:http";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const TEIL = process.argv[2];

/* --- Ohne Argument: beide Haelften starten und zusammenfassen ------------- */
if (!TEIL) {
  const self = fileURLToPath(import.meta.url);
  let bad = 0;
  for (const teil of ["eingaben", "stream"]) {
    const r = spawnSync(process.execPath, [self, teil], { stdio: "inherit" });
    if (r.status !== 0) bad++;
  }
  console.log(bad === 0 ? "\nalle Pruefungen bestanden" : `\n${bad} Teil(e) fehlgeschlagen`);
  process.exit(bad ? 1 : 0);
}

let fails = 0;
const ok = (name, cond, detail = "") => {
  console.log(`${cond ? "  ok  " : "FAIL  "}${name}${detail ? "  — " + detail : ""}`);
  if (!cond) fails++;
};

/* --- Stub: nimmt den Aufruf entgegen und merkt sich, was gesendet wurde --- */
let lastRequest = null;
// Wie viele der naechsten Aufrufe mit einem leeren 404 beantwortet werden —
// so meldet sich eine kurzzeitige Stoerung beim Anbieter hinter dem Gateway.
let emptyNotFound = 0;
let calls = 0;

const server = createServer((req, res) => {
  let raw = "";
  req.on("data", (c) => (raw += c));
  req.on("end", () => {
    lastRequest = JSON.parse(raw);
    calls++;
    if (emptyNotFound > 0) {
      emptyNotFound--;
      res.writeHead(404, { "Content-Length": "0" });
      res.end();
      return;
    }
    if (TEIL === "eingaben") {
      const body = {
        id: "msg_test", type: "message", role: "assistant", model: "stub",
        stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 },
        content: [{ type: "text", text: JSON.stringify({ factors: [
          { name: "Energiepreisniveau", note: "Notiz", poleHigh: "teuer", poleLow: "billig" },
          { name: "KI-Regulierung", note: "Notiz", poleHigh: "streng", poleLow: "offen" },
        ] }) }],
      };
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify(body));
      return;
    }
    // Streamende Antwort im SSE-Format der Messages-API.
    res.writeHead(200, { "Content-Type": "text/event-stream" });
    const send = (type, data) => res.write(`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`);
    send("message_start", { type: "message_start", message: { id: "m", type: "message", role: "assistant", model: "stub", content: [], stop_reason: null, usage: { input_tokens: 1, output_tokens: 1 } } });
    send("content_block_start", { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } });
    for (const chunk of ["## Szenario 1", "\nTeurer Strom, ", "strenge Regulierung."]) {
      send("content_block_delta", { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: chunk } });
    }
    send("content_block_stop", { type: "content_block_stop", index: 0 });
    send("message_delta", { type: "message_delta", delta: { stop_reason: "end_turn" }, usage: { output_tokens: 3 } });
    send("message_stop", { type: "message_stop" });
    res.end();
  });
});

await new Promise((r) => server.listen(0, "127.0.0.1", r));

process.env.ANTHROPIC_API_KEY = "test-nur-lokal";
process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${server.address().port}`;

const { default: handler, config } = await import("../netlify/functions/evaluateScenario.js");

const post = (body) =>
  handler(new Request("http://localhost/api/evaluateScenario", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }));

if (TEIL === "eingaben") {
  /* --- Eingabepruefung --------------------------------------------------- */
  {
    const res = await handler(new Request("http://localhost/api/evaluateScenario", { method: "GET" }));
    ok("GET wird abgewiesen", res.status === 405, String(res.status));
  }
  {
    const res = await post({ task: "factors", industry: "xy" });
    ok("Faktoren ohne Branche -> 400", res.status === 400, String(res.status));
  }
  {
    const res = await post({ briefing: { industry: "Bau" } });
    ok("Szenarien ohne Kreuz -> 400", res.status === 400, String(res.status));
  }

  /* --- Aufgabe 1: Faktoren vorschlagen ----------------------------------- */
  {
    const res = await post({ task: "factors", industry: "Maschinen- und Anlagenbau", horizon: "2035" });
    const body = await res.json();
    ok("Faktoren kommen als JSON zurueck", res.status === 200 && body.factors.length === 2, String(res.status));
    ok("keine Bewertung vom Modell uebernommen",
       body.factors.every((f) => !("impact" in f) && !("uncertainty" in f)));
    ok("Branche und Horizont gehen in den Prompt",
       /Maschinen- und Anlagenbau/.test(lastRequest.messages[0].content) &&
       /2035/.test(lastRequest.messages[0].content));
    ok("nicht zwischengespeichert", res.headers.get("cache-control") === "no-store");

    // Ueberlange Eingaben duerfen den Prompt nicht sprengen.
    const res2 = await post({ task: "factors", industry: "A".repeat(500), horizon: "B".repeat(500) });
    await res2.json();
    ok("ueberlange Branche wird gekuerzt",
       lastRequest.messages[0].content.match(/Branche: (A+)/)[1].length === 120);
  }

  /* --- Leerer 404 vom Anbieter ------------------------------------------ */
  {
    emptyNotFound = 1;
    calls = 0;
    const res = await post({ task: "factors", industry: "Maschinen- und Anlagenbau" });
    ok("einmaliger leerer 404 wird wiederholt und geht durch",
       res.status === 200 && calls === 2, `${res.status}, ${calls} Aufrufe`);

    emptyNotFound = 3;
    calls = 0;
    const res1 = await post({ task: "factors", industry: "Maschinen- und Anlagenbau" });
    ok("gestoertes Hauptmodell: Ausweichmodell uebernimmt",
       res1.status === 200 && calls === 4 && lastRequest.model === "claude-sonnet-5",
       `${res1.status}, ${calls} Aufrufe, ${lastRequest.model}`);

    emptyNotFound = 100;
    calls = 0;
    const res2 = await post({ task: "factors", industry: "Maschinen- und Anlagenbau" });
    const body2 = await res2.json();
    emptyNotFound = 0;
    ok("dauerhafter leerer 404 endet nach drei Versuchen je Modell", calls === 9, `${calls} Aufrufe`);
    ok("verstaendliche Meldung statt '404 status code (no body)'",
       res2.status === 500 && /kurzzeitig nicht erreichbar/.test(body2.details), body2.details);
  }

  /* --- Konfiguration ----------------------------------------------------- */
  ok("nur POST auf einem festen Pfad", config.path === "/api/evaluateScenario" && config.method === "POST");
  ok("Ratenbegrenzung greift am Edge",
     config.rateLimit?.windowLimit === 6 && config.rateLimit?.windowSize === 60);
} else {
  /* --- Aufgabe 2: Szenarien streamen ------------------------------------- */
  const briefing = {
    industry: "Maschinen- und Anlagenbau",
    horizon: "2035",
    trends: ["Demografischer Wandel"],
    watch: ["Wechselkurs"],
    matrix: {
      axisA: { name: "Energiepreisniveau", high: "Energie teuer", low: "Energie billig" },
      axisB: { name: "KI-Regulierung", high: "streng reguliert", low: "kaum reguliert" },
      quadrants: [
        { n: 1, pos: "oben-rechts", a: "Energie teuer", b: "streng reguliert" },
        { n: 2, pos: "oben-links", a: "Energie billig", b: "streng reguliert" },
        { n: 3, pos: "unten-links", a: "Energie billig", b: "kaum reguliert" },
        { n: 4, pos: "unten-rechts", a: "Energie teuer", b: "kaum reguliert" },
      ],
    },
  };
  emptyNotFound = 1;
  calls = 0;
  const res = await post({ briefing });
  ok("Szenarien: leerer 404 wird wiederholt", calls === 2, `${calls} Aufrufe`);
  ok("Antwort ist ein Textstream",
     res.status === 200 && res.headers.get("content-type").startsWith("text/plain"),
     res.headers.get("content-type"));
  ok("nicht zwischengespeichert", res.headers.get("cache-control") === "no-store");

  const text = await res.text();
  ok("der Stream kommt vollstaendig an",
     text === "## Szenario 1\nTeurer Strom, strenge Regulierung.", JSON.stringify(text));

  const prompt = lastRequest.messages[0].content;
  ok("alle vier Quadranten stehen im Prompt",
     briefing.matrix.quadrants.every((q) => prompt.includes(q.a) && prompt.includes(q.b)));
  ok("stabile Trends stehen im Prompt", /Demografischer Wandel/.test(prompt));
  ok("nichts im Prompt, was nicht uebergeben wurde",
     !/Monte|Iteration|Volatil|Best Case/i.test(prompt));
}

console.log(fails === 0 ? `  (${TEIL}: bestanden)` : `${fails} Pruefung(en) in "${TEIL}" fehlgeschlagen`);
process.exitCode = fails ? 1 : 0;
server.close();
