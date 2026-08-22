import { useState } from 'react';

/*
 * Impressum und Datenschutzerklaerung.
 *
 * Der vorherige Text stammte erkennbar aus einem anderen Projekt und machte
 * zwei nachweislich falsche Angaben ueber dieses hier: Er sprach von "anonymen
 * Antworten auf die Likert-Skala" — die es hier nicht gibt — und nannte als
 * Modell "Gemini 2.5 Flash", waehrend die Function tatsaechlich Anthropic
 * Claude Sonnet 4.5 aufruft. Eine falsche Angabe zum Empfaenger von Daten ist
 * genau der Punkt, an dem eine Datenschutzerklaerung schadet statt zu
 * schuetzen, deshalb ist der Text vollstaendig neu geschrieben und gegen den
 * Code geprueft.
 */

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
        &copy; 2026 Dr. Pantaleon Fassbender &middot; Twisters Management Consulting LLC
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={closeModal}>&times;</button>

            {showModal === 'impressum' ? (
              <div className="markdown-body">
                <h2>Impressum</h2>

                <p><strong>Anbieter</strong><br />
                Dr. Pantaleon Fassbender<br />
                DBA (doing business as) Twisters Management Consulting LLC<br />
                16751 NE 5th Street<br />
                Williston, FL 32696<br />
                Vereinigte Staaten von Amerika</p>

                <p><strong>Korrespondenzanschrift</strong><br />
                Dr. Pantaleon Fassbender<br />
                c/o Boldenshäger Weg 19a<br />
                18230 Biendorf, Deutschland</p>

                <p><strong>Kontakt</strong><br />
                Telefon: +1 941 248 7144<br />
                E-Mail: <a href="mailto:leo@twistersmanagementconsultingllc.com">leo@twistersmanagementconsultingllc.com</a><br />
                Website: <a href="https://www.twistersmanagementconsultingllc.com" target="_blank" rel="noopener noreferrer">www.twistersmanagementconsultingllc.com</a></p>

                <p>Verantwortlich für den Inhalt: Dr. Pantaleon Fassbender, Anschrift wie oben.</p>

                <p><strong>Rechtlicher Rahmen.</strong> Anbieter und Hosting sitzen in den Vereinigten
                Staaten; das deutsche Digitale-Dienste-Gesetz (DDG, seit Mai 2024 an die Stelle des TMG
                getreten) und der Medienstaatsvertrag greifen daher nicht über eine Niederlassung. Die
                Angaben oben stehen dennoch vollständig, weil das Angebot deutschsprachig ist und sich an
                Nutzerinnen und Nutzer in Deutschland richtet. Die Datenschutz-Grundverordnung gilt über
                Art. 3 Abs. 2 DSGVO; wie Daten behandelt werden, steht in der Datenschutzerklärung.</p>

                <h3>Keine Gewähr</h3>
                <p>Dieses Werkzeug wird unentgeltlich und ohne Gewähr angeboten. Es erzeugt eine von einem
                Sprachmodell verfasste Einschätzung und ist <strong>keine Unternehmensberatung, keine
                Marktprognose und keine Entscheidungsgrundlage</strong>. Was es leistet und was
                ausdrücklich nicht, steht in der Datenschutzerklärung unter „Was die Simulation ist – und
                was nicht“.</p>

                <h3>Haftung für Links</h3>
                <p>Für die Inhalte verlinkter externer Seiten sind deren Betreiber verantwortlich. Sie
                wurden beim Setzen des Links geprüft; eine fortlaufende Kontrolle ohne konkreten Anlass ist
                nicht zumutbar. Bei bekannt werdenden Rechtsverletzungen werden Links umgehend entfernt.</p>
              </div>
            ) : (
              <div className="markdown-body">
                <h2>Datenschutzerklärung</h2>

                <div style={{
                  borderLeft: '3px solid var(--accent, #e0a83a)',
                  paddingLeft: '1rem', margin: '0 0 1.5rem',
                }}>
                  <p style={{ margin: 0 }}><strong>Bevor Sie die Freitextfelder ausfüllen.</strong> Was Sie
                  unter „Treiber“ und „Unsicherheiten“ eintragen, wird für die Auswertung an einen
                  Modellanbieter in den USA übertragen. Geben Sie deshalb nichts ein, was vertraulich ist:
                  keine unveröffentlichten Vorhaben, keine Mandanten- oder Kundennamen, keine internen
                  Zahlen, keine Angaben über identifizierbare Personen.</p>
                </div>

                <h3>Verantwortlicher</h3>
                <p>Dr. Pantaleon Fassbender, DBA Twisters Management Consulting LLC, 16751 NE 5th Street,
                Williston, FL 32696, USA. Korrespondenz: c/o Boldenshäger Weg 19a, 18230 Biendorf,
                Deutschland. E-Mail: <a href="mailto:leo@twistersmanagementconsultingllc.com">leo@twistersmanagementconsultingllc.com</a>.
                Verantwortlicher im Sinne von Art. 4 Nr. 7 DSGVO; die DSGVO gilt über Art. 3 Abs. 2, für
                Abrufe aus dem EWR ist dies eine Verarbeitung außerhalb des EWR.</p>

                <h3>Was diese Seite technisch ist</h3>
                <p>Eine statische Anwendung mit einer einzigen Serverfunktion. Es gibt <strong>kein
                Benutzerkonto, keine Anmeldung, kein Kontaktformular und keinen Newsletter</strong>. Die
                Seite setzt <strong>keine Cookies</strong>, verwendet <strong>keine Reichweitenmessung</strong>,
                keinen Tag-Manager, keine Werbung und kein Session-Recording, und sie speichert nichts in
                Local Storage, Session Storage oder IndexedDB. Sie lädt auch nichts von fremden Servern —
                Schriften und Symbole liegen auf dieser Seite. Der Aufruf kontaktiert genau einen Host: den
                in Ihrer Adresszeile. Ein Neuladen verwirft alles Eingegebene, einschließlich einer noch
                nicht gesicherten Auswertung.</p>

                <h3>Hosting und Server-Logs</h3>
                <p>Gehostet wird bei Netlify, Inc., 512 2nd Street, Suite 200, San Francisco, CA 94107,
                USA. Wie jeder Webserver protokolliert dessen Infrastruktur die ausgelieferten Anfragen —
                IP-Adresse, Zeitpunkt, angeforderte Seite, Referrer, Browser und Betriebssystem. Das ist
                technisch unvermeidbar und die einzige laufende serverseitige Erhebung; sie dient Betrieb
                und Sicherheit und wird vom Anbieter nicht ausgewertet. Rechtsgrundlage: Art. 6 Abs. 1
                lit. f DSGVO. Für die Verarbeitung durch Netlify gelten deren
                Auftragsverarbeitungsbedingungen einschließlich der EU-Standardvertragsklauseln.</p>

                <h3>Was die KI-Auswertung überträgt</h3>
                <p>Solange Sie nichts auswerten lassen, verlässt nichts Ihr Gerät. Mit dem Start der
                Auswertung wird an die Serverfunktion und von dort an den Modellanbieter übertragen:</p>
                <ul>
                  <li>die gewählte <strong>Branche</strong>,</li>
                  <li>Ihre <strong>Freitexteingaben</strong> zu stabilen Treibern und zu kritischen
                  Unsicherheiten — vollständig und unverändert,</li>
                  <li>die Kennzahlen des vorangegangenen Simulationslaufs sowie die Zahl der Iterationen.</li>
                </ul>
                <p>Empfänger sind die <strong>Netlify, Inc.</strong> als Hoster und Betreiberin des AI
                Gateway und die <strong>Anthropic PBC</strong> als Anbieterin des Sprachmodells
                (<span style={{ fontFamily: 'monospace' }}>claude-sonnet-4-5</span>), beide in den USA. Die
                Antwort wird gestreamt und im Arbeitsspeicher Ihres Browsers zusammengesetzt.
                Rechtsgrundlage: Art. 6 Abs. 1 lit. b und lit. f DSGVO — die Erbringung der von Ihnen
                ausgelösten Auswertung.</p>
                <p><strong>Es wird nichts gespeichert.</strong> Die Function führt kein Log, keine
                Datenbank und keine Kopie; sie reicht den Text weiter, streamt die Antwort zurück und
                vergisst beides. Der Zugangsschlüssel liegt beim Gateway und erreicht Ihren Browser nie.</p>
                <p>Ob die Eingaben personenbezogen sind, entscheiden Sie: Die Felder sind für Branchen- und
                Trendbeschreibungen gedacht, nehmen aber jeden Text entgegen. Deshalb steht die Warnung
                oben, und deshalb wird hier <em>nicht</em> behauptet, es würden ausschließlich anonyme Daten
                übermittelt.</p>

                <h3>Was die Simulation ist – und was nicht</h3>
                <p>Der Schritt „Digital Twin Validierung“ erzeugt <strong>Zufallszahlen</strong>. Er liest
                weder die gewählte Branche noch Ihre Eingaben; die einzige Größe, die eingeht, ist die Zahl
                der Iterationen. Die angezeigten Werte — Best Case, Mittlerer Trend, Worst Case,
                Volatilität — sind daher <strong>keine Aussage über Ihre Branche</strong>, sondern die
                Kennzahlen einer Gleichverteilung. Sie liegen bei jedem Durchlauf nahe denselben Zahlen.</p>
                <p>Diese Werte gehen in den Auswertungsprompt ein. Das Sprachmodell behandelt sie
                anweisungsgemäß als Simulationsergebnis und baut darauf auf. Wo die Auswertung sich auf
                „die Simulation“, Bandbreiten oder Volatilität beruft, stützt sie sich mithin auf nichts.
                Was inhaltlich trägt, sind allein Ihre eigenen Angaben zu Branche, Treibern und
                Unsicherheiten.</p>

                <h3>Ihre Rechte</h3>
                <p>Sie haben das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung (Art. 16), Löschung
                (Art. 17), Einschränkung (Art. 18), Datenübertragbarkeit (Art. 20) und Widerspruch
                (Art. 21) sowie nach Art. 77 ein Beschwerderecht bei einer Aufsichtsbehörde. Anfragen an
                die oben genannte Adresse. Die Antwort fällt kurz aus, weil außer den Server-Logs nichts
                über Sie vorliegt — die Seite führt kein Verzeichnis dessen, was jemand eingegeben hat.</p>
                <p>Ein Vertreter in der Union nach Art. 27 DSGVO ist nicht benannt; der Anbieter stützt
                sich auf die Ausnahme des Art. 27 Abs. 2 lit. a.</p>

                <h3>Hinweis für Nutzerinnen und Nutzer aus Kalifornien</h3>
                <p>Nach dem California Online Privacy Protection Act (Cal. Bus. &amp; Prof. Code
                §§ 22575–22579): Erhoben werden Angaben zur Netzwerkaktivität in Gestalt der oben
                beschriebenen Server-Logs. Name, Anschrift, E-Mail-Adresse oder Telefonnummer werden nicht
                erhoben — die Seite besitzt kein Feld zu ihrer Eingabe. Die Freitexteingaben werden zur
                Durchführung der Auswertung an die genannten Empfänger übertragen und von dieser Seite
                nicht aufbewahrt. Ein Verkauf oder eine Weitergabe zu Marketingzwecken findet nicht statt.
                Benutzerkonten und gespeicherte Profile gibt es nicht. <strong>Do Not Track:</strong> Diese
                Seite verfolgt niemanden über die Zeit oder über fremde Websites hinweg und ändert ihr
                Verhalten bei einem Do-Not-Track-Signal deshalb nicht — es gibt kein Tracking, das
                abzuschalten wäre.</p>

                <p style={{ opacity: 0.75, fontSize: '0.9em', marginTop: '1.5rem' }}>
                Stand: 22. August 2026. Sollten diese Erklärung und das Verhalten der Seite jemals
                auseinandergehen, ist die Erklärung falsch und wird korrigiert — die Beschreibung folgt dem
                Code, nicht umgekehrt.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </footer>
  );
}
