import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import { auth, db } from './firebase'

const IDEEEN = 'ideas'
const FRAGMENTEN = 'fragments'
const KOPPELINGEN = 'ideaLinks'

const ideeCollectie = () => collection(db, IDEEEN)
const fragmentCollectie = (ideaId) => collection(db, IDEEEN, ideaId, FRAGMENTEN)

const huidigeGebruiker = () => {
  const uid = auth?.currentUser?.uid
  if (!uid) throw new Error('Je bent niet (meer) ingelogd.')
  return uid
}

const naarIdee = (snapshot) => ({ id: snapshot.id, ...snapshot.data() })

/**
 * Tijdstempel als getal, om op te sorteren.
 *
 * Een document waarvan het veld ontbreekt valt uit een Firestore `orderBy`-query
 * weg — zonder foutmelding, het is er simpelweg niet. Daarom sorteren we zelf en
 * nooit in de query: een idee zonder tijdstempel mag nooit onzichtbaar worden.
 * Ontbreekt de waarde, dan is het een schrijfactie die nog op de server wacht;
 * die hoort bovenaan.
 */
function tijd(waarde) {
  if (!waarde) return Number.POSITIVE_INFINITY
  if (typeof waarde.toMillis === 'function') return waarde.toMillis()
  const ms = new Date(waarde).getTime()
  return Number.isNaN(ms) ? Number.POSITIVE_INFINITY : ms
}

const nieuwsteEerst = (veld) => (a, b) => tijd(b[veld]) - tijd(a[veld])
const oudsteEerst = (veld) => (a, b) => tijd(a[veld]) - tijd(b[veld])

// Eerste URL in een tekst; zo blijft een geplakte link ook als link bruikbaar.
const URL_PATROON = /https?:\/\/[^\s]+/i
export function haalLinkUit(tekst) {
  return tekst?.match(URL_PATROON)?.[0] ?? null
}

/**
 * Alle ideeën van de ingelogde gebruiker, nieuwste bovenaan.
 *
 * Filteren, zoeken en sorteren gebeuren hierna in het geheugen. Firestore kan
 * geen "bevat"-zoekopdracht, en voor een persoonlijke verzameling is één query
 * plus filteren in JavaScript sneller, preciezer én offline bruikbaar dan een
 * stapel samengestelde indexen.
 */
async function alleIdeeen() {
  const resultaat = await getDocs(query(ideeCollectie(), where('userId', '==', huidigeGebruiker())))
  return resultaat.docs.map(naarIdee).sort(nieuwsteEerst('updatedAt'))
}

/**
 * Vangt een nieuw idee. Alleen de titel is verplicht; alles verder is optioneel
 * en wordt nooit afgedwongen. Een eventuele eerste zin wordt meteen het eerste
 * fragment op de tijdlijn. Beide documenten gaan in één batch, zodat je nooit
 * een idee zonder zijn eerste fragment overhoudt.
 */
export async function vangIdee({ titel, eersteZin, type = 'overig' }) {
  const userId = huidigeGebruiker()
  const ideeRef = doc(ideeCollectie())
  const batch = writeBatch(db)

  const idee = {
    userId,
    titel: titel.trim(),
    type,
    status: 'vonk',
    enthousiasme: null,
    inspanning: null,
    tags: [],
    sjabloonAntwoorden: {},
    externUrl: null,
    lastReviewedAt: null,
    gepromoveerdAt: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }
  batch.set(ideeRef, idee)

  const inhoud = eersteZin?.trim()
  if (inhoud) {
    batch.set(doc(fragmentCollectie(ideeRef.id)), {
      userId,
      inhoud,
      link: haalLinkUit(inhoud),
      afbeeldingUrl: null,
      createdAt: serverTimestamp(),
    })
  }

  await batch.commit()
  return { id: ideeRef.id, ...idee }
}

export async function haalIdeeen({ type = 'alle', status = 'alle' } = {}) {
  const ideeen = await alleIdeeen()
  return ideeen.filter(
    (idee) =>
      (type === 'alle' || idee.type === type) &&
      (status === 'alle' ? idee.status !== 'kerkhof' : idee.status === status),
  )
}

export async function haalInbox(limiet = 12) {
  const ideeen = await alleIdeeen()
  return ideeen.filter((idee) => idee.status === 'vonk').sort(nieuwsteEerst('createdAt')).slice(0, limiet)
}

export async function haalIdee(id) {
  const snapshot = await getDoc(doc(db, IDEEEN, id))
  if (!snapshot.exists()) return null
  return naarIdee(snapshot)
}

// Accenten weg en alles klein, zodat "film" ook "Filmpjé" vindt.
const vereenvoudig = (tekst) =>
  tekst
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()

export async function zoekIdeeen(term, limiet = 8) {
  const schoon = term.trim()
  if (!schoon) return []
  const naald = vereenvoudig(schoon)
  const ideeen = await alleIdeeen()
  return ideeen.filter((idee) => vereenvoudig(idee.titel).includes(naald)).slice(0, limiet)
}

export async function haalFragmenten(ideaId) {
  // Het filter op userId is niet alleen netjes maar verplicht: Firestore staat
  // het uitlezen van een collectie pas toe als de query zelf garandeert dat er
  // uitsluitend documenten terugkomen die de regels toestaan.
  const resultaat = await getDocs(
    query(fragmentCollectie(ideaId), where('userId', '==', huidigeGebruiker())),
  )
  return resultaat.docs
    .map((snapshot) => ({ id: snapshot.id, ...snapshot.data() }))
    .sort(oudsteEerst('createdAt'))
}

/**
 * Voegt een fragment toe en houdt het idee in dezelfde batch "levend". Dat
 * vervangt de database-trigger die updated_at bijwerkte in Postgres.
 */
export async function voegFragmentToe({ ideaId, inhoud, link = null, afbeeldingUrl = null }) {
  const userId = huidigeGebruiker()
  const tekst = inhoud?.trim() || null
  const fragmentRef = doc(fragmentCollectie(ideaId))
  const fragment = {
    userId,
    inhoud: tekst,
    link: link ?? haalLinkUit(tekst),
    afbeeldingUrl,
    createdAt: serverTimestamp(),
  }

  const batch = writeBatch(db)
  batch.set(fragmentRef, fragment)
  batch.update(doc(db, IDEEEN, ideaId), { updatedAt: serverTimestamp() })
  await batch.commit()

  return { id: fragmentRef.id, ...fragment }
}

export async function verwijderFragment(ideaId, fragmentId) {
  await deleteDoc(doc(db, IDEEEN, ideaId, FRAGMENTEN, fragmentId))
}

export async function werkIdeeBij(id, velden) {
  await updateDoc(doc(db, IDEEEN, id), { ...velden, updatedAt: serverTimestamp() })
  return haalIdee(id)
}

/**
 * Firestore ruimt een subcollectie niet mee op als het bovenliggende document
 * verdwijnt — anders dan de ON DELETE CASCADE in Postgres. Daarom halen we de
 * fragmenten en koppelingen hier expliciet weg.
 */
export async function verwijderIdee(id) {
  const userId = huidigeGebruiker()
  const [fragmenten, koppelingenA, koppelingenB] = await Promise.all([
    getDocs(query(fragmentCollectie(id), where('userId', '==', userId))),
    getDocs(query(collection(db, KOPPELINGEN), where('userId', '==', userId), where('ideaA', '==', id))),
    getDocs(query(collection(db, KOPPELINGEN), where('userId', '==', userId), where('ideaB', '==', id))),
  ])

  const batch = writeBatch(db)
  for (const snapshot of [...fragmenten.docs, ...koppelingenA.docs, ...koppelingenB.docs]) {
    batch.delete(snapshot.ref)
  }
  batch.delete(doc(db, IDEEEN, id))
  await batch.commit()
}
