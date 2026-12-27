import { useEffect, useState } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes, useParams } from 'react-router-dom'
import Balk from './components/Balk'
import DemoBalk from './components/DemoBalk'
import Leader from './components/Leader'
import TaalKnop from './components/TaalKnop'
import { AuthProvider, useAuth, wasEerderIngelogd } from './context/AuthContext'
import { IdeeenProvider } from './context/IdeeenContext'
import { TaalProvider, useTaal } from './context/TaalContext'
import { ThemaProvider } from './context/ThemaContext'
import { DEMO_VOORVOEGSEL } from './lib/demo'
import AccountPage from './pages/AccountPage'
import DetailPage from './pages/DetailPage'
import InstellenPage from './pages/InstellenPage'
import LijstPage from './pages/LijstPage'
import LoginPage from './pages/LoginPage'
import VangenPage from './pages/VangenPage'
import VeldPage from './pages/VeldPage'

/** Log je in terwijl er een demo-idee openstaat, dan bestaat dat daarna niet meer. */
function Detail({ demo }) {
  const { id } = useParams()
  if (!demo && id.startsWith(DEMO_VOORVOEGSEL)) return <Navigate to="/ideeen" replace />
  return <DetailPage />
}

function Binnenkant() {
  const { isGeconfigureerd, bezig, gebruiker, emailNodig } = useAuth()
  const { t } = useTaal()
  const [wilDemo, setWilDemo] = useState(() => !wasEerderIngelogd())
  const openLogin = () => setWilDemo(false)

  // Na uitloggen volgt het loginscherm, ook als je via de demo binnenkwam.
  useEffect(() => {
    if (gebruiker) setWilDemo(false)
  }, [gebruiker])

  if (!isGeconfigureerd) return <InstellenPage />
  if (bezig)
    return (
      <div className="midden">
        <p className="hint">{t('algemeen.geduld')}</p>
      </div>
    )

  const demo = !gebruiker
  if (demo && (!wilDemo || emailNodig)) return <LoginPage onDemo={() => setWilDemo(true)} />

  return (
    // De sleutel zorgt dat schermen bij in- en uitloggen helemaal opnieuw beginnen.
    <IdeeenProvider key={gebruiker?.uid ?? 'demo'} demo={demo}>
      <BrowserRouter>
        <div className="app">
          <header className="merkbalk">
            <span className="merk">
              SparkBook<span className="merk-punt">.</span>
            </span>
            <TaalKnop />
          </header>
          {demo && <DemoBalk onInloggen={openLogin} />}

          <main className="inhoud">
            <Routes>
              <Route path="/" element={<VangenPage />} />
              <Route path="/ideeen" element={<LijstPage />} />
              <Route path="/veld" element={<VeldPage />} />
              <Route path="/idee/:id" element={<Detail demo={demo} />} />
              <Route path="/account" element={<AccountPage onInloggen={openLogin} />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>

            <div className="voetregel">
              <Link className="knop-kaal" to="/account">
                {t('account.account')}
              </Link>
            </div>
          </main>

          <Balk />
        </div>
      </BrowserRouter>
    </IdeeenProvider>
  )
}

export default function App() {
  return (
    <ThemaProvider>
      <TaalProvider>
        <AuthProvider>
          <Leader />
          <Binnenkant />
        </AuthProvider>
      </TaalProvider>
    </ThemaProvider>
  )
}
