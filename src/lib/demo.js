import { haalLinkUit, vereenvoudig } from './tekst'

/**
 * De demo: dezelfde functies als ideeen.js, maar met verzonnen ideeën in het
 * geheugen. Dit bestand importeert bewust niets van Firebase, zodat een
 * bezoeker zonder account nooit bij de database komt, niet om te lezen en niet
 * om te schrijven. Herladen zet alles terug.
 */
const DAG = 1000 * 60 * 60 * 24
const geleden = (dagen) => new Date(Date.now() - dagen * DAG)

// Elke tekst staat er in beide talen; wat een bezoeker zelf typt is gewone tekst.
const VOORBEELDEN = [
  {
    titel: { nl: 'Plant die je appt als hij dorst heeft', en: 'Plant that texts you when it is thirsty' },
    type: 'app',
    status: 'vonk',
    dagen: 1,
    fragmenten: [{ nl: 'Klein sensortje, één vriendelijk bericht.', en: 'Tiny sensor, one friendly message.' }],
  },
  {
    titel: { nl: 'Film van één minuut vanuit een tramraam', en: 'One-minute film shot from a tram window' },
    type: 'film',
    status: 'vonk',
    dagen: 2,
    fragmenten: [
      { nl: 'Zelfde stoel, vier seizoenen.', en: 'Same seat, four seasons.' },
      { nl: 'Eerst het geluid: de deuren en de bel opnemen.', en: 'Sound first: record the doors and the bell.' },
      { nl: 'Eindigen met de eerste sneeuw.', en: 'End on the first snow.' },
    ],
  },
  {
    titel: { nl: 'Buurtkaart van goede bankjes', en: 'Neighbourhood map of good benches' },
    type: 'project',
    status: 'verkennen',
    dagen: 3,
    fragmenten: [{ nl: 'Zon, schaduw of uitzicht?', en: 'Sun, shade or view?' }],
  },
  {
    titel: { nl: 'Recepten getekend als metrolijnen', en: 'Recipe cards drawn as metro lines' },
    type: 'beeld',
    status: 'vonk',
    dagen: 5,
    fragmenten: [{ nl: 'Overstappen bij de ui.', en: 'Change trains at the onion.' }],
  },
  {
    titel: { nl: 'Kleur van de dag, geplukt uit de lucht', en: 'Colour of the day, picked from the sky' },
    type: 'app',
    status: 'uitwerken',
    dagen: 6,
    fragmenten: [{ nl: 'Na een jaar heb je een kalender.', en: 'After a year you have a calendar.' }],
  },
  {
    titel: { nl: 'Stille film over een verloren paraplu', en: 'Silent film about a lost umbrella' },
    type: 'film',
    status: 'geparkeerd',
    dagen: 9,
    fragmenten: [],
  },
]

let volgnummer = 0
// Het voorvoegsel maakt demo-ideeën herkenbaar in de adresbalk; zie App.jsx.
export const DEMO_VOORVOEGSEL = 'demo-'
const nieuwId = () => `${DEMO_VOORVOEGSEL}${++volgnummer}`

const maakFragment = (inhoud, createdAt, link = null, afbeeldingUrl = null) => ({
  id: nieuwId(),
  inhoud,
  link,
  afbeeldingUrl,
  createdAt,
})

let ideeen = VOORBEELDEN.map(({ dagen, fragmenten, ...idee }) => ({
  id: nieuwId(),
  ...idee,
  createdAt: geleden(dagen + fragmenten.length),
  updatedAt: geleden(dagen),
  fragmenten: fragmenten.map((tekst, i) => maakFragment(tekst, geleden(dagen + fragmenten.length - 1 - i))),
}))

const nieuwsteEerst = (veld) => (a, b) => b[veld] - a[veld]

function maakDemo(taal) {
  const inTaal = (tekst) => (tekst && typeof tekst === 'object' ? tekst[taal] : tekst)
  const naarBuiten = ({ fragmenten, ...idee }) => ({ ...idee, titel: inTaal(idee.titel) })
  const vind = (id) => ideeen.find((idee) => idee.id === id)
  const alle = () => ideeen.map(naarBuiten).sort(nieuwsteEerst('updatedAt'))

  return {
    async vangIdee({ titel, eersteZin, type = 'overig' }) {
      const nu = new Date()
      const inhoud = eersteZin?.trim()
      const idee = {
        id: nieuwId(),
        titel: titel.trim(),
        type,
        status: 'vonk',
        createdAt: nu,
        updatedAt: nu,
        fragmenten: inhoud ? [maakFragment(inhoud, nu, haalLinkUit(inhoud))] : [],
      }
      ideeen = [...ideeen, idee]
      return naarBuiten(idee)
    },

    async haalIdeeen({ type = 'alle', status = 'alle' } = {}) {
      return alle().filter(
        (idee) =>
          (type === 'alle' || idee.type === type) &&
          (status === 'alle' ? idee.status !== 'kerkhof' : idee.status === status),
      )
    },

    async haalVeld() {
      return alle()
        .filter((idee) => idee.status !== 'kerkhof')
        .map((idee) => ({
          ...idee,
          fragmenten: vind(idee.id).fragmenten.map((f) => ({ ...f, inhoud: inTaal(f.inhoud) })),
        }))
    },

    async haalInbox(limiet = 12) {
      return alle()
        .filter((idee) => idee.status === 'vonk')
        .sort(nieuwsteEerst('createdAt'))
        .slice(0, limiet)
    },

    async haalIdee(id) {
      const idee = vind(id)
      return idee ? naarBuiten(idee) : null
    },

    async zoekIdeeen(term, limiet = 8) {
      const naald = vereenvoudig(term.trim())
      if (!naald) return []
      return alle()
        .filter((idee) => vereenvoudig(idee.titel).includes(naald))
        .slice(0, limiet)
    },

    async haalFragmenten(id) {
      return (vind(id)?.fragmenten ?? []).map((f) => ({ ...f, inhoud: inTaal(f.inhoud) }))
    },

    async voegFragmentToe({ ideaId, inhoud, link = null, afbeeldingUrl = null }) {
      const tekst = inhoud?.trim() || null
      const nu = new Date()
      const fragment = maakFragment(tekst, nu, link ?? haalLinkUit(tekst), afbeeldingUrl)
      ideeen = ideeen.map((idee) =>
        idee.id === ideaId ? { ...idee, updatedAt: nu, fragmenten: [...idee.fragmenten, fragment] } : idee,
      )
      return { ...fragment }
    },

    async werkIdeeBij(id, velden) {
      const { titel } = velden
      ideeen = ideeen.map((idee) => {
        if (idee.id !== id) return idee
        // Een ongewijzigde voorbeeldtitel blijft tweetalig.
        const zelfdeTitel = titel === undefined || titel === inTaal(idee.titel)
        return { ...idee, ...velden, titel: zelfdeTitel ? idee.titel : titel, updatedAt: new Date() }
      })
      return this.haalIdee(id)
    },

    async verwijderIdee(id) {
      ideeen = ideeen.filter((idee) => idee.id !== id)
    },
  }
}

/** Per taal één vast object, zodat het als afhankelijkheid in effecten stabiel is. */
export const DEMO = { nl: maakDemo('nl'), en: maakDemo('en') }
