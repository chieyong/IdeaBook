import { LOCALES } from './teksten'

// Formatters zijn niet gratis, dus we maken er per taal één en hergebruiken die.
const onthouden = new Map()

function formatters(taal) {
  if (!onthouden.has(taal)) {
    const locale = LOCALES[taal] ?? LOCALES.nl
    onthouden.set(taal, {
      relatief: new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }),
      volledig: new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeStyle: 'short' }),
      kort: new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }),
    })
  }
  return onthouden.get(taal)
}

const EENHEDEN = [
  ['year', 1000 * 60 * 60 * 24 * 365],
  ['month', 1000 * 60 * 60 * 24 * 30],
  ['week', 1000 * 60 * 60 * 24 * 7],
  ['day', 1000 * 60 * 60 * 24],
  ['hour', 1000 * 60 * 60],
  ['minute', 1000 * 60],
]

/**
 * Firestore geeft een Timestamp terug, maar een document dat zojuist geschreven
 * is heeft nog `null` staan tot de server bevestigt. Daarom accepteren we
 * Timestamp, Date, ISO-tekst en niets — dat laatste betekent: zojuist.
 */
export function naarDatum(waarde) {
  if (!waarde) return null
  if (typeof waarde.toDate === 'function') return waarde.toDate()
  if (waarde instanceof Date) return waarde
  const datum = new Date(waarde)
  return Number.isNaN(datum.getTime()) ? null : datum
}

/** Voor het dateTime-attribuut van <time>; leeg als de server nog niets wist. */
export const naarIso = (waarde) => naarDatum(waarde)?.toISOString() ?? undefined

export function sindsdien(waarde, taal = 'nl') {
  const { relatief } = formatters(taal)
  const datum = naarDatum(waarde)
  const zojuistNu = taal === 'en' ? 'just now' : 'zojuist'
  if (!datum) return zojuistNu
  const verschil = datum.getTime() - Date.now()
  const absoluut = Math.abs(verschil)
  const zojuist = taal === 'en' ? 'just now' : 'zojuist'
  if (absoluut < 1000 * 60) return zojuist
  for (const [eenheid, ms] of EENHEDEN) {
    if (absoluut >= ms) return relatief.format(Math.round(verschil / ms), eenheid)
  }
  return zojuist
}

export const volledigeDatum = (waarde, taal = 'nl') => {
  const datum = naarDatum(waarde)
  return datum ? formatters(taal).volledig.format(datum) : ''
}

export const korteDatum = (waarde, taal = 'nl') => {
  const datum = naarDatum(waarde)
  return datum ? formatters(taal).kort.format(datum) : ''
}
