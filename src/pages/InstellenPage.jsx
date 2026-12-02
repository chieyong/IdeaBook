import TaalKnop from '../components/TaalKnop'
import { useTaal } from '../context/TaalContext'

/** Getoond zolang de Supabase-omgevingsvariabelen nog ontbreken. */
export default function InstellenPage() {
  const { t } = useTaal()

  return (
    <div className="midden">
      <div className="paneel">
        <h1 className="hero-titel">
          <span>{t('instellen.kop1')}</span>
          <span className="vaag">{t('instellen.kop2')}</span>
        </h1>
        <p className="uitleg" style={{ marginTop: '0.75rem' }}>
          {t('instellen.uitleg')}
        </p>
        <pre className="veld" style={{ overflowX: 'auto', fontSize: '0.7rem' }}>
          <code>
            VITE_FIREBASE_API_KEY=…{'\n'}
            VITE_FIREBASE_AUTH_DOMAIN=…{'\n'}
            VITE_FIREBASE_PROJECT_ID=…{'\n'}
            VITE_FIREBASE_STORAGE_BUCKET=…{'\n'}
            VITE_FIREBASE_MESSAGING_SENDER_ID=…{'\n'}
            VITE_FIREBASE_APP_ID=…
          </code>
        </pre>
        <p className="uitleg">{t('instellen.netlify')}</p>

        <div className="paneel-voet">
          <TaalKnop />
        </div>
      </div>
    </div>
  )
}
