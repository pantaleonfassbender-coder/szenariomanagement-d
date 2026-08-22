import { useState } from 'react';

export default function Footer() {
  const [showModal, setShowModal] = useState(null);

  const closeModal = () => setShowModal(null);

  return (
    <footer>
      <div className="footer-links">
        <a href="#" onClick={(e) => { e.preventDefault(); setShowModal('impressum'); }}>Impressum</a>
        <a href="#" onClick={(e) => { e.preventDefault(); setShowModal('datenschutz'); }}>Datenschutzerklärung</a>
      </div>
      <div style={{ marginTop: '1rem', color: 'var(--text-secondary)' }}>
        &copy; 2026 Dr. Pantaleon Fassbender - leo@twistersmanagementconsultingllc.com
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={closeModal}>&times;</button>
            {showModal === 'impressum' ? (
              <div className="markdown-body">
                <h2>Impressum</h2>
                <p><strong>Betreiber gemäß §5 TMG</strong><br />
                Dr. Pantaleon Fassbender<br />
                DBA (doing business as) Twisters Management Consulting LLC<br />
                16751 NE 5th Street<br />
                Williston, FL 32696, USA.</p>
                
                <p><strong>Korrespondenz</strong><br />
                Dr. Pantaleon Fassbender<br />
                c/o Boldenshäger Weg 19a<br />
                18230 Biendorf, Deutschland</p>
                
                <p><strong>Kontakt</strong><br />
                Telefon: +1 1 941 248 7144<br />
                E-Mail: leo@twistersmanagementconsultingllc.com<br />
                Website: <a href="http://www.twistersmanagementconsultingllc.com" target="_blank" rel="noopener noreferrer">www.twistersmanagementconsultingllc.com</a></p>
              </div>
            ) : (
              <div className="markdown-body">
                <h2>Datenschutzerklärung</h2>
                <p>Diese Datenschutzerklärung klärt Sie über die Art, den Umfang und den Zweck der Verarbeitung von personenbezogenen Daten innerhalb unserer Website auf.</p>
                
                <h3>Verantwortlicher für die Datenverarbeitung</h3>
                <p>
                Dr. Pantaleon Fassbender<br />
                DBA (doing business as) Twisters Management Consulting LLC<br />
                16751 NE 5th Street<br />
                Williston, FL 32696, USA.
                </p>
                <p><strong>Korrespondenz:</strong><br/>
                Dr. Pantaleon Fassbender, c/o Boldenshäger Weg 19a, 18230 Biendorf, Deutschland<br/>
                E-Mail: leo@twistersmanagementconsultingllc.com
                </p>

                <h3>Hosting durch Netlify</h3>
                <p>Wir hosten unsere Website bei dem Anbieter Netlify (Netlify, Inc., 512 2nd Street, Suite 200, San Francisco, CA 94107, USA). Wenn Sie unsere Website besuchen, erfasst Netlify automatisch sogenannte Server-Log-Dateien, die Ihr Browser an den Server übermittelt. Dies ist technisch erforderlich, um Ihnen unsere Website anzuzeigen und deren Stabilität und Sicherheit zu gewährleisten. Zu den erfassten Daten gehören:</p>
                <ul>
                  <li>Ihre IP-Adresse</li>
                  <li>Datum und Uhrzeit der Anfrage</li>
                  <li>Inhalt der Anforderung (konkrete Seite)</li>
                  <li>Website, von der die Anforderung kommt (Referrer-URL)</li>
                  <li>Verwendeter Browser und Betriebssystem</li>
                </ul>
                <p>Die Verarbeitung dieser Daten erfolgt auf Grundlage unseres berechtigten Interesses an einer zuverlässigen, sicheren und schnellen Bereitstellung unseres Online-Angebotes gemäß Art. 6 Abs. 1 lit. f DSGVO. Netlify verarbeitet Daten unter Umständen auch in den USA. Wir haben mit Netlify einen Vertrag zur Auftragsverarbeitung (AVV) geschlossen, der sicherstellt, dass die Datenverarbeitung im Einklang mit den europäischen Datenschutzstandards erfolgt (z. B. durch Standardvertragsklauseln der EU-Kommission).</p>

                <h3>KI-Auswertung über Netlify AI Gateway</h3>
                <p>Die anonymen Antworten auf die Likert-Skala werden an eine serverseitige Netlify-Function übermittelt. Diese ruft das Modell Gemini 2.5 Flash über das Netlify AI Gateway auf, um eine individuelle Textauswertung zu erstellen. Es werden keine Namen, E-Mail-Adressen oder sonstige personenbezogenen Daten übergeben.</p>

                <h3>Verzicht auf Cookies</h3>
                <p>Wir nehmen den Schutz Ihrer Daten ernst. Diese Website verwendet keine Cookies oder vergleichbare Tracking-Technologien, um Ihr Nutzungsverhalten zu analysieren oder Sie wiederzuerkennen.</p>

                <p><strong>Art der Daten:</strong> Die Fragebögen sind so konzipiert, dass ausschließlich nicht personenbezogene Daten (anonyme Daten) erfasst werden. Wir fragen weder nach Ihrem Namen noch Ihrer E-Mail-Adresse.</p>
                <p><strong>Zweck und Verarbeitung:</strong> Da es sich bei den Antworten um anonyme Daten handelt, fallen diese nicht unter den Anwendungsbereich der DSGVO.</p>

                <h3>Ihre Rechte</h3>
                <p>Da wir, abgesehen von der kurzzeitigen technischen Verarbeitung Ihrer IP-Adresse durch unseren Hoster, keine personenbezogenen Daten von Ihnen speichern oder verarbeiten, laufen viele Betroffenenrechte in der Praxis ins Leere. Dennoch haben Sie nach der DSGVO grundsätzlich folgende Rechte:</p>
                <ul>
                  <li><strong>Auskunft:</strong> Sie haben das Recht, Auskunft über Ihre von uns verarbeiteten personenbezogenen Daten zu erhalten (Art. 15 DSGVO).</li>
                  <li><strong>Löschung:</strong> Sie können die Löschung Ihrer Daten verlangen, sofern keine gesetzlichen Aufbewahrungspflichten entgegenstehen (Art. 17 DSGVO).</li>
                  <li><strong>Beschwerderecht:</strong> Sie haben das Recht, sich bei einer zuständigen Datenschutzaufsichtsbehörde zu beschweren (Art. 77 DSGVO).</li>
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </footer>
  );
}
