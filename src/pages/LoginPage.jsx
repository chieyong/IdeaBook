import { useState } from 'react'
import TaalKnop from '../components/TaalKnop'
import { useAuth } from '../context/AuthContext'
import { useTaal } from '../context/TaalContext'

export default function LoginPage({ onDemo }) {
  const { stuurMagicLink, emailNodig, bevestigEmailVoorLink, linkFout } = useAuth()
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

        <form onSubmit={versturen} style={{ marginTop: '1.75rem' }}>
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
