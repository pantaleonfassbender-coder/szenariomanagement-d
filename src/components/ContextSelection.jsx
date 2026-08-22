import { useState } from 'react';

const industries = [
  "Automobilindustrie",
  "Maschinen- und Anlagenbau",
  "Chemisch-pharmazeutische Industrie",
  "Elektrotechnik und Elektronikindustrie",
  "Ernährungsgewerbe",
  "Gesundheitswesen und Sozialwirtschaft",
  "Baugewerbe",
  "Einzelhandel",
  "Logistik und Transport",
  "Informations- und Kommunikationstechnologie (IKT)"
];

export default function ContextSelection({ data, updateData, onNext, onPrev }) {
  const [selected, setSelected] = useState(data.industry || '');

  const handleNext = () => {
    if (selected) {
      updateData('industry', selected);
      onNext();
    }
  };

  return (
    <div className="glass-card">
      <h2>Branche auswählen</h2>
      <p>
        Um die Komplexität der Szenarien zu reduzieren und greifbare Ergebnisse zu erzielen, 
        fokussieren wir uns auf die <strong>Bundesrepublik Deutschland</strong>. 
        Bitte wählen Sie die Branche, auf die sich Ihre Fragestellung bezieht.
      </p>

      <div style={{ marginTop: '2rem' }}>
        <select 
          value={selected} 
          onChange={(e) => setSelected(e.target.value)}
        >
          <option value="" disabled>-- Bitte wählen --</option>
          {industries.map(ind => (
            <option key={ind} value={ind}>{ind}</option>
          ))}
        </select>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2rem' }}>
        <button className="btn btn-secondary" onClick={onPrev}>Zurück</button>
        <button className="btn btn-primary" onClick={handleNext} disabled={!selected}>
          Weiter
        </button>
      </div>
    </div>
  );
}
