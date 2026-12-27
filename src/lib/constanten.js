/**
 * De waarden zoals ze in de database staan. De labels komen uit teksten.js,
 * want die verschillen per taal; de waarden veranderen nooit. Daarom heet
 * 'film' in de app nu Verhaal en 'project' Ding: oude ideeën kloppen vanzelf.
 */
export const TYPES = [
  { waarde: 'app', code: 'APP' },
  { waarde: 'film', code: 'VRH' },
  { waarde: 'beeld', code: 'BLD' },
  { waarde: 'project', code: 'DNG' },
  { waarde: 'overig', code: 'OVR' },
]

export const STATUSSEN = ['vonk', 'verkennen', 'uitwerken', 'geparkeerd', 'gedaan', 'kerkhof']

/** Korte modelcode, zoals op een typeplaatje. */
export const typeCode = (waarde) => TYPES.find((t) => t.waarde === waarde)?.code ?? 'OVR'
