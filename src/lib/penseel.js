/**
 * Het penseel, overgenomen uit Kizashi: inktstreken, knoppen en bloemen op een
 * canvas. Hier staat alleen hoe iets getekend wordt; veld.js bepaalt waar, en
 * VeldPage wat. Kleuren zijn 'r,g,b', zodat elke streek zijn eigen dekking kan
 * krijgen en de tekening het lichte of donkere thema volgt.
 */
export const TAU = Math.PI * 2

/** Vaste toevalsreeks: hetzelfde idee ziet er elke keer hetzelfde uit. */
export const toeval = (zaad) => () => {
  zaad = (zaad + 0x6d2b79f5) | 0
  let t = Math.imul(zaad ^ (zaad >>> 15), 1 | zaad)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

export const zaadVan = (tekst) => {
  let h = 7
  for (const teken of tekst) h = (Math.imul(h, 31) + teken.codePointAt(0)) | 0
  return h
}

// Telefoons weigeren te grote canvassen; een lange tijdlijn wordt dan iets grover.
const MAX_PIXELS = 12e6

/** Maakt een canvas scherp op maat en geeft de tekencontext terug. */
export function zetOp(canvas, b, h) {
  const schaal = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(MAX_PIXELS / (b * h)))
  canvas.width = Math.ceil(b * schaal)
  canvas.height = Math.ceil(h * schaal)
  canvas.style.width = `${b}px`
  canvas.style.height = `${h}px`
  const c = canvas.getContext('2d')
  c.scale(schaal, schaal)
  return c
}

/** Vloeiende lijn (Catmull-Rom) door de punten, in n stukjes. */
function vloeiend(punten, n) {
  const m = punten.length - 1
  const op = (i) => punten[Math.max(0, Math.min(m, i))]
  return Array.from({ length: n + 1 }, (_, j) => {
    const q = (j / n) * m
    const i = Math.min(m - 1, Math.floor(q))
    const t = q - i
    const [a, b, c, d] = [op(i - 1), op(i), op(i + 1), op(i + 2)]
    return [0, 1].map(
      (k) =>
        0.5 *
        (2 * b[k] +
          (c[k] - a[k]) * t +
          (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
          (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t),
    )
  })
}

/**
 * Eén penseelstreek: een natte onderlaag plus losse haren die onderweg
 * droogvallen. `breedte(t)` geeft de halve breedte langs de streek (t = 0..1).
 */
export function streek(c, punten, breedte, r, { kleur, inkt = 0.9, droog = 0.3, nat = true }) {
  let lengte = 0
  for (let i = 1; i < punten.length; i++)
    lengte += Math.hypot(punten[i][0] - punten[i - 1][0], punten[i][1] - punten[i - 1][1])
  const M = Math.max(20, Math.min(130, Math.round(lengte / 3.2)))
  const q = vloeiend(punten, M)
  const W = q.map((_, i) => Math.max(0.25, breedte(i / M)))
  const dwars = q.map((_, i) => {
    const a = q[Math.max(0, i - 1)]
    const b = q[Math.min(M, i + 1)]
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d]
  })
  const breedst = Math.max(...W)
  c.lineCap = c.lineJoin = 'round'

  if (nat) {
    for (const [k, a] of [[1.3, 0.07], [1.08, 0.13], [0.9, 0.24 * (1 - droog * 0.7)]]) {
      c.fillStyle = `rgba(${kleur},${a * inkt})`
      c.beginPath()
      for (let i = 0; i <= M; i++) c.lineTo(q[i][0] + dwars[i][0] * W[i] * k, q[i][1] + dwars[i][1] * W[i] * k)
      for (let i = M; i >= 0; i--) c.lineTo(q[i][0] - dwars[i][0] * W[i] * k, q[i][1] - dwars[i][1] * W[i] * k)
      c.fill()
    }
  }

  const haren = Math.max(3, Math.round(breedst * 2.1))
  if (breedst > 1.6) c.lineCap = 'butt'
  for (let h = 0; h < haren; h++) {
    const u = ((h / (haren - 1)) * 2 - 1) * 0.97 + (r() - 0.5) * 0.1
    const voorraad = 0.62 + r() * 0.5
    const fase = r() * TAU
    const ritme = 5 + r() * 9
    const kracht = inkt * (0.62 + 0.36 * r() + 0.16 * Math.abs(u))
    for (let i = 0; i < M; ) {
      const j = Math.min(M, i + 2 + Math.floor(r() * 3))
      const t = i / M
      const golf = Math.sin(fase + t * ritme) * 0.5 + 0.5
      if (t * droog * 1.5 * (0.35 + 0.65 * golf) < voorraad * 0.62) {
        c.strokeStyle = `rgba(${kleur},${Math.min(1, kracht * (1 - 0.38 * droog * t))})`
        c.lineWidth = Math.max(0.45, ((W[i] * 2) / haren) * 1.35)
        c.beginPath()
        for (let k = i; k <= j; k++) c.lineTo(q[k][0] + dwars[k][0] * W[k] * u, q[k][1] + dwars[k][1] * W[k] * u)
        c.stroke()
      }
      i = j
    }
  }
}

/** Een cirkel in één beweging, die net niet sluit. */
export function cirkel(c, x, y, R, w, r, stijl) {
  const begin = r() * TAU
  const punten = Array.from({ length: 23 }, (_, i) => {
    const t = begin + (i / 22) * TAU * 0.95
    const q = R * (1 + (i / 22 - 0.5) * 0.05 + Math.sin(i * 0.9) * 0.006)
    return [x + Math.cos(t) * q, y + Math.sin(t) * q]
  })
  const druk = (t) => w * (0.55 + 0.75 * Math.sin(Math.PI * Math.min(1, t * 1.5 + 0.15)) * (1 - t * 0.45))
  streek(c, punten, druk, r, stijl)
}

function stip(c, R, r, { kleur, inkt }) {
  for (const [k, a] of [[1.25, 0.12], [1, 0.75], [0.72, 0.6]]) {
    c.fillStyle = `rgba(${kleur},${a * inkt})`
    c.beginPath()
    const h = r() * TAU
    for (let i = 0; i < 9; i++) {
      const t = h + (i / 9) * TAU
      c.lineTo(Math.cos(t) * R * k * (0.9 + r() * 0.2), Math.sin(t) * R * k * (0.9 + r() * 0.2))
    }
    c.fill()
  }
}

// ---- de planten: elk type idee heeft zijn eigen blad
function blad(c, type, hoek, r0, L, ruimte, r, stijl) {
  const ca = Math.cos(hoek)
  const sa = Math.sin(hoek)
  const op = (t, u = 0) => [ca * (r0 + t * L) - sa * u, sa * (r0 + t * L) + ca * u]
  const bocht = (r() - 0.5) * L * 0.12
  const max = (r0 + L * 0.6) * Math.sin(Math.min(1.1, ruimte / 2))

  if (type === 'app') {
    // lepelblad: smal begin, rond uiteinde
    const w = Math.min(2.2 + L * 0.1, max * 0.95)
    const vorm = (t) => w * (0.3 + 0.95 * Math.pow(t, 0.8)) * Math.sqrt(1 - Math.pow(t, 9))
    streek(c, [op(0), op(0.45, L * 0.05), op(0.8, L * 0.1), op(1, L * 0.02)], vorm, r, { ...stijl, droog: 0.22 })
  } else if (type === 'film') {
    // krul die wegzwaait, zoals een verhaal
    const w = 2.4 + L * 0.06
    const vorm = (t) => w * (0.45 + 0.8 * Math.sin(Math.PI * Math.min(1, t * 1.15))) * (1 - t * 0.75)
    streek(c, [op(0), op(0.4, L * 0.1), op(0.75, L * 0.3), op(1, L * 0.62)], vorm, r, { ...stijl, droog: 0.5 })
  } else if (type === 'beeld') {
    // breed, vol bloemblad
    const w = Math.min(4 + L * 0.24, max * 1.02)
    const vorm = (t) => w * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + Math.pow(t, 1.25) * 0.88)), 0.62)
    streek(c, [op(0), op(0.5, bocht * 0.4), op(1)], vorm, r, { ...stijl, inkt: stijl.inkt * 0.86, droog: 0.35 })
  } else if (type === 'project') {
    // spits blad
    const w = Math.min(2.6 + L * 0.1, max)
    const vorm = (t) => w * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.6)), 0.9)
    streek(c, [op(0), op(0.45, bocht), op(1, bocht * 1.6)], vorm, r, stijl)
  } else {
    // losse sprieten
    const z = op(-0.05)
    for (let i = -2; i <= 2; i++) {
      const h = i * 0.16 + (r() - 0.5) * 0.05
      const q = L * (1 - Math.abs(i) * 0.06)
      const [A, B] = [Math.cos(hoek + h), Math.sin(hoek + h)]
      const lijn = [z, [z[0] + A * q * 0.5, z[1] + B * q * 0.5 + 0.4], [z[0] + A * q, z[1] + B * q]]
      streek(c, lijn, (t) => 1.25 * (1 - t * 0.75), r, { ...stijl, droog: 0.1, nat: false })
    }
  }
}

const hartVan = (plant) => (plant.bladen.length ? 4 + Math.sqrt(plant.bladen.length) * 2.4 : 5)
const KNOP = 21

/** Straal van de plant op schaal 1, inclusief de cirkel van een afgerond idee. */
export const straal = (plant) =>
  hartVan(plant) + (plant.bladen.length ? Math.max(...plant.bladen) : KNOP) + (plant.status === 'gedaan' ? 8 : 0)

/**
 * Tekent een plant rond (0,0), met de stengel aan de linkerkant.
 * plant: { type, status, bladen: [lengte per fragment], zaad }
 */
export function tekenPlant(c, plant, { inkt, vonk }) {
  const r = toeval(plant.zaad)
  const H = hartVan(plant)
  const n = plant.bladen.length
  const licht = plant.status === 'geparkeerd' ? 0.34 : 1
  const stijl = (i) => ({ kleur: inkt, inkt: licht * (0.96 - (i % 4) * 0.12), droog: 0.3 })

  if (plant.status === 'gedaan') cirkel(c, 0, 0, straal(plant) - 2, 1.7, r, { kleur: inkt, inkt: 0.6, droog: 0.7 })

  if (!n) {
    // een knop: drie bladen van zijn soort, nog dicht tegen elkaar
    for (const [hoek, L] of [[-0.42, KNOP * 0.78], [0.42, KNOP * 0.78], [0, KNOP]])
      blad(c, plant.type, hoek, H * 0.8, L, 0.75, r, stijl(hoek ? 2 : 0))
  } else {
    const vol = n >= 5
    const stap = vol ? TAU / n : 0.62
    plant.bladen.forEach((L, i) => {
      const hoek = vol ? Math.PI + (i + 0.5) * stap : (i - (n - 1) / 2) * stap
      blad(c, plant.type, hoek + (r() - 0.5) * 0.08, H * 0.95, L, stap, r, stijl(i))
    })
  }

  // het hart vertelt hoe ver het idee is
  if (plant.status === 'vonk') stip(c, Math.max(3, H * 0.6), r, { kleur: vonk, inkt: 1 })
  else if (plant.status === 'verkennen') cirkel(c, 0, 0, Math.max(3.2, H * 0.6), 1.2, r, { kleur: inkt, inkt: 1, droog: 0.1 })
  else stip(c, Math.max(3, H * 0.6), r, { kleur: inkt, inkt: licht })
}

/** Zet één plant op een eigen canvas, met het midden in het midden. */
export function plantOpCanvas(canvas, plant, kleuren, schaal, draai, marge = 5) {
  const maat = (straal(plant) + marge) * 2 * schaal
  const c = zetOp(canvas, maat, maat)
  c.translate(maat / 2, maat / 2)
  c.rotate(draai)
  c.scale(schaal, schaal)
  tekenPlant(c, plant, kleuren)
  return maat
}

const bezier = (B, t) => {
  const u = 1 - t
  return [0, 1].map((k) => u * u * u * B[0][k] + 3 * u * u * t * B[1][k] + 3 * u * t * t * B[2][k] + t * t * t * B[3][k])
}

export function tekenStengel(c, B, zaad, kleur, inkt) {
  const punten = Array.from({ length: 10 }, (_, i) => bezier(B, i / 9))
  streek(c, punten, (t) => (1.7 - 0.9 * t) * (0.85 + 0.3 * Math.sin(t * 23 + zaad)), toeval(zaad), { kleur, inkt, droog: 0.5 })
}

/** Richting waarin de stengel aankomt, zodat de plant in het verlengde staat. */
export function aankomst(B) {
  const a = bezier(B, 0.9)
  return Math.atan2(B[3][1] - a[1], B[3][0] - a[0])
}
