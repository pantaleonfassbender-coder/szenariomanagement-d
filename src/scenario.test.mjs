/* Prueft den deterministischen Kern der Szenariotechnik.
   Lauf: node src/scenario.test.mjs */
import {
  criticality, quadrantOf, rankFactors, readiness, buildMatrix, defaultPoles, briefing,
} from "./scenario.js";

let fails = 0;
const ok = (name, cond, detail = "") => {
  console.log(`${cond ? "  ok  " : "FAIL  "}${name}${detail ? "  — " + detail : ""}`);
  if (!cond) fails++;
};

const f = (id, name, impact, uncertainty, extra = {}) =>
  ({ id, name, impact, uncertainty, ...extra });

/* --- Bewertung und Raster ----------------------------------------------- */
ok("Kritikalitaet ist Einfluss mal Ungewissheit", criticality(f(1, "x", 4, 5)) === 20);
ok("fehlende Werte ergeben 0", criticality({}) === 0);

ok("hoher Einfluss, hohe Ungewissheit -> kritisch",
   quadrantOf(f(1, "x", 5, 4)) === "kritisch");
ok("hoher Einfluss, geringe Ungewissheit -> Trend",
   quadrantOf(f(1, "x", 5, 2)) === "trend");
ok("geringer Einfluss, hohe Ungewissheit -> beobachten",
   quadrantOf(f(1, "x", 2, 5)) === "beobachten");
ok("beides gering -> nachrangig",
   quadrantOf(f(1, "x", 1, 1)) === "nebensache");
// Die Mitte ist die Trennlinie, nicht schon "hoch": Ein Faktor, den niemand
// bewertet hat, darf nicht als kritische Ungewissheit gelten.
ok("die Mitte zaehlt nicht als hoch",
   quadrantOf(f(1, "x", 3, 3)) === "nebensache", quadrantOf(f(1, "x", 3, 3)));
ok("erst ueber der Mitte wird es kritisch",
   quadrantOf(f(1, "x", 4, 4)) === "kritisch");

/* --- Rangfolge ist deterministisch -------------------------------------- */
{
  const list = [
    f(1, "Energiepreise", 5, 5),      // 25
    f(2, "Demografie", 5, 1),         // 5, Trend
    f(3, "KI-Regulierung", 4, 5),     // 20
    f(4, "Zinsniveau", 3, 4),         // 12
  ];
  const r = rankFactors(list);
  ok("staerkster Faktor zuerst", r[0].name === "Energiepreise", r[0].name);
  ok("zweitstaerkster danach", r[1].name === "KI-Regulierung", r[1].name);
  ok("gleiche Eingabe, gleiche Rangfolge",
     JSON.stringify(rankFactors(list).map(x => x.id)) === JSON.stringify(r.map(x => x.id)));

  // Gleichstand: hoeherer Einfluss gewinnt, sonst Eingabereihenfolge.
  const tie = rankFactors([f(1, "A", 3, 4), f(2, "B", 4, 3)]);   // beide 12
  ok("bei Gleichstand entscheidet der Einfluss", tie[0].name === "B", tie[0].name);
  const tie2 = rankFactors([f(1, "A", 4, 3), f(2, "B", 4, 3)]);
  ok("bei voelligem Gleichstand die Eingabereihenfolge", tie2[0].name === "A");
}

/* --- Bereitschaft: das Verfahren muss sich weigern koennen --------------- */
{
  ok("zu wenige Faktoren -> nicht bereit",
     readiness([f(1, "Energiepreise", 5, 5), f(2, "Demografie", 5, 1)]).ok === false);

  const thin = readiness([
    f(1, "Demografie", 5, 1), f(2, "Zinsen", 4, 2),
    f(3, "Rohstoffe", 4, 2), f(4, "Wechselkurs", 3, 2),
  ]);
  ok("vier Faktoren, aber keine kritische Ungewissheit -> nicht bereit",
     thin.ok === false, thin.reason?.slice(0, 48));

  const good = readiness([
    f(1, "Energiepreise", 5, 5), f(2, "KI-Regulierung", 4, 4),
    f(3, "Demografie", 5, 1), f(4, "Zinsen", 2, 2),
  ]);
  ok("zwei kritische Ungewissheiten -> bereit", good.ok === true, `${good.critical} kritisch`);
}

/* --- Das Szenariokreuz --------------------------------------------------- */
{
  const a = f(1, "Energiepreise", 5, 5, { poleHigh: "Energie teuer", poleLow: "Energie billig" });
  const b = f(2, "KI-Regulierung", 4, 5, { poleHigh: "streng reguliert", poleLow: "kaum reguliert" });
  const m = buildMatrix(a, b);

  ok("vier Quadranten", m.quadrants.length === 4);
  ok("jede Pol-Kombination genau einmal",
     new Set(m.quadrants.map(q => q.aSide + q.bSide)).size === 4);
  ok("Pole werden uebernommen",
     m.quadrants[0].a === "Energie teuer" && m.quadrants[0].b === "streng reguliert",
     `${m.quadrants[0].a} / ${m.quadrants[0].b}`);
  ok("Positionen sind fest vergeben",
     m.quadrants.map(q => q.pos).join(",") === "oben-rechts,oben-links,unten-links,unten-rechts");
  ok("dieselben Achsen ergeben dasselbe Kreuz",
     JSON.stringify(buildMatrix(a, b)) === JSON.stringify(m));

  // Ohne eigene Pole muss eine brauchbare Vorgabe einspringen.
  const plain = buildMatrix(f(1, "Energiepreise", 5, 5), f(2, "KI-Regulierung", 4, 5));
  ok("Vorgabe-Pole werden gesetzt",
     plain.quadrants[0].a === defaultPoles("Energiepreise").high,
     plain.quadrants[0].a);
  ok("ohne zweite Achse kein Kreuz", buildMatrix(a, null) === null);
}

/* --- Was das Geraet verlaesst -------------------------------------------- */
{
  const data = {
    industry: "Maschinen- und Anlagenbau",
    horizon: "2035",
    factors: [
      f("a", "Energiepreise", 5, 5), f("b", "KI-Regulierung", 4, 5),
      f("c", "Demografischer Wandel", 5, 1), f("d", "Wechselkurs", 2, 4),
    ],
    axes: { a: "a", b: "b" },
  };
  const br = briefing(data);
  ok("Briefing enthaelt das Kreuz", br.matrix && br.matrix.quadrants.length === 4);
  ok("stabile Trends werden getrennt gefuehrt",
     br.trends.includes("Demografischer Wandel") && !br.trends.includes("Energiepreise"),
     br.trends.join(", "));
  ok("zu Beobachtendes ebenfalls",
     br.watch.includes("Wechselkurs"), br.watch.join(", "));
  // Nichts im Briefing, was nicht aus einer Eingabe stammt.
  const flat = JSON.stringify(br);
  ok("keine erfundenen Kennzahlen im Briefing",
     !/index|volatil|iteration|simul/i.test(flat));
}

console.log(fails === 0 ? "\nalle Pruefungen bestanden" : `\n${fails} Pruefung(en) fehlgeschlagen`);
process.exit(fails ? 1 : 0);
