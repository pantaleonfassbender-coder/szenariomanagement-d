import { useState } from 'react';

/*
 * Impressum und Datenschutzerklaerung.
 *
 * Beide Texte sind gegen den Code geprueft: Was als Empfaenger, Modell und
 * uebertragener Inhalt genannt wird, steht so in evaluateScenario.js und in
 * briefing() in scenario.js. Eine falsche Angabe zum Empfaenger von Daten ist
 * genau der Punkt, an dem eine Datenschutzerklaerung schadet statt zu
 * schuetzen — wer hier etwas aendert, aendert bitte beides zusammen.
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
        &copy; 2026 Dr. Pantaleon Fassbender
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
                16751 NE 5th Street<br />
                Williston, FL 32696<br />
                Vereinigte Staaten von Amerika</p>

                <p><strong>Korrespondenzanschrift</strong><br />
                Dr. Pantaleon Fassbender<br />
                c/o Boldenshäger Weg 19a<br />
                18230 Biendorf, Deutschland</p>

                <p><strong>Kontakt</strong><br />
                Telefon: +1 941 248 7144<br />
                E-Mail: <a href="mailto:pantaleonfassbender@gmail.com">pantaleonfassbender@gmail.com</a></p>

                <p>Verantwortlich für den Inhalt: Dr. Pantaleon Fassbender, Anschrift wie oben. Dies ist
                ein privates Projekt einer natürlichen Person; es steht kein Unternehmen dahinter, und die
                Seite enthält weder Werbung noch Sponsoring.</p>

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
                ausdrücklich nicht, steht in der Datenschutzerklärung unter „Was das Verfahren leistet – und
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
                <p>Dr. Pantaleon Fassbender, 16751 NE 5th Street, Williston, FL 32696, USA.
                Korrespondenz: c/o Boldenshäger Weg 19a, 18230 Biendorf, Deutschland.
                E-Mail: <a href="mailto:pantaleonfassbender@gmail.com">pantaleonfassbender@gmail.com</a>.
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
                <p>Solange Sie nichts auswerten lassen, verlässt nichts Ihr Gerät. Es gibt zwei
                Momente, in denen etwas übertragen wird, und beide lösen Sie selbst aus.</p>
                <p>Beim <strong>Vorschlagen von Schlüsselfaktoren</strong> gehen die gewählte
                <strong> Branche</strong> und der <strong>Zeithorizont</strong> hinaus, sonst nichts.</p>
                <p>Beim <strong>Ausformulieren der Szenarien</strong> gehen hinaus:</p>
                <ul>
                  <li>Branche und Zeithorizont,</li>
                  <li>die <strong>Namen der Faktoren</strong>, die Sie als Achsen gewählt haben, samt der
                  <strong> Pole</strong>, die Sie ihnen gegeben haben — Freitext, vollständig und
                  unverändert,</li>
                  <li>die Namen der übrigen Faktoren, aufgeteilt in stabile Trends und zu Beobachtendes.</li>
                </ul>
                <p>Was hinausgeht, ist im Quelltext an einer Stelle nachlesbar: die Funktion
                <span style={{ fontFamily: 'monospace' }}>briefing()</span> in
                <span style={{ fontFamily: 'monospace' }}> src/scenario.js</span> baut dieses Paket, und
                nur dieses wird gesendet. Ihre erläuternden Notizen zu einzelnen Faktoren und Ihre
                Zahlenbewertungen bleiben auf dem Gerät; übertragen wird allein, was aus ihnen folgt.</p>
                <p>Empfänger sind die <strong>Netlify, Inc.</strong> als Hoster und Betreiberin des AI
                Gateway und die <strong>Anthropic PBC</strong> als Anbieterin des Sprachmodells
                (<span style={{ fontFamily: 'monospace' }}>claude-sonnet-5-5</span>). Ist Anthropic gestört,
                geht dieselbe Anfrage ersatzweise an die <strong>Google LLC</strong>
                (<span style={{ fontFamily: 'monospace' }}>gemini-3.8-flash</span>). Alle sitzen in den USA. Die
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

                <h3>Was das Verfahren leistet – und was nicht</h3>
                <p>Die Seite führt durch die klassische Szenariotechnik: Schlüsselfaktoren benennen, jeden
                nach Einfluss und Ungewissheit einschätzen, aus den beiden kritischsten Ungewissheiten ein
                Szenariokreuz aufspannen und dessen vier Felder ausformulieren. Der Schritt vom
                Kreuz zu den vier Zukünften ist der einzige, an dem ein Sprachmodell beteiligt ist.</p>
                <p><strong>Es wird nichts gerechnet, was nicht aus Ihren Eingaben folgt.</strong> Die
                Rangfolge der Faktoren ist das Produkt der beiden Skalenwerte, die Achsen sind die zwei
                höchsten Werte, die vier Felder sind deren Kombinationen. Gleiche Eingabe, gleiches Kreuz —
                es gibt keinen Zufall und keine Kennzahl, die von nirgendwo stammt.</p>
                <p>Damit ist auch gesagt, was das Ergebnis <em>nicht</em> ist: keine Prognose. Szenarien
                haben keine Eintrittswahrscheinlichkeiten; die vier Felder sind gleichrangig, und der
                Ertrag des Verfahrens liegt nicht in einer Vorhersage, sondern in dem, was in allen vier
                Zukünften trägt. Die Ausformulierung stammt von einem Sprachmodell, ist gegen keine Daten
                geprüft und kann falsch sein. Die Einschätzung der Faktoren — der eigentliche Gehalt —
                stammt von Ihnen; das Modell schlägt Faktoren vor, bewertet sie aber nicht.</p>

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
