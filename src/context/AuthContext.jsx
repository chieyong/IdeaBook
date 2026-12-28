import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import {
  GoogleAuthProvider,
  isSignInWithEmailLink,
  onAuthStateChanged,
  sendSignInLinkToEmail,
  signInWithEmailLink,
  signInWithPopup,
  signOut,
} from 'firebase/auth'
import { auth, isGeconfigureerd } from '../lib/firebase'

const AuthContext = createContext(null)

// Firebase stuurt je terug met de inloglink in de URL, maar niet met je
// e-mailadres erin. Dat bewaren we zelf even, zodat inloggen op hetzelfde
// apparaat zonder extra vragen doorloopt.
const EMAIL_SLEUTEL = 'sparkbook:inlog-email'

function onthoudEmail(email) {
  try {
    window.localStorage.setItem(EMAIL_SLEUTEL, email)
  } catch {
    // Privemodus of geblokkeerde opslag: dan vragen we het adres straks opnieuw.
  }
}

// Wie hier eerder inlogde heeft echte ideeën. Verloopt die sessie, dan hoort het
// loginscherm te verschijnen en niet de demo, want daar wordt niets bewaard.
const EERDER_SLEUTEL = 'sparkbook:eerder-ingelogd'

export function wasEerderIngelogd() {
  try {
    return window.localStorage.getItem(EERDER_SLEUTEL) === '1'
  } catch {
    return false
  }
}

function onthoudIngelogd() {
  try {
    window.localStorage.setItem(EERDER_SLEUTEL, '1')
  } catch {
    // Privemodus of geblokkeerde opslag: dan begint een volgend bezoek in de demo.
  }
}

function neemEmail() {
  try {
    return window.localStorage.getItem(EMAIL_SLEUTEL)
  } finally {
    try {
      window.localStorage.removeItem(EMAIL_SLEUTEL)
    } catch {
      // niets te doen
    }
  }
}

export function AuthProvider({ children }) {
  const [gebruiker, setGebruiker] = useState(null)
  const [bezig, setBezig] = useState(isGeconfigureerd)
  const [linkFout, setLinkFout] = useState(null)
  const [emailNodig, setEmailNodig] = useState(false)
  // Staat los van `bezig`: anders laat onAuthStateChanged (die met null begint)
  // de loginpagina even oplichten terwijl we de link nog afhandelen.
  const [voltooitLink, setVoltooitLink] = useState(
    isGeconfigureerd && isSignInWithEmailLink(auth, window.location.href),
  )

  useEffect(() => {
    if (!isGeconfigureerd) return
    return onAuthStateChanged(auth, (nieuweGebruiker) => {
      if (nieuweGebruiker) onthoudIngelogd()
      setGebruiker(nieuweGebruiker)
      setBezig(false)
    })
  }, [])

  async function voltooiInlog(email) {
    setVoltooitLink(true)
    try {
      await signInWithEmailLink(auth, email, window.location.href)
      setEmailNodig(false)
      setLinkFout(null)
      // De link bevat eenmalige gegevens; haal ze uit de adresbalk.
      window.history.replaceState({}, document.title, window.location.pathname)
    } catch (fout) {
      setLinkFout(fout.message)
      setEmailNodig(true)
    } finally {
      setVoltooitLink(false)
    }
  }

  // Terugkomen via de inloglink in de mail.
  useEffect(() => {
    if (!isGeconfigureerd || !isSignInWithEmailLink(auth, window.location.href)) return
    const email = neemEmail()
    if (!email) {
      setEmailNodig(true)
      setVoltooitLink(false)
      return
    }
    voltooiInlog(email)
  }, [])

  const waarde = useMemo(
    () => ({
      gebruiker,
      userId: gebruiker?.uid ?? null,
      bezig: bezig || voltooitLink,
      isGeconfigureerd,
      linkFout,
      emailNodig,
      async stuurMagicLink(email) {
        onthoudEmail(email)
        await sendSignInLinkToEmail(auth, email, {
          url: window.location.origin,
          handleCodeInApp: true,
        })
      },
      bevestigEmailVoorLink: voltooiInlog,
      // Zelfde e-mailadres als de inloglink betekent hetzelfde account: Firebase
      // koppelt ze zelf, dus de ideeën blijven staan. Een pop-up en geen redirect,
      // want authDomain is een ander domein en dan verliezen browsers de sessie.
      async logInMetGoogle() {
        const provider = new GoogleAuthProvider()
        // Altijd laten kiezen: met een ander adres kom je in een leeg account.
        provider.setCustomParameters({ prompt: 'select_account' })
        await signInWithPopup(auth, provider)
      },
      logUit: () => signOut(auth),
    }),
    [gebruiker, bezig, voltooitLink, linkFout, emailNodig],
  )

  return <AuthContext.Provider value={waarde}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth moet binnen een AuthProvider gebruikt worden')
  return context
}
