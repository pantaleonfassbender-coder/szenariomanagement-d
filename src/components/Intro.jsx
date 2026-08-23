export default function Intro({ onNext }) {
  return (
    <div className="glass-card" style={{ textAlign: 'center' }}>
      <h2>Was ist Szenariotechnik?</h2>
      <p style={{ fontSize: '1.1rem', marginBottom: '2rem' }}>
        Die Szenariotechnik ist eine Methode des strategischen Managements und der Zukunftsforschung. 
        Sie hilft dabei, in einer komplexen Welt nicht nur eine einzige Prognose zu treffen, 
        sondern verschiedene plausible Zukünfte (Szenarien) systematisch zu durchdenken.
      </p>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.5rem', marginBottom: '2rem', textAlign: 'left' }}>
        <div style={{ background: 'rgba(0,0,0,0.3)', padding: '1.5rem', borderRadius: '12px' }}>
          <h3 style={{ color: 'var(--primary-color)' }}>1. Analyse</h3>
          <p>Identifikation von Schlüsselfaktoren, die das Umfeld Ihres Unternehmens oder Ihrer Branche prägen.</p>
        </div>
        <div style={{ background: 'rgba(0,0,0,0.3)', padding: '1.5rem', borderRadius: '12px' }}>
          <h3 style={{ color: 'var(--secondary-color)' }}>2. Projektion</h3>
          <p>Ermittlung möglicher Entwicklungen (Trends) dieser Faktoren für die Zukunft.</p>
        </div>
        <div style={{ background: 'rgba(0,0,0,0.3)', padding: '1.5rem', borderRadius: '12px' }}>
          <h3 style={{ color: 'var(--accent-color)' }}>3. Szenariokreuz</h3>
          <p>Die zwei kritischsten Ungewissheiten spannen vier gleichrangige Zukünfte auf — und zeigen, was in allen vieren trägt.</p>
        </div>
      </div>

      <button className="btn btn-primary" onClick={onNext}>
        Prozess Starten
      </button>
    </div>
  );
}
