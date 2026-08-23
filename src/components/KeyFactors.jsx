import { useState } from 'react';
import { readiness, quadrantOf, QUADRANT_LABEL } from '../scenario.js';

/*
 * Schritt 3: Schlüsselfaktoren sammeln und bewerten.
 *
 * Die Bewertung nach Einfluss und Ungewissheit ist der eigentliche Gehalt der
 * Szenariotechnik — sie entscheidet, welche zwei Faktoren das Kreuz aufspannen.
 * Deshalb macht sie die Nutzerin und nicht das Modell. Das Modell darf
 * vorschlagen, damit niemand vor einem leeren Blatt sitzt; bewerten darf es
 * nicht.
 */

const uid = () => Math.random().toString(36).slice(2, 9);

const emptyFactor = () => ({ id: uid(), name: '', note: '', impact: 3, uncertainty: 3, poleHigh: '', poleLow: '' });

const QUADRANT_COLOR = {
  kritisch: '#e0a83a',
  trend: '#5b9dd9',
  beobachten: '#8a8f98',
  nebensache: '#5a5f68',
};

/* Das Einfluss-Ungewissheits-Raster. Es zeigt auf einen Blick, warum manche
   Faktoren als Achse taugen und andere nicht — und macht damit den Schritt
   nachvollziehbar, statt ihn nur auszurechnen. */
function Grid({ factors }) {
  const named = factors.filter((f) => (f.name || '').trim().length >= 3);
  if (!named.length) return null;
  return (
    <div className="factor-grid">
      <div className="factor-grid-plot">
        <div className="factor-grid-vline" />
        <div className="factor-grid-hline" />
        {/* Eingerueckte Flaeche: sonst ragen Punkte am Rand halb aus dem Rahmen. */}
        <div className="factor-grid-inner">
          {named.map((f) => {
            const q = quadrantOf(f);
            // Rechts im Raster wuerde die Beschriftung hinauslaufen — dort
            // klappt sie nach links.
            const flip = f.uncertainty >= 4;
            return (
              <div
                key={f.id}
                className={`factor-dot${flip ? ' flip' : ''}`}
                title={`${f.name} — Einfluss ${f.impact}, Ungewissheit ${f.uncertainty} (${QUADRANT_LABEL[q]})`}
                style={{
                  left: `${((f.uncertainty - 1) / 4) * 100}%`,
                  bottom: `${((f.impact - 1) / 4) * 100}%`,
                  background: QUADRANT_COLOR[q],
                }}
              >
                <span>{f.name}</span>
              </div>
            );
          })}
        </div>
      </div>
      <div className="factor-grid-axes">
        <span className="ax-y">Einfluss →</span>
        <span className="ax-x">Ungewissheit →</span>
      </div>
      <p className="factor-grid-hint">
        Nur was <strong>oben rechts</strong> liegt — hoher Einfluss <em>und</em> offener Ausgang — taugt als
        Achse. Was sicher ist, gilt in allen Szenarien und unterscheidet sie nicht; was wenig Einfluss hat,
        ändert nichts.
      </p>
    </div>
  );
}

export default function KeyFactors({ data, updateData, onNext, onPrev }) {
  const [factors, setFactors] = useState(
    data.factors?.length ? data.factors : [emptyFactor(), emptyFactor(), emptyFactor(), emptyFactor()]
  );
  const [horizon, setHorizon] = useState(data.horizon || '2035');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const upd = (id, key, value) =>
    setFactors((prev) => prev.map((f) => (f.id === id ? { ...f, [key]: value } : f)));

  const ready = readiness(factors);

  const propose = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/evaluateScenario', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ task: 'factors', industry: data.industry, horizon }),
      });
      const raw = await res.text();
      let body;
      try { body = JSON.parse(raw); } catch { body = null; }
      if (!res.ok) throw new Error(body?.details || body?.error || `Status ${res.status}`);
      // Vorschläge kommen unbewertet an: Einfluss und Ungewissheit stehen auf
      // der Mitte, damit niemand eine Einschätzung übernimmt, die er nicht
      // getroffen hat.
      setFactors(
        body.factors.map((f) => ({ ...emptyFactor(), ...f, id: uid(), impact: 3, uncertainty: 3 }))
      );
    } catch (e) {
      setError(e.message);
    }
    setLoading(false);
  };

  const handleNext = () => {
    updateData('horizon', horizon);
    updateData('factors', factors.filter((f) => (f.name || '').trim().length >= 3));
    onNext();
  };

  return (
    <div className="glass-card">
      <h2>Schlüsselfaktoren bewerten</h2>
      <p>
        Welche Kräfte bestimmen die Zukunft der Branche <strong>{data.industry}</strong>? Tragen Sie sie
        ein und schätzen Sie jede auf zwei Skalen: wie stark sie wirkt, und wie offen ihr Ausgang ist.
        Diese Einschätzung entscheidet, worüber sich die Szenarien unterscheiden werden.
      </p>

      <div className="horizon-row">
        <label htmlFor="horizon">Zeithorizont</label>
        <input
          id="horizon"
          type="text"
          value={horizon}
          onChange={(e) => setHorizon(e.target.value)}
          placeholder="z. B. 2035"
        />
        <button className="btn btn-secondary" onClick={propose} disabled={loading || !data.industry}>
          {loading ? 'Schlage vor …' : 'Faktoren vorschlagen lassen'}
        </button>
      </div>
      <p className="fine-print">
        Der Vorschlag ist eine Starthilfe. Bewertet wird nichts davon — Einfluss und Ungewissheit setzen
        Sie selbst, und genau darauf beruht das Ergebnis.
      </p>

      {error && <div className="error-box">{error}</div>}

      <div className="factor-list">
        {factors.map((f) => {
          const q = quadrantOf(f);
          return (
            <div key={f.id} className="factor-row">
              <div className="factor-main">
                <input
                  type="text"
                  className="factor-name"
                  value={f.name}
                  onChange={(e) => upd(f.id, 'name', e.target.value)}
                  placeholder="Faktor, ergebnisoffen benannt (z. B. „Energiepreisniveau“)"
                />
                {f.note && <p className="factor-note">{f.note}</p>}
              </div>
              <div className="factor-scales">
                <label>
                  <span>Einfluss</span>
                  <input type="range" min="1" max="5" value={f.impact}
                    onChange={(e) => upd(f.id, 'impact', Number(e.target.value))} />
                  <strong>{f.impact}</strong>
                </label>
                <label>
                  <span>Ungewissheit</span>
                  <input type="range" min="1" max="5" value={f.uncertainty}
                    onChange={(e) => upd(f.id, 'uncertainty', Number(e.target.value))} />
                  <strong>{f.uncertainty}</strong>
                </label>
              </div>
              <div className="factor-tail">
                <span className="factor-badge" style={{ color: QUADRANT_COLOR[q] }}>
                  {QUADRANT_LABEL[q]}
                </span>
                <button
                  className="factor-remove"
                  onClick={() => setFactors((prev) => prev.filter((x) => x.id !== f.id))}
                  aria-label="Faktor entfernen"
                >
                  ×
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <button className="btn btn-secondary btn-small" onClick={() => setFactors((p) => [...p, emptyFactor()])}>
        + Faktor
      </button>

      <Grid factors={factors} />

      {!ready.ok && (
        <p className="readiness-warn">{ready.reason}</p>
      )}
      {ready.ok && (
        <p className="readiness-ok">
          {ready.critical} kritische Ungewissheiten erkannt — daraus lässt sich ein Szenariokreuz bilden.
        </p>
      )}

      <div className="step-nav">
        <button className="btn btn-secondary" onClick={onPrev}>Zurück</button>
        <button className="btn btn-primary" onClick={handleNext} disabled={!ready.ok}>
          Weiter zum Szenariokreuz
        </button>
      </div>
    </div>
  );
}
