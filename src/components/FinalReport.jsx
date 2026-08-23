import { useState, useEffect, useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import { briefing } from '../scenario.js';

/*
 * Schritt 5: Die vier Szenarien ausformulieren lassen.
 *
 * Übergeben wird ausschliesslich, was aus Eingaben folgt — Branche,
 * Zeithorizont, das Szenariokreuz mit seinen Polen, die stabilen Trends und die
 * zu beobachtenden Faktoren. `briefing()` baut dieses Paket, damit an einer
 * Stelle nachlesbar bleibt, was das Gerät verlässt.
 */

export default function FinalReport({ data, onPrev, onRestart }) {
  const [report, setReport] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const brief = useMemo(() => briefing(data), [data]);

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      try {
        const response = await fetch('/api/evaluateScenario', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ task: 'scenarios', briefing: brief }),
        });

        if (!response.ok) {
          // Den tatsächlichen serverseitigen Grund zeigen statt einer
          // Allgemeinplatzmeldung. Fehler vor dem Streambeginn kommen als JSON.
          let detail = `Status ${response.status}`;
          try {
            const errData = await response.json();
            detail = errData?.details || errData?.error || detail;
          } catch { /* kein JSON-Körper */ }
          throw new Error(detail);
        }

        if (!response.body) {
          const text = await response.text();
          if (cancelled) return;
          if (!text.trim()) throw new Error('Die KI hat keine Szenarien zurückgegeben.');
          setReport(text);
          setError('');
          return;
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let acc = '';
        let started = false;

        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          if (cancelled) { await reader.cancel(); return; }
          acc += decoder.decode(value, { stream: true });
          if (!started) { started = true; setError(''); setLoading(false); }
          setReport(acc);
        }
        acc += decoder.decode();

        if (cancelled) return;
        if (!acc.trim()) throw new Error('Die KI hat keine Szenarien zurückgegeben.');
        setReport(acc);
        setError('');
      } catch (err) {
        console.error(err);
        if (cancelled) return;
        setError(`Die Szenarienbildung ist fehlgeschlagen. (Details: ${err.message})`);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    run();
    return () => { cancelled = true; };
  }, [brief, reloadKey]);

  const m = brief.matrix;

  return (
    <div className="glass-card">
      <h2>Die vier Szenarien</h2>

      <div className="methodology">
        <h3>Wie dieses Ergebnis zustande kommt</h3>
        <ol>
          <li><strong>Branche und Zeithorizont</strong> grenzen den Betrachtungsraum ein.</li>
          <li><strong>Schlüsselfaktoren</strong> haben Sie benannt und nach Einfluss und Ungewissheit
          bewertet. Diese Bewertung ist der Gehalt des Verfahrens.</li>
          <li><strong>Das Szenariokreuz</strong> folgt daraus zwingend: Die zwei kritischsten
          Ungewissheiten bilden die Achsen, ihre vier Kombinationen die vier Zukünfte.</li>
          <li><strong>Ausformulierung.</strong> Das Sprachmodell erzählt jede der vier Zukünfte aus und
          leitet ab, was in allen vieren trägt. Es bestimmt weder die Achsen noch die Bewertung.</li>
        </ol>
      </div>

      {m && (
        <div className="results-panel">
          <h3>Das übergebene Kreuz</h3>
          <ul className="recap-list">
            <li><strong>Branche</strong>{data.industry || '—'}</li>
            <li><strong>Zeithorizont</strong>{data.horizon || '—'}</li>
            <li><strong>Achse A</strong>{m.axisA.name}: {m.axisA.low} ↔ {m.axisA.high}</li>
            <li><strong>Achse B</strong>{m.axisB.name}: {m.axisB.low} ↔ {m.axisB.high}</li>
            <li><strong>Stabile Trends</strong>{brief.trends.length ? brief.trends.join(' · ') : '—'}</li>
            <li><strong>Zu beobachten</strong>{brief.watch.length ? brief.watch.join(' · ') : '—'}</li>
          </ul>
        </div>
      )}

      {loading && !report && (
        <p className="loading-note">Die vier Szenarien werden ausformuliert — das dauert einen Moment.</p>
      )}

      {error && (
        <div className="error-box">
          {error}
          <button className="btn btn-secondary btn-small" onClick={() => { setLoading(true); setError(''); setReloadKey((k) => k + 1); }}>
            Erneut versuchen
          </button>
        </div>
      )}

      {report && (
        <div className="report-surface markdown-body">
          <ReactMarkdown>{report}</ReactMarkdown>
        </div>
      )}

      {report && !loading && (
        <p className="fine-print">
          Von einem Sprachmodell verfasst. Szenarien sind gleichrangige Möglichkeiten, keine Prognosen, und
          nichts davon ist gegen Daten geprüft. Vor jeder Verwendung: gegenlesen.
        </p>
      )}

      <div className="step-nav">
        <button className="btn btn-secondary" onClick={onPrev}>Zurück</button>
        <button className="btn btn-secondary" onClick={onRestart}>Neu beginnen</button>
      </div>
    </div>
  );
}
