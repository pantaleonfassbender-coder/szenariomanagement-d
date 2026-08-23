import { useState, useMemo } from 'react';
import { rankFactors, buildMatrix, defaultPoles } from '../scenario.js';

/*
 * Schritt 4: Das Szenariokreuz.
 *
 * Hier wird nichts gerechnet, was nicht aus der Bewertung des vorigen Schritts
 * folgt: Die zwei Faktoren mit dem höchsten Produkt aus Einfluss und
 * Ungewissheit werden vorgeschlagen, und aus ihren Polen ergeben sich zwingend
 * vier Quadranten. Die Nutzerin kann die Achsen wechseln und die Pole schärfen
 * — aber es gibt keinen Zufall und keine Kennzahl, die von nichts stammt.
 */

/* Ausserhalb der Elternkomponente deklariert: Waere AxisEditor bei jedem Render
   neu erzeugt, montierte React die Eingabefelder jedes Mal neu — die Pole
   liessen sich dann nur zeichenweise tippen. */
function AxisEditor({ label, value, onChange, factor, other, ranked, poles, setPole }) {
  const d = defaultPoles(factor?.name);
  return (
    <div className="axis-editor">
      <label className="axis-label">{label}</label>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {ranked.map((f) => (
          <option key={f.id} value={f.id} disabled={f.id === other}>
            {f.name} — Einfluss {f.impact} × Ungewissheit {f.uncertainty} = {f.score}
            {f.quadrant !== 'kritisch' ? '  (nicht kritisch)' : ''}
          </option>
        ))}
      </select>
      {factor && factor.quadrant !== 'kritisch' && (
        <p className="axis-warn">
          Dieser Faktor liegt nicht im kritischen Feld. Als Achse taugt er nur bedingt: Ist sein Ausgang
          absehbar, unterscheiden sich die Szenarien an dieser Stelle kaum.
        </p>
      )}
      <div className="pole-inputs">
        <input
          type="text"
          value={poles[factor?.id]?.high ?? factor?.poleHigh ?? ''}
          onChange={(e) => setPole(factor.id, 'high', e.target.value)}
          placeholder={d.high}
        />
        <input
          type="text"
          value={poles[factor?.id]?.low ?? factor?.poleLow ?? ''}
          onChange={(e) => setPole(factor.id, 'low', e.target.value)}
          placeholder={d.low}
        />
      </div>
    </div>
  );
}

export default function ScenarioMatrix({ data, updateData, onNext, onPrev }) {
  const ranked = useMemo(() => rankFactors(data.factors), [data.factors]);
  const critical = ranked.filter((f) => f.quadrant === 'kritisch');

  const [axisA, setAxisA] = useState(data.axes?.a || critical[0]?.id || ranked[0]?.id);
  const [axisB, setAxisB] = useState(
    data.axes?.b || critical.find((f) => f.id !== (data.axes?.a || critical[0]?.id))?.id || ranked[1]?.id
  );
  const [poles, setPoles] = useState(data.poles || {});

  const withPoles = (f) => {
    if (!f) return null;
    const p = poles[f.id] || {};
    return { ...f, poleHigh: p.high ?? f.poleHigh ?? '', poleLow: p.low ?? f.poleLow ?? '' };
  };

  const fa = withPoles(ranked.find((f) => f.id === axisA));
  const fb = withPoles(ranked.find((f) => f.id === axisB));
  const matrix = fa && fb && fa.id !== fb.id ? buildMatrix(fa, fb) : null;

  const setPole = (id, side, value) =>
    setPoles((prev) => ({ ...prev, [id]: { ...(prev[id] || {}), [side]: value } }));

  const handleNext = () => {
    updateData('axes', { a: axisA, b: axisB });
    updateData('poles', poles);
    onNext();
  };

  return (
    <div className="glass-card">
      <h2>Szenariokreuz aufspannen</h2>
      <p>
        Aus Ihrer Bewertung folgen die beiden kritischsten Ungewissheiten. Sie bilden die Achsen; ihre vier
        Kombinationen sind die vier Zukünfte für <strong>{data.industry}</strong> bis{' '}
        <strong>{data.horizon}</strong>. Schärfen Sie die Pole, wenn die Vorgaben zu blass sind — je
        konkreter sie sind, desto schärfer werden die Szenarien.
      </p>

      <div className="axis-grid">
        <AxisEditor
          label="Achse A (waagerecht)" value={axisA} onChange={setAxisA} factor={fa} other={axisB}
          ranked={ranked} poles={poles} setPole={setPole}
        />
        <AxisEditor
          label="Achse B (senkrecht)" value={axisB} onChange={setAxisB} factor={fb} other={axisA}
          ranked={ranked} poles={poles} setPole={setPole}
        />
      </div>

      {matrix ? (
        <>
          <div className="matrix-wrap">
            <div className="matrix-axis-b">{matrix.axisB.high} ↑</div>
            <div className="matrix">
              {['oben-links', 'oben-rechts', 'unten-links', 'unten-rechts'].map((pos) => {
                const q = matrix.quadrants.find((x) => x.pos === pos);
                return (
                  <div key={pos} className="matrix-cell">
                    <span className="matrix-n">Szenario {q.n}</span>
                    <span className="matrix-combo">{q.a}</span>
                    <span className="matrix-combo">{q.b}</span>
                  </div>
                );
              })}
            </div>
            <div className="matrix-axis-b">{matrix.axisB.low} ↓</div>
            <div className="matrix-axis-a">
              <span>← {matrix.axisA.low}</span>
              <span>{matrix.axisA.high} →</span>
            </div>
          </div>
          <p className="fine-print">
            Die vier Felder sind gleichrangig. Das Verfahren liefert keine Eintrittswahrscheinlichkeiten —
            hätte es sie, wäre es eine Prognose und keine Szenarioanalyse.
          </p>
        </>
      ) : (
        <p className="readiness-warn">Bitte zwei verschiedene Faktoren als Achsen wählen.</p>
      )}

      <div className="step-nav">
        <button className="btn btn-secondary" onClick={onPrev}>Zurück</button>
        <button className="btn btn-primary" onClick={handleNext} disabled={!matrix}>
          Szenarien ausformulieren
        </button>
      </div>
    </div>
  );
}
