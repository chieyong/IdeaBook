/**
 * Haalt je ideeën en fragmenten uit Supabase en zet ze in Firestore.
 *
 * Draai dit op je eigen machine; vanuit een container is Supabase niet te
 * bereiken. Standaard doet het script een PROEFRONDE: het laat zien wat er zou
 * gebeuren en schrijft niets. Pas met --schrijf gaat het echt.
 *
 *   SUPABASE_URL=https://jkiipthtwgzpvoagyqte.supabase.co \
 *   SUPABASE_SERVICE_ROLE_KEY=sb_secret_... \
 *   GOOGLE_APPLICATION_CREDENTIALS=./serviceaccount.json \
 *   node scripts/migreer-naar-firebase.mjs --email jij@voorbeeld.nl [--schrijf]
 *
 * SUPABASE_SERVICE_ROLE_KEY is de geheime sleutel van je Supabase-project: in
 * het vernieuwde sleutelsysteem heet die "secret key" en begint hij met
 * sb_secret_, in het oude heette hij service_role. Allebei werken hier. Neem
 * niet de publishable key: die respecteert Row Level Security en levert dus
 * niets op. Deze sleutel hoort nergens in de frontend thuis, maar hier wel: dit
 * draait eenmalig op je eigen machine. Zet hem niet in .env en niet bij Netlify.
 */
import { readFileSync } from 'node:fs'

const argumenten = process.argv.slice(2)
const schrijven = argumenten.includes('--schrijf')
const email = argumenten[argumenten.indexOf('--email') + 1]

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, GOOGLE_APPLICATION_CREDENTIALS } = process.env

/** Zet één Supabase-rij om naar een Firestore-document. */
export function naarFirestoreIdee(rij, uid) {
  return {
    userId: uid,
    titel: rij.titel,
    type: rij.type ?? 'overig',
    status: rij.status ?? 'vonk',
    enthousiasme: rij.enthousiasme ?? null,
    inspanning: rij.inspanning ?? null,
    tags: rij.tags ?? [],
    sjabloonAntwoorden: rij.sjabloon_antwoorden ?? {},
    externUrl: rij.extern_url ?? null,
    // Tijdstempels zijn nooit optioneel: een document zonder createdAt of
    // updatedAt sorteert verkeerd en kan in queries met orderBy wegvallen.
    createdAt: new Date(rij.created_at ?? Date.now()),
    updatedAt: new Date(rij.updated_at ?? rij.created_at ?? Date.now()),
    lastReviewedAt: rij.last_reviewed_at ? new Date(rij.last_reviewed_at) : null,
    gepromoveerdAt: rij.gepromoveerd_at ? new Date(rij.gepromoveerd_at) : null,
  }
}

export function naarFirestoreFragment(rij, uid) {
  return {
    userId: uid,
    inhoud: rij.inhoud ?? null,
    link: rij.link ?? null,
    afbeeldingUrl: rij.afbeelding_url ?? null,
    createdAt: new Date(rij.created_at ?? Date.now()),
  }
}

const wacht = (ms) => new Promise((klaar) => setTimeout(klaar, ms))

/**
 * Haalt een tabel op, met geduld bij een tijdelijke weigering.
 *
 * Een `sb_secret_`-sleutel wordt serverkant omgewisseld voor een kortlevend
 * token. Dat token loopt soms een fractie voor op de klok van de database, en
 * dan weigert PostgREST met PGRST303 ("JWT issued at future"). Dat is geen
 * probleem met je sleutel: even wachten en opnieuw proberen helpt.
 */
export async function haalUitSupabase(tabel, pogingen = 5) {
  // Bij elke aanroep opnieuw uitlezen, niet bij het laden van de module: zo
  // werkt het script ook als de omgeving later gezet wordt, en zijn de proeven
  // in staat een eigen server voor te schotelen.
  const url = process.env.SUPABASE_URL
  const sleutel = process.env.SUPABASE_SERVICE_ROLE_KEY

  for (let poging = 1; poging <= pogingen; poging++) {
    const antwoord = await fetch(`${url}/rest/v1/${tabel}?select=*`, {
      headers: { apikey: sleutel, Authorization: `Bearer ${sleutel}` },
    })
    if (antwoord.ok) return antwoord.json()

    const tekst = await antwoord.text()
    const tijdelijk = antwoord.status === 401 && tekst.includes('PGRST303')
    if (!tijdelijk || poging === pogingen) {
      throw new Error(`Supabase gaf ${antwoord.status} voor ${tabel}: ${tekst}`)
    }
    const pauze = poging * 1500
    console.log(`  ${tabel}: token liep voor op de klok, opnieuw over ${pauze / 1000}s (${poging}/${pogingen - 1})`)
    await wacht(pauze)
  }
}

async function hoofd() {
  if (!email) {
    console.error('Geef je e-mailadres op met --email; daarmee zoeken we je Firebase-account.')
    process.exit(1)
  }
  for (const [naam, waarde] of Object.entries({
    SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY,
    GOOGLE_APPLICATION_CREDENTIALS,
  })) {
    if (!waarde) {
      console.error(`Omgevingsvariabele ${naam} ontbreekt. Zie de uitleg bovenin dit bestand.`)
      process.exit(1)
    }
  }

  const { initializeApp, cert } = await import('firebase-admin/app')
  const { getAuth } = await import('firebase-admin/auth')
  const { getFirestore, Timestamp } = await import('firebase-admin/firestore')

  const sleutel = JSON.parse(readFileSync(GOOGLE_APPLICATION_CREDENTIALS, 'utf8'))
  initializeApp({ credential: cert(sleutel), projectId: sleutel.project_id })
  const db = getFirestore()

  console.log(`\nFirebase-project: ${sleutel.project_id}`)
  const gebruiker = await getAuth()
    .getUserByEmail(email)
    .catch(() => null)
  if (!gebruiker) {
    console.error(
      `Geen Firebase-account voor ${email}. Log eerst één keer in de app in, dan bestaat het account.`,
    )
    process.exit(1)
  }
  console.log(`Firebase-gebruiker: ${gebruiker.uid}`)

  // Een voor een, niet gelijktijdig: parallelle verzoeken lokken de
  // klokbotsing hierboven juist uit.
  const ideeen = await haalUitSupabase('idea')
  const fragmenten = await haalUitSupabase('fragment')
  console.log(`Gevonden in Supabase: ${ideeen.length} ideeën, ${fragmenten.length} fragmenten`)

  if (ideeen.length === 0) {
    console.log('Niets te migreren.')
    return
  }

  const perIdee = new Map(ideeen.map((idee) => [idee.id, []]))
  let wees = 0
  for (const fragment of fragmenten) {
    const lijst = perIdee.get(fragment.idea_id)
    if (lijst) lijst.push(fragment)
    else wees++
  }
  if (wees) console.log(`Let op: ${wees} fragment(en) hoorden bij geen enkel idee en worden overgeslagen.`)

  const tijdstempels = (document) => {
    const kopie = { ...document }
    for (const veld of ['createdAt', 'updatedAt', 'lastReviewedAt', 'gepromoveerdAt']) {
      if (kopie[veld] instanceof Date) kopie[veld] = Timestamp.fromDate(kopie[veld])
    }
    return kopie
  }

  if (!schrijven) {
    console.log('\nPROEFRONDE — er wordt niets geschreven. Voeg --schrijf toe om door te zetten.\n')
    for (const idee of ideeen.slice(0, 5)) {
      console.log(`  • ${idee.titel} (${idee.type}/${idee.status}) — ${perIdee.get(idee.id).length} fragment(en)`)
    }
    if (ideeen.length > 5) console.log(`  … en nog ${ideeen.length - 5} idee(ën)`)
    return
  }

  let geschreven = 0
  for (const idee of ideeen) {
    // Het Supabase-id wordt het Firestore-id: zo is de migratie herhaalbaar
    // zonder dubbele ideeën, en blijven bestaande koppelingen kloppen.
    const ideeRef = db.collection('ideas').doc(idee.id)
    const batch = db.batch()
    batch.set(ideeRef, tijdstempels(naarFirestoreIdee(idee, gebruiker.uid)))
    for (const fragment of perIdee.get(idee.id)) {
      batch.set(
        ideeRef.collection('fragments').doc(fragment.id),
        tijdstempels(naarFirestoreFragment(fragment, gebruiker.uid)),
      )
    }
    await batch.commit()
    geschreven++
    if (geschreven % 25 === 0) console.log(`  ${geschreven}/${ideeen.length}…`)
  }
  console.log(`\nKlaar: ${geschreven} ideeën met hun fragmenten staan nu in Firestore.`)
  console.log('Controleer ze in de app voordat je het Supabase-project opheft.')
}

// Alleen uitvoeren als het script direct wordt aangeroepen, niet bij importeren
// vanuit de proeven.
if (process.argv[1]?.endsWith('migreer-naar-firebase.mjs')) {
  hoofd().catch((fout) => {
    console.error('\nMislukt:', fout.message)
    process.exit(1)
  })
}
