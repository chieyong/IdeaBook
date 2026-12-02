/** Getoond zolang de Firebase-omgevingsvariabelen nog ontbreken. */
export default function InstellenPage() {
  return (
    <div className="midden">
      <div>
        <h1>Bijna klaar</h1>
        <p className="uitleg">
          Vonkenboek mist nog de verbinding met Firebase. Maak een <code>.env</code> aan (kopie van{' '}
          <code>.env.example</code>) met de gegevens uit <em>Project settings → Your apps</em>:
        </p>
        <pre className="veld" style={{ overflowX: 'auto', fontSize: '0.8rem' }}>
          <code>
            VITE_FIREBASE_API_KEY=…{'\n'}
            VITE_FIREBASE_AUTH_DOMAIN=…{'\n'}
            VITE_FIREBASE_PROJECT_ID=…{'\n'}
            VITE_FIREBASE_STORAGE_BUCKET=…{'\n'}
            VITE_FIREBASE_MESSAGING_SENDER_ID=…{'\n'}
            VITE_FIREBASE_APP_ID=…
          </code>
        </pre>
        <p className="uitleg">
          Op Netlify zet je dezelfde variabelen bij <em>Site configuration → Environment variables</em>.
          Zie de README voor de volledige stappen.
        </p>
      </div>
    </div>
  )
}
