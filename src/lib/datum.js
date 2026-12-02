const relatief = new Intl.RelativeTimeFormat('nl', { numeric: 'auto' })
const volledig = new Intl.DateTimeFormat('nl-NL', { dateStyle: 'long', timeStyle: 'short' })
const kort = new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'short' })

const EENHEDEN = [
  ['year', 1000 * 60 * 60 * 24 * 365],
  ['month', 1000 * 60 * 60 * 24 * 30],
  ['week', 1000 * 60 * 60 * 24 * 7],
  ['day', 1000 * 60 * 60 * 24],
  ['hour', 1000 * 60 * 60],
  ['minute', 1000 * 60],
]

/**
 * Firestore geeft een Timestamp terug, maar een document dat net geschreven is
 * heeft nog `null` staan tot de server hem bevestigt. Daarom accepteren we
 * Timestamp, Date, ISO-tekst en niets — dat laatste betekent: zojuist.
 */
export function naarDatum(waarde) {
  if (!waarde) return null
  if (typeof waarde.toDate === 'function') return waarde.toDate()
  if (waarde instanceof Date) return waarde
  const datum = new Date(waarde)
  return Number.isNaN(datum.getTime()) ? null : datum
}

export function sindsdien(waarde) {
  const datum = naarDatum(waarde)
  if (!datum) return 'zojuist'
  const verschil = datum.getTime() - Date.now()
  const absoluut = Math.abs(verschil)
  if (absoluut < 1000 * 60) return 'zojuist'
  for (const [eenheid, ms] of EENHEDEN) {
    if (absoluut >= ms) return relatief.format(Math.round(verschil / ms), eenheid)
  }
  return 'zojuist'
}

export function volledigeDatum(waarde) {
  const datum = naarDatum(waarde)
  return datum ? volledig.format(datum) : 'nog niet bevestigd'
}

export function korteDatum(waarde) {
  const datum = naarDatum(waarde)
  return datum ? kort.format(datum) : ''
}

/** Voor het dateTime-attribuut van <time>; leeg als de server nog niets wist. */
export const naarIso = (waarde) => naarDatum(waarde)?.toISOString() ?? undefined
