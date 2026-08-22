import { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';

export default function FinalReport({ data, onPrev, onRestart }) {
  const [report, setReport] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const sim = data.simulationResults;

  useEffect(() => {
    let cancelled = false;

    const runEvaluation = async () => {
      try {
        const response = await fetch('/api/evaluateScenario', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(data),
        });

        if (!response.ok) {
          // Surface the real server-side reason instead of a generic message.
          // Errors before streaming begins arrive as a JSON body with details.
          let detail = `Status ${response.status}`;
          try {
            const errData = await response.json();
            detail = errData?.details || errData?.error || detail;
          } catch {
            /* response had no JSON body */
          }
          throw new Error(detail);
        }

        // The function streams the analysis as plain text. Read it incrementally
        // and render it as it arrives so the connection stays active for long
        // generations and the user sees the report build up progressively.
        if (!response.body) {
          // Defensive fallback for environments without a readable stream.
          const text = await response.text();
          if (cancelled) return;
          if (!text.trim()) {
            throw new Error('Die KI hat keine Auswertung zurückgegeben.');
          }
          setReport(text);
          setError('');
          return;
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let accumulated = '';
        let started = false;

        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          if (cancelled) {
            await reader.cancel();
            return;
          }
          accumulated += decoder.decode(value, { stream: true });
          // Reveal the report surface as soon as the first tokens arrive.
          if (!started) {
            started = true;
            setError('');
            setLoading(false);
          }
          setReport(accumulated);
        }
        accumulated += decoder.decode();

        if (cancelled) return;
        if (!accumulated.trim()) {
          throw new Error('Die KI hat keine Auswertung zurückgegeben.');
        }
        setReport(accumulated);
        setError('');
      } catch (err) {
        console.error(err);
        if (cancelled) return;
        setError(
          `Leider gab es einen Fehler bei der KI-Auswertung. Bitte überprüfen Sie Ihre Verbindung oder versuchen Sie es erneut. (Details: ${err.message})`
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    runEvaluation();

    return () => {
      cancelled = true;
    };
  }, [data, reloadKey]);

  const handleRetry = () => {
    setLoading(true);
    setError('');
    setReloadKey((k) => k + 1);
  };

  return (
    <div className="glass-card">
      <h2>KI-gestütztes Modell & SWOT-Analyse</h2>

      {/* Vorgehen & Methodologie */}
      <div className="methodology">
        <h3>Vorgehen &amp; Methodologie</h3>
        <ol>
          <li>
            <strong>Kontext &amp; Grundlagen:</strong> Eingrenzung auf eine Branche
            in Deutschland sowie Erfassung stabiler Treiber und kritischer
            Unsicherheiten (Szenariotechnik).
          </li>
          <li>
            <strong>Digital-Twin-Simulation:</strong> Monte-Carlo-Iterationen
            variieren die kritischen Stellgrößen und erzeugen ein Konfidenzband
            aus Best Case, Worst Case und mittlerem Trend.
          </li>
          <li>
            <strong>KI-Auswertung:</strong> Die KI interpretiert die
            Simulationsbandbreite über das Netlify AI Gateway und leitet ein
            Zukunftsmodell samt SWOT-Analyse ab.
          </li>
        </ol>
      </div>

      {/* Zwischenergebnisse / Recap der Eingaben */}
      <div className="results-panel">
        <h3>Zwischenergebnisse &amp; Eingangsdaten</h3>
        <ul className="recap-list">
          <li>
            <strong>Branche</strong>
            {data.industry || '—'}
          </li>
          <li>
            <strong>Stabile Treiber</strong>
            {data.basics?.drivers || '—'}
          </li>
          <li>
            <strong>Kritische Unsicherheiten</strong>
            {data.basics?.uncertainties || '—'}
          </li>
        </ul>

        {sim && (
          <div className="results-grid" style={{ marginTop: '1.5rem' }}>
            <div className="result-tile">
              <div className="label">Best Case</div>
              <div className="value">{sim.bestCaseIndex ?? '—'}</div>
            </div>
            <div className="result-tile">
              <div className="label">Mittlerer Trend</div>
              <div className="value avg">{sim.averageIndex ?? '—'}</div>
            </div>
            <div className="result-tile">
              <div className="label">Worst Case</div>
              <div className="value worst">{sim.worstCaseIndex ?? '—'}</div>
            </div>
            <div className="result-tile">
              <div className="label">Iterationen</div>
              <div className="value">{sim.iterationsRun ?? '—'}</div>
            </div>
          </div>
        )}
      </div>

      {loading && (
        <div style={{ textAlign: 'center', padding: '3rem 0' }}>
          <div
            className="pulsing"
            style={{
              width: '50px',
              height: '50px',
              borderRadius: '50%',
              background: 'var(--primary-color)',
              margin: '0 auto 1.5rem',
            }}
          ></div>
          <p>Die KI wertet die Simulationsdaten über das Netlify AI Gateway aus...</p>
        </div>
      )}

      {error && (
        <div className="error-box">
          <p>
            <strong>Fehler:</strong> {error}
          </p>
          <button
            className="btn btn-primary"
            onClick={handleRetry}
            style={{ marginTop: '1rem' }}
          >
            Erneut versuchen
          </button>
        </div>
      )}

      {!loading && !error && (
        <div className="markdown-body report-surface">
          <ReactMarkdown>{report}</ReactMarkdown>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2rem' }}>
        <button className="btn btn-secondary" onClick={onPrev} disabled={loading}>
          Zurück
        </button>
        <button className="btn btn-primary" onClick={onRestart} disabled={loading}>
          Neues Szenario
        </button>
      </div>
    </div>
  );
}
