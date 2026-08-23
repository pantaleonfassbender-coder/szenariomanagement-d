import { useState } from 'react';
import Intro from './components/Intro';
import ContextSelection from './components/ContextSelection';
import KeyFactors from './components/KeyFactors';
import ScenarioMatrix from './components/ScenarioMatrix';
import FinalReport from './components/FinalReport';
import Footer from './components/Footer';

function App() {
  const [step, setStep] = useState(1);
  const [data, setData] = useState({
    industry: '',
    horizon: '2035',
    factors: [],
    axes: { a: null, b: null },
    poles: {},
  });

  const nextStep = () => setStep((s) => s + 1);
  const prevStep = () => setStep((s) => s - 1);

  const updateData = (key, value) => {
    setData((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="app-container">
      <header style={{ marginBottom: '2rem', textAlign: 'center' }}>
        <h1>Zukunfts- & Szenariomanagement</h1>
        <p>Szenariotechnik für Branchen der Bundesrepublik Deutschland</p>
      </header>

      <div className="steps-indicator">
        {[1, 2, 3, 4, 5].map((s) => (
          <div
            key={s}
            className={`step-dot ${step === s ? 'active' : ''} ${step > s ? 'completed' : ''}`}
          />
        ))}
      </div>

      <main className="main-content">
        {step === 1 && <Intro onNext={nextStep} />}
        {step === 2 && <ContextSelection data={data} updateData={updateData} onNext={nextStep} onPrev={prevStep} />}
        {step === 3 && <KeyFactors data={data} updateData={updateData} onNext={nextStep} onPrev={prevStep} />}
        {step === 4 && <ScenarioMatrix data={data} updateData={updateData} onNext={nextStep} onPrev={prevStep} />}
        {step === 5 && <FinalReport data={data} onPrev={prevStep} onRestart={() => setStep(1)} />}
      </main>

      <Footer />
    </div>
  );
}

export default App;
