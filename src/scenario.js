/*
 * Der deterministische Kern der Szenariotechnik.
 *
 * Reine Funktionen, kein React, kein Netz — damit das Verfahren pruefbar ist
 * und nicht im Zufall verschwindet. Hier wird nichts simuliert und nichts
 * gewuerfelt: Aus den Bewertungen der Nutzerin folgt zwingend, welche zwei
 * Faktoren das Szenariokreuz aufspannen, und aus den beiden Achsen folgen
 * zwingend vier Quadranten. Das ist der Punkt des Verfahrens.
 */

/** Die klassische Bewertung: Einfluss mal Ungewissheit, beide 1–5. */
export const criticality = (f) => (Number(f?.impact) || 0) * (Number(f?.uncertainty) || 0);

/**
 * Wo ein Faktor im Einfluss-Ungewissheits-Raster liegt. Nur die Faktoren oben
 * rechts taugen als Achse: Was sicher ist, traegt kein Szenario (es gilt in
 * allen), und was wenig Einfluss hat, aendert nichts.
 */
export function quadrantOf(f, mid = 3) {
  // Streng groesser: Der Mittelwert 3 ist die Trennlinie selbst, nicht schon
  // "hoch". Sonst gilt ein unbewerteter Faktor (3/3) als kritische Ungewissheit.
  const hi = (v) => Number(v) > mid;
  if (hi(f.impact) && hi(f.uncertainty)) return "kritisch";
  if (hi(f.impact) && !hi(f.uncertainty)) return "trend";
  if (!hi(f.impact) && hi(f.uncertainty)) return "beobachten";
  return "nebensache";
}

export const QUADRANT_LABEL = {
  kritisch: "Kritische Ungewissheit",
  trend: "Stabiler Trend",
  beobachten: "Beobachten",
  nebensache: "Nachrangig",
};

export const QUADRANT_NOTE = {
  kritisch: "Hoher Einfluss und offener Ausgang — hieraus werden die Achsen gebildet.",
  trend: "Hoher Einfluss, aber absehbar. Gilt in allen Szenarien und gehört in die Grundannahmen.",
  beobachten: "Offen, aber wenig folgenreich. Im Blick behalten, nicht zur Achse machen.",
  nachrangig: "Weder folgenreich noch offen.",
  nebensache: "Weder folgenreich noch offen.",
};

/**
 * Die zwei kritischen Ungewissheiten bestimmen.
 *
 * Sortiert nach Einfluss mal Ungewissheit; bei Gleichstand entscheidet der
 * hoehere Einfluss, dann die Reihenfolge der Eingabe. Deterministisch — dieselbe
 * Bewertung ergibt immer dieselben Achsen.
 */
export function rankFactors(factors) {
  return [...(factors || [])]
    .map((f, i) => ({ ...f, _i: i, score: criticality(f), quadrant: quadrantOf(f) }))
    .sort((a, b) =>
      b.score - a.score ||
      (Number(b.impact) || 0) - (Number(a.impact) || 0) ||
      a._i - b._i);
}

/**
 * Prueft, ob die Bewertung ueberhaupt ein Szenariokreuz hergibt, und sagt
 * andernfalls, was fehlt. Ein Verfahren, das bei duenner Grundlage einfach
 * irgendetwas ausrechnet, ist genau das Problem, das hier vermieden wird.
 */
export function readiness(factors) {
  const list = factors || [];
  const named = list.filter((f) => (f.name || "").trim().length >= 3);
  const critical = named.filter((f) => quadrantOf(f) === "kritisch");
  if (named.length < 4) {
    return { ok: false, reason: `Mindestens vier benannte Faktoren nötig (aktuell ${named.length}).` };
  }
  if (critical.length < 2) {
    return {
      ok: false,
      reason:
        `Mindestens zwei Faktoren müssen hohen Einfluss UND hohe Ungewissheit haben ` +
        `(aktuell ${critical.length}). Ohne sie gibt es nichts, worüber sich Szenarien unterscheiden könnten.`,
    };
  }
  return { ok: true, critical: critical.length };
}

/** Sinnvolle Vorgabe fuer die Pole einer Achse, solange nichts eingetragen ist. */
export const defaultPoles = (name) => ({
  high: `${(name || "Faktor").trim()}: hoch`,
  low: `${(name || "Faktor").trim()}: niedrig`,
});

const poleOf = (f, side) => {
  const d = defaultPoles(f?.name);
  const v = (side === "high" ? f?.poleHigh : f?.poleLow) || "";
  return v.trim() || (side === "high" ? d.high : d.low);
};

/**
 * Das Szenariokreuz. Zwei Achsen, vier Quadranten — die Reihenfolge ist fest,
 * damit dieselben Achsen immer dasselbe Kreuz ergeben und ein Ergebnis
 * wiederauffindbar bleibt.
 *
 * Die Positionen entsprechen der ueblichen Darstellung: A ist die Waagerechte,
 * B die Senkrechte, Quadrant I liegt oben rechts und wird gegen den
 * Uhrzeigersinn weitergezaehlt.
 */
export function buildMatrix(axisA, axisB) {
  if (!axisA || !axisB) return null;
  const combos = [
    { pos: "oben-rechts", a: "high", b: "high" },
    { pos: "oben-links", a: "low", b: "high" },
    { pos: "unten-links", a: "low", b: "low" },
    { pos: "unten-rechts", a: "high", b: "low" },
  ];
  return {
    axisA: { name: axisA.name, high: poleOf(axisA, "high"), low: poleOf(axisA, "low") },
    axisB: { name: axisB.name, high: poleOf(axisB, "high"), low: poleOf(axisB, "low") },
    quadrants: combos.map((c, i) => ({
      n: i + 1,
      pos: c.pos,
      a: poleOf(axisA, c.a),
      b: poleOf(axisB, c.b),
      aSide: c.a,
      bSide: c.b,
    })),
  };
}

/**
 * Was das Modell an Kontext bekommt. Bewusst als eigene Funktion, damit
 * nachlesbar ist, was das Geraet verlaesst — und damit dort nichts landet, was
 * nicht aus einer Eingabe stammt.
 */
export function briefing(data) {
  const ranked = rankFactors(data.factors);
  const matrix = buildMatrix(
    ranked.find((f) => f.id === data.axes?.a),
    ranked.find((f) => f.id === data.axes?.b)
  );
  return {
    industry: data.industry,
    horizon: data.horizon,
    trends: ranked.filter((f) => f.quadrant === "trend").map((f) => f.name),
    watch: ranked.filter((f) => f.quadrant === "beobachten").map((f) => f.name),
    matrix,
  };
}
