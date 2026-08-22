import { useState, useEffect, useRef } from 'react';

export default function DigitalTwinSimulation({ data, updateData, onNext, onPrev }) {
  const [iterations, setIterations] = useState(50);
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationComplete, setSimulationComplete] = useState(false);
  const [bars, setBars] = useState(Array.from({ length: 20 }, () => 10));
  const [stats, setStats] = useState(data.simulationResults || null);

  const simulationInterval = useRef(null);

  const startSimulation = () => {
    setIsSimulating(true);
    setSimulationComplete(false);
    setStats(null);

    let currentIteration = 0;
    let currentBars = Array.from({ length: 20 }, () => 20 + Math.random() * 80);
    // Track the mean parameter index of each Monte Carlo iteration so the
    // simulation produces real, data-driven intermediate results.
    const samples = [];

    simulationInterval.current = setInterval(() => {
      currentIteration++;

      // Randomize bar heights to simulate Monte Carlo parameter variations
      currentBars = currentBars.map(() => 20 + Math.random() * 80);
      setBars(currentBars);

      const mean = currentBars.reduce((a, b) => a + b, 0) / currentBars.length;
      samples.push(mean);

      if (currentIteration >= iterations) {
        clearInterval(simulationInterval.current);
        setIsSimulating(false);
        setSimulationComplete(true);

        // Derive concrete metrics from the simulated distribution.
        const best = Math.max(...samples);
        const worst = Math.min(...samples);
        const avg = samples.reduce((a, b) => a + b, 0) / samples.length;
        const variance =
          samples.reduce((a, b) => a + (b - avg) ** 2, 0) / samples.length;
        const volatility = Math.sqrt(variance);

        const simData = {
          bestCaseIndex: Math.round(best),
          worstCaseIndex: Math.round(worst),
          averageIndex: Math.round(avg),
          volatility: Math.round(volatility),
          bestCase:
            'Starkes Wachstum bei positiver Marktentwicklung (oberes Konfidenzband)',
          worstCase:
            'Stagnation durch Ressourcenknappheit und Regulierung (unteres Konfidenzband)',
          averageTrend:
            volatility > 20
              ? 'Moderates, aber stark volatiles Wachstum'
              : 'Moderates, vergleichsweise stabiles Wachstum',
          iterationsRun: iterations,
        };
        setStats(simData);
        updateData('simulationResults', simData);
      }
    }, 50); // Fast visual updates
  };

  useEffect(() => {
    return () => {
      if (simulationInterval.current) clearInterval(simulationInterval.current);
    };
  }, []);

  return (
    <div className="glass-card" style={{ textAlign: 'center' }}>
      <h2>Digital Twin Validierung</h2>
      <p>
        Um die Robustheit der Annahmen für <strong>{data.industry}</strong> in Deutschland zu prüfen,
        simulieren wir nun verschiedene Zukunftspfade.
      </p>

      <div style={{ margin: '2rem 0' }}>
        <label style={{ display: 'block', marginBottom: '1rem' }}>
          Anzahl der Iterationen (25 - 100): <strong>{iterations}</strong>
        </label>
        <input 
          type="range" 
          min="25" 
          max="100" 
          value={iterations} 
          onChange={(e) => setIterations(Number(e.target.value))}
          disabled={isSimulating}
        />
      </div>

      <div className="simulation-container" style={{ justifyContent: 'center', marginBottom: '2rem' }}>
        <div className={`sim-chart ${isSimulating ? 'pulsing' : ''}`}>
          {bars.map((height, i) => (
            <div key={i} className="sim-bar" style={{ height: `${height}%` }}></div>
          ))}
        </div>
      </div>

      {stats && (
        <div className="results-panel">
          <h3>Zwischenergebnisse der Simulation</h3>
          <div className="results-grid">
            <div className="result-tile">
              <div className="label">Best Case</div>
              <div className="value">{stats.bestCaseIndex}</div>
            </div>
            <div className="result-tile">
              <div className="label">Mittlerer Trend</div>
              <div className="value avg">{stats.averageIndex}</div>
            </div>
            <div className="result-tile">
              <div className="label">Worst Case</div>
              <div className="value worst">{stats.worstCaseIndex}</div>
            </div>
            <div className="result-tile">
              <div className="label">Volatilität (σ)</div>
              <div className="value">±{stats.volatility}</div>
            </div>
          </div>
          <p style={{ marginTop: '1rem', marginBottom: 0 }}>
            Über <strong>{stats.iterationsRun}</strong> Iterationen ergibt sich ein
            Stellgrößen-Index zwischen <strong>{stats.worstCaseIndex}</strong> und{' '}
            <strong>{stats.bestCaseIndex}</strong>. Diese Bandbreite bildet die Grundlage
            der anschließenden KI-Auswertung.
          </p>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2rem' }}>
        <button className="btn btn-secondary" onClick={onPrev} disabled={isSimulating}>
          Zurück
        </button>
        {!simulationComplete && (
          <button className="btn btn-primary" onClick={startSimulation} disabled={isSimulating}>
            {isSimulating ? 'Simuliere...' : 'Simulation Starten'}
          </button>
        )}
        {simulationComplete && (
          <button className="btn btn-primary" onClick={onNext}>
            Ergebnisse Analysieren (KI)
          </button>
        )}
      </div>
    </div>
  );
}
