import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useIdeeen } from '../context/IdeeenContext'
import { useTaal } from '../context/TaalContext'
import { useThema } from '../context/ThemaContext'
import { TYPES } from '../lib/constanten'
import { korteDatum } from '../lib/datum'
import { cirkel, plantOpCanvas, streek, tekenStengel, toeval, zetOp } from '../lib/penseel'
import { legTijdlijn, legVeld, maakPlant } from '../lib/veld'

/** De inktkleuren van het huidige thema, als 'r,g,b' voor het penseel. */
function leesKleuren() {
  const stijl = getComputedStyle(document.documentElement)
  const rgb = (naam) => {
    const hex = stijl.getPropertyValue(naam).trim().slice(1)
    return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',')
  }
  return { inkt: rgb('--inkt'), vonk: rgb('--vonk') }
}

function useKleuren() {
  const { thema } = useThema()
  const [kleuren, setKleuren] = useState(leesKleuren)
  useEffect(() => {
    const lees = () => setKleuren(leesKleuren())
    lees()
    const donker = window.matchMedia('(prefers-color-scheme: dark)')
    donker.addEventListener('change', lees)
    return () => donker.removeEventListener('change', lees)
  }, [thema])
  return kleuren
}

/** Eén plant op zijn eigen canvas; met `vak` past hij precies in dat vierkant. */
function Plant({ plant, kleuren, schaal, draai = -Math.PI / 2, vak }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const maat = plantOpCanvas(ref.current, plant, kleuren, schaal, draai)
    if (vak) ref.current.style.width = ref.current.style.height = `${Math.min(vak, maat)}px`
  }, [plant, kleuren, schaal, draai, vak])
  return <canvas ref={ref} aria-hidden="true" />
}

/** Alles achter de planten: de stengels, de rank en de cirkel in het midden. */
function Ondergrond({ tekening, kleuren }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const { b, h, plekken, kern, rank } = tekening
    const c = zetOp(ref.current, b, h)
    for (const p of plekken) tekenStengel(c, p.stengel, p.plant.zaad, kleuren.inkt, 0.3)
    // Stengels van anderen lopen achter een plant langs, niet erdoorheen.
    c.globalCompositeOperation = 'destination-out'
    for (const p of plekken) {
      const vlak = c.createRadialGradient(p.x, p.y, p.R * 0.7, p.x, p.y, p.R + 3)
      vlak.addColorStop(0, '#000')
      vlak.addColorStop(1, '#0000')
      c.fillStyle = vlak
      c.fillRect(p.x - p.R - 3, p.y - p.R - 3, 2 * p.R + 6, 2 * p.R + 6)
      if (p.naam?.hoog) {
        const boven = p.naam.kant === 'boven' ? p.naam.y - p.naam.hoog : p.naam.y
        c.shadowColor = c.fillStyle = '#000'
        c.shadowBlur = 12
        c.fillRect(p.naam.x - p.naam.breed / 2, boven, p.naam.breed, p.naam.hoog + 2)
        c.shadowBlur = 0
      }
    }
    c.globalCompositeOperation = 'source-over'
    for (const p of plekken) {
      c.save()
      c.beginPath()
      c.arc(p.x, p.y, p.R + 2, 0, Math.PI * 2)
      c.clip()
      tekenStengel(c, p.stengel, p.plant.zaad, kleuren.inkt, 0.3)
      c.restore()
    }
    const r = toeval(12)
    if (kern) cirkel(c, kern.x, kern.y, kern.R, kern.R * 0.12, r, { kleur: kleuren.inkt, inkt: 0.95, droog: 0.85 })
    if (rank)
      for (let i = 0; i < rank.length - 1; i += 8)
        streek(c, rank.slice(i, i + 9), () => 1.7, r, { kleur: kleuren.inkt, inkt: 0.55, droog: 0.5 })
  }, [tekening, kleuren])

  const stijl = tekening.kern && { '--cx': `${tekening.kern.x}px`, '--cy': `${tekening.kern.y}px` }
  return <canvas ref={ref} className={`veld-grond ${tekening.kern ? 'groei-rond' : 'groei-neer'}`} style={stijl} aria-hidden="true" />
}

const VOORBEELD = { type: 'app', status: 'geen', zaad: 4, bladen: [] }
const UITLEG = [
  ['knop', VOORBEELD],
  ['blad', { ...VOORBEELD, bladen: [24, 30, 22, 32, 27] }],
  ['vonk', { ...VOORBEELD, status: 'vonk', bladen: [26, 26, 26, 26, 26] }],
  ['verkennen', { ...VOORBEELD, status: 'verkennen', bladen: [26, 26, 26, 26, 26] }],
  ['geparkeerd', { ...VOORBEELD, status: 'geparkeerd', bladen: [26, 26, 26, 26, 26] }],
  ['gedaan', { ...VOORBEELD, status: 'gedaan', bladen: [26, 26, 26, 26, 26] }],
]
const SOORTEN = Object.fromEntries(
  TYPES.map(({ waarde }) => [waarde, { type: waarde, status: 'geen', zaad: 9, bladen: [30, 30, 30, 30, 30] }]),
)

export default function VeldPage() {
  const { t, taal } = useTaal()
  const { haalVeld } = useIdeeen()
  const kleuren = useKleuren()
  // In het adres, zodat je na het openen van een idee hier weer uitkomt.
  const [zoek, setZoek] = useSearchParams()
  const tijdlijn = zoek.get('als') === 'tijdlijn'
  const type = TYPES.some((s) => s.waarde === zoek.get('type')) ? zoek.get('type') : null

  const [ideeen, setIdeeen] = useState(null)
  const [fout, setFout] = useState(null)
  const [openId, setOpenId] = useState(null)
  const [maat, setMaat] = useState(null)
  const doek = useRef(null)

  useEffect(() => {
    let actief = true
    haalVeld()
      .then((rijen) => actief && setIdeeen(rijen))
      .catch((error) => actief && setFout(error.message))
    return () => {
      actief = false
    }
  }, [haalVeld])

  useLayoutEffect(() => {
    // Alleen op de breedte letten: op een telefoon verandert de hoogte al als
    // de adresbalk wegschuift, en dan zou het veld onder je vinger verspringen.
    const meet = () => {
      const b = doek.current.clientWidth
      const boven = doek.current.getBoundingClientRect().top + window.scrollY
      setMaat((oud) => (oud?.b === b ? oud : { b, vrij: window.innerHeight - boven - 90 }))
    }
    meet()
    const waarnemer = new ResizeObserver(meet)
    waarnemer.observe(doek.current)
    return () => waarnemer.disconnect()
  }, [])

  const planten = useMemo(() => ideeen?.map(maakPlant) ?? [], [ideeen])
  const zichtbaar = useMemo(() => planten.filter((p) => !type || p.type === type), [planten, type])
  const tekening = useMemo(() => {
    if (!maat || !zichtbaar.length) return null
    return tijdlijn ? legTijdlijn(zichtbaar, maat.b, taal) : legVeld(zichtbaar, maat.b, maat.vrij)
  }, [zichtbaar, maat, tijdlijn, taal])

  const open = zichtbaar.find((p) => p.idee.id === openId)
  const laatste = open?.idee.fragmenten.at(-1)

  useEffect(() => {
    if (!openId) return undefined
    const toets = (e) => e.key === 'Escape' && setOpenId(null)
    window.addEventListener('keydown', toets)
    return () => window.removeEventListener('keydown', toets)
  }, [openId])

  function kies(naam, waarde) {
    setOpenId(null)
    const nieuw = new URLSearchParams(zoek)
    if (waarde) nieuw.set(naam, waarde)
    else nieuw.delete(naam)
    setZoek(nieuw, { replace: true })
  }

  return (
    <>
      <h1 className="alleen-voorlezen">{t('nav.veld')}</h1>

      <div className="veld-knoppen">
        <div className="chips" role="group" aria-label={t('weergave.kop')}>
          <button className="chip" aria-pressed={!tijdlijn} onClick={() => kies('als', null)}>
            {t('veld.veld')}
          </button>
          <button className="chip" aria-pressed={tijdlijn} onClick={() => kies('als', 'tijdlijn')}>
            {t('veld.tijdlijn')}
          </button>
        </div>
        <div className="veld-soorten" role="group" aria-label={t('filter.type')}>
          {TYPES.map(({ waarde }) => {
            const aantal = planten.filter((p) => p.type === waarde).length
            return (
              <button
                key={waarde}
                aria-pressed={type === waarde}
                disabled={!aantal}
                onClick={() => kies('type', type === waarde ? null : waarde)}
              >
                <Plant plant={SOORTEN[waarde]} kleuren={kleuren} schaal={0.36} />
                <span>{t(`type.${waarde}`)}</span>
                <span className="veld-aantal">{aantal}</span>
              </button>
            )
          })}
        </div>
      </div>

      {fout && <p className="fout">{fout}</p>}
      {!ideeen && !fout && <p className="hint">{t('algemeen.laden')}</p>}
      {ideeen && !zichtbaar.length && <p className="leeg">{t('vangen.leeg')}</p>}

      <div
        className="veld-doek"
        ref={doek}
        style={{ height: tekening?.h ?? 0 }}
        onClick={(e) => !e.target.closest('.veld-plant') && setOpenId(null)}
      >
        {tekening && (
          // De sleutel laat de tekening opnieuw groeien bij een andere keuze.
          <div key={`${tijdlijn}-${type}`}>
            <Ondergrond tekening={tekening} kleuren={kleuren} />
            {tekening.kern && (
              <span className="veld-totaal" style={{ left: tekening.kern.x, top: tekening.kern.y }}>
                {zichtbaar.length}
              </span>
            )}
            {tekening.maanden.map((m) => (
              <span key={m.tekst} className="veld-maand" style={{ left: m.x, top: m.y }}>
                {m.tekst}
              </span>
            ))}
            {tekening.plekken.map((p) => {
              const { idee } = p.plant
              const raak = Math.max(p.R, 17)
              return (
                <button
                  key={idee.id}
                  className="veld-plant"
                  style={{ left: p.x, top: p.y, '--raak': `${raak}px`, '--wacht': `${p.wacht}s` }}
                  aria-label={`${idee.titel}, ${t(`type.${p.plant.type}`)}, ${t(`status.${idee.status}`)}`}
                  aria-expanded={openId === idee.id}
                  onClick={() => setOpenId(openId === idee.id ? null : idee.id)}
                >
                  <Plant plant={p.plant} kleuren={kleuren} schaal={tekening.schaal} draai={p.draai} />
                  {p.naam && (
                    <span
                      className={`veld-naam veld-naam-${p.naam.kant}`}
                      style={{ left: raak + p.naam.x - p.x, top: raak + p.naam.y - p.y, width: p.naam.breed }}
                    >
                      <span>{idee.titel}</span>
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        )}
      </div>

      {tekening && (
        <section className="sectie">
          <div className="sectie-kop">
            <h2>{t('veld.uitleg')}</h2>
          </div>
          <ul className="veld-uitleg">
            {UITLEG.map(([sleutel, plant]) => (
              <li key={sleutel}>
                <Plant plant={plant} kleuren={kleuren} schaal={0.5} vak={46} />
                <span>{t(`veld.uitleg.${sleutel}`)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {open && (
        <aside className="veld-kaart" aria-live="polite">
          <Plant key={openId} plant={open} kleuren={kleuren} schaal={0.9} vak={64} />
          <div>
            <h2>{open.idee.titel}</h2>
            <p className="idee-meta">
              <span>{t(`type.${open.type}`)}</span>
              <span aria-hidden="true">/</span>
              <span>{t(`status.${open.idee.status}`)}</span>
              <span aria-hidden="true">/</span>
              <span>{korteDatum(open.idee.createdAt, taal)}</span>
            </p>
            {laatste && <p className="veld-kaart-tekst">{laatste.inhoud ?? laatste.link}</p>}
            <Link className="knop-kaal" to={`/idee/${open.idee.id}`} state={{ veld: `?${zoek}` }}>
              {t('veld.open')}
            </Link>
          </div>
          <button className="veld-sluit" aria-label={t('veld.sluit')} onClick={() => setOpenId(null)}>
            ×
          </button>
        </aside>
      )}
    </>
  )
}
