import { useState } from 'react'
import TaalKnop from '../components/TaalKnop'
import { useAuth } from '../context/AuthContext'
import { useTaal } from '../context/TaalContext'

function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  )
}

export default function LoginPage({ onDemo }) {
  const { stuurMagicLink, logInMetGoogle, emailNodig, bevestigEmailVoorLink, linkFout } = useAuth()
  const { t } = useTaal()
  const [email, setEmail] = useState('')
  const [bezig, setBezig] = useState(false)
  const [melding, setMelding] = useState(null)
  const [fout, setFout] = useState(null)

  async function versturen(event) {
    event.preventDefault()
    const adres = email.trim()
    if (!adres) {
      setMelding(null)
      setFout(t('login.vulEmail'))
      return
    }
    setBezig(true)
    setFout(null)
    setMelding(null)
    try {
      if (emailNodig) {
        // De link is op een ander apparaat geopend dan waar hij is aangevraagd.
        await bevestigEmailVoorLink(adres)
      } else {
        await stuurMagicLink(adres)
        setMelding(t('login.linkVerstuurd'))
      }
    } catch (error) {
      setFout(error.message)
    } finally {
      setBezig(false)
    }
  }

  async function metGoogle() {
    setFout(null)
    setMelding(null)
    try {
      await logInMetGoogle()
    } catch (error) {
      // Zelf het venster sluiten is geen fout.
      if (['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(error.code)) return
      setFout(error.code === 'auth/popup-blocked' ? t('login.popupGeblokkeerd') : error.message)
    }
  }

  return (
    <div className="midden">
      <div className="paneel">
        <h1 className="hero-titel">
          <span>Spark</span>
          <span className="vaag">Book</span>
        </h1>
        <p className="uitleg" style={{ marginTop: '0.75rem' }}>
          {t('login.tagline')}
        </p>

        {emailNodig && <p className="melding">{t('login.bevestigEmail')}</p>}

        {!emailNodig && (
          <>
            <button className="knop knop-google" type="button" onClick={metGoogle}>
              <GoogleLogo />
              {t('login.google')}
            </button>
            <p className="of">{t('login.of')}</p>
          </>
        )}

        <form onSubmit={versturen} style={{ marginTop: emailNodig ? '1.75rem' : 0 }}>
          <div className="veldgroep">
            <label className="stempel" htmlFor="email">
              {t('login.email')}
            </label>
            <input
              className="veld"
              id="email"
              name="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <button
            className="knop"
            type="submit"
            disabled={bezig}
            style={{ marginTop: '0.9rem', width: '100%' }}
          >
            {bezig ? t('login.bezig') : emailNodig ? t('login.bevestigKnop') : t('login.link')}
          </button>
        </form>

        <p className="hint" style={{ marginTop: '0.75rem' }}>
          {t('login.geenWachtwoord')}
        </p>

        {melding && <p className="melding">{melding}</p>}
        {(fout || linkFout) && <p className="fout">{fout ?? linkFout}</p>}

        <div className="paneel-voet">
          {/* Halverwege een inloglink hoort de demo niet in de weg te staan. */}
          {!emailNodig && (
            <button className="knop-kaal" type="button" onClick={onDemo}>
              {t('login.demo')}
            </button>
          )}
          <TaalKnop />
        </div>
      </div>
    </div>
  )
}
