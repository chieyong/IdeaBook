import { TYPES } from './constanten'
import { naarDatum } from './datum'
import { aankomst, straal, TAU, toeval, zaadVan } from './penseel'

/** Van idee naar plant: één blad per fragment, langer naarmate er meer in staat. */
export function maakPlant(idee) {
  return {
    idee,
    type: TYPES.some((t) => t.waarde === idee.type) ? idee.type : 'overig',
    status: idee.status,
    zaad: zaadVan(idee.id),
    bladen: idee.fragmenten.map((f) => {
      const tekens = (f.inhoud ?? f.link ?? '').length
      return 16 + 18 * Math.min(1, Math.sqrt(tekens / 280))
    }),
  }
}

/** Duwt overlappende vakken uit elkaar en trekt ze zacht naar hun eigen plek. */
function schik(vakken, b, h, rondes = 700) {
  for (let k = 0; k < rondes; k++) {
    const trek = 0.035 * (1 - k / rondes)
    for (const a of vakken) {
      if (a.vast) continue
      a.x += (a.doelX - a.x) * trek
      a.y += (a.doelY - a.y) * trek
    }
    for (let i = 0; i < vakken.length; i++)
      for (let j = i + 1; j < vakken.length; j++) {
        const p = vakken[i]
        const q = vakken[j]
        const dx = q.x - p.x
        const dy = q.y + q.zakt - p.y - p.zakt
        const teX = p.hb + q.hb - Math.abs(dx)
        const teY = p.hh + q.hh - Math.abs(dy)
        if (teX <= 0 || teY <= 0) continue
        const deel = p.vast || q.vast ? 1 : 0.5
        const as = teX < teY ? 'x' : 'y'
        const duw = as === 'x' ? (dx < 0 ? -1 : 1) * teX * deel : (dy < 0 ? -1 : 1) * teY * deel
        if (!p.vast) p[as] -= duw
        if (!q.vast) q[as] += duw
      }
    for (const a of vakken) {
      if (a.vast) continue
      a.x = Math.max(a.hb, Math.min(b - a.hb, a.x))
      a.y = Math.max(a.hh - a.zakt, Math.min(h - a.hh - a.zakt, a.y))
    }
  }
}

const NAAM_BREED = 104
const NAAM_HOOG = 26
const MAX_NAMEN = 20

/**
 * Het veld: alle planten rond één cirkel, elk type in zijn eigen richting.
 * Bij weinig planten staan de namen erbij; bij veel zie je alleen het geheel, en
 * brengt filteren op type de namen terug.
 */
export function legVeld(planten, b, vrijeHoogte) {
  const n = planten.length
  const metNaam = n <= MAX_NAMEN
  const h = Math.round(Math.max(420, vrijeHoogte, metNaam ? (n * 15500) / b : (n * 4500) / b + 70))
  const cel = Math.sqrt((b * h) / Math.max(n, 5))
  const schaal = Math.max(0.5, Math.min(1.2, cel / (metNaam ? 140 : 112)))
  const [cx, cy] = [b / 2, h / 2]
  const kern = b < 480 ? 34 : 42
  const r = toeval(77)

  const opType = TYPES.map((t) => planten.filter((p) => p.type === t.waarde)).filter((groep) => groep.length)
  const plekken = []
  let teller = 0
  for (const groep of opType) {
    const begin = teller
    const midden = -Math.PI * 0.95 + ((begin + groep.length / 2) / n) * TAU
    for (const plant of groep) {
      const hoek = -Math.PI * 0.95 + ((teller + 0.5) / n) * TAU
      // gulden snede: verspreidt de afstanden tot het midden zonder patroon
      const ver = Math.sqrt(0.2 + 0.8 * ((teller * 0.618034 + 0.35) % 1))
      const x = cx + Math.cos(hoek) * ver * b * 0.46
      const y = cy + Math.sin(hoek) * ver * h * 0.46
      const R = straal(plant) * schaal
      // De naam staat aan de buitenkant, weg van de stengel.
      const kant = y < cy ? -1 : 1
      plekken.push({
        plant, kant, x, y, doelX: x, doelY: y, R, richting: midden,
        hb: metNaam ? Math.max(R, NAAM_BREED / 2) + 4 : R + 3,
        hh: metNaam ? R + NAAM_HOOG / 2 + 5 : R + 3,
        zakt: metNaam ? kant * (NAAM_HOOG / 2 + 2) : 0,
      })
      teller++
    }
  }
  schik([...plekken, { vast: true, x: cx, y: cy, hb: kern + 10, hh: kern + 10, zakt: 0 }], b, h)

  for (const p of plekken) {
    const D = Math.hypot(p.x - cx, p.y - cy)
    const e = Math.atan2(p.y - cy, p.x - cx)
    // De stengel vertrekt met zijn soortgenoten mee, maar nooit van de achterkant.
    const verschil = opType.length > 1 ? Math.atan2(Math.sin(p.richting - e), Math.cos(p.richting - e)) : 0.6
    const m = e + Math.max(-0.9, Math.min(0.9, verschil))
    const v = [cx + Math.cos(m) * kern, cy + Math.sin(m) * kern]
    const zwaai = (r() - 0.5) * 30
    p.stengel = [
      v,
      [v[0] + Math.cos(m) * D * 0.3, v[1] + Math.sin(m) * D * 0.3],
      [p.x - Math.cos(e) * D * 0.3 - Math.sin(e) * zwaai, p.y - Math.sin(e) * D * 0.3 + Math.cos(e) * zwaai],
      [p.x, p.y],
    ]
    p.draai = aankomst(p.stengel)
    p.wacht = 0.25 + (D / Math.hypot(cx, cy)) * 1.1
    p.naam = metNaam ? { x: p.x, y: p.y + p.kant * (p.R + 5), kant: p.kant < 0 ? 'boven' : 'onder', breed: NAAM_BREED, hoog: NAAM_HOOG } : null
  }
  return { b, h, schaal, plekken, kern: { x: cx, y: cy, R: kern }, maanden: [], rank: null }
}

/** De tijdlijn: één rank van nieuw naar oud, met de naam naast elke plant. */
export function legTijdlijn(planten, b, taal) {
  const cx = b / 2
  const schaal = 0.62
  const nu = new Date()
  const metDatum = planten
    // Nog geen tijdstempel betekent net gevangen; die hoort bovenaan.
    .map((plant) => ({ plant, datum: naarDatum(plant.idee.createdAt) ?? nu }))
    .sort((p, q) => q.datum - p.datum)
  const maandnaam = new Intl.DateTimeFormat(taal === 'en' ? 'en-GB' : 'nl-NL', { month: 'short', year: 'numeric' })
  const rankX = (y) => cx + Math.sin(y / 90) * 6

  const maanden = []
  const plekken = []
  const onderkant = { '-1': 0, 1: 0 }
  let y = 16
  let vorige = null
  metDatum.forEach(({ plant, datum }, i) => {
    const maand = maandnaam.format(datum)
    if (maand !== vorige) {
      if (vorige) y += 40
      maanden.push({ tekst: maand, x: rankX(y), y })
      y += 26
      vorige = maand
    }
    const R = straal(plant) * schaal
    const kant = i % 2 ? 1 : -1
    // Op dezelfde kant nooit over de vorige heen; ertussen mag hij wel zakken.
    const py = Math.max(y + 24, onderkant[kant] + Math.max(R, 24))
    onderkant[kant] = py + Math.max(R, 24) + 6
    const bx = rankX(py - 20)
    const x = bx + kant * (R + 18)
    const stengel = [
      [bx, py - 20],
      [bx + kant * 7, py - 16],
      [x - kant * 14, py - 3],
      [x, py],
    ]
    const naamX = x + kant * (R + 7)
    plekken.push({
      plant, x, y: py, R, stengel,
      draai: aankomst(stengel),
      wacht: Math.min(1.2, 0.15 + py / 900),
      naam: { x: naamX, y: py, kant: kant < 0 ? 'links' : 'rechts', breed: (kant < 0 ? naamX : b - naamX) - 2 },
    })
    y = py + 18
  })
  const h = Math.max(y, onderkant[-1], onderkant[1]) + 24
  const rank = []
  for (let q = 4; q <= h - 16; q += 40) rank.push([rankX(q), q])
  return { b, h, schaal, plekken, kern: null, maanden, rank }
}
