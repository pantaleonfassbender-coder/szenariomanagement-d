import { useState } from 'react';

export default function ScenarioBasics({ data, updateData, onNext, onPrev }) {
  const [drivers, setDrivers] = useState(data.basics?.drivers || '');
  const [uncertainties, setUncertainties] = useState(data.basics?.uncertainties || '');

  const handleNext = () => {
    updateData('basics', { drivers, uncertainties });
    onNext();
  };

  const isFormValid = drivers.trim().length > 10 && uncertainties.trim().length > 10;

  return (
    <div className="glass-card">
      <h2>Szenariogrundlagen erarbeiten</h2>
      <p>
        In dieser Phase identifizieren wir die wichtigsten Einflussfaktoren für die Branche 
        <strong> {data.industry}</strong> in Deutschland.
      </p>

      <div style={{ marginTop: '2rem' }}>
        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
          Leitfrage 1: Was sind die wichtigsten stabilen Treiber (z.B. Demografischer Wandel, Fachkräftemangel)?
        </label>
        <textarea 
          rows={4}
          value={drivers}
          onChange={(e) => setDrivers(e.target.value)}
          placeholder="Ihre Beobachtungen zu stabilen Treibern..."
        />

        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', marginTop: '1.5rem' }}>
          Leitfrage 2: Welche Entwicklungen sind höchst ungewiss und kritisch (z.B. Energiepreise, KI-Regulierung)?
        </label>
        <textarea 
          rows={4}
          value={uncertainties}
          onChange={(e) => setUncertainties(e.target.value)}
          placeholder="Ihre Einschätzung zu den größten Unsicherheiten..."
        />
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2rem' }}>
        <button className="btn btn-secondary" onClick={onPrev}>Zurück</button>
        <button className="btn btn-primary" onClick={handleNext} disabled={!isFormValid}>
          Weiter zur Simulation
        </button>
      </div>
    </div>
  );
}
