// Eerste URL in een tekst; zo blijft een geplakte link ook als link bruikbaar.
const URL_PATROON = /https?:\/\/[^\s]+/i
export function haalLinkUit(tekst) {
  return tekst?.match(URL_PATROON)?.[0] ?? null
}

// Accenten weg en alles klein, zodat "film" ook "Filmpjé" vindt.
export const vereenvoudig = (tekst) =>
  tekst
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
