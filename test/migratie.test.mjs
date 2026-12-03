import assert from 'node:assert/strict'
import { naarFirestoreIdee, naarFirestoreFragment } from '../scripts/migreer-naar-firebase.mjs'

let geslaagd = 0
const proef = (naam, fn) => {
  try { fn(); console.log('  ✓', naam); geslaagd++ }
  catch (f) { console.log('  ✗', naam, '\n     ', f.message.split('\n')[0]); process.exitCode = 1 }
}

const volledig = {
  id: 'abc', titel: 'Een idee', type: 'film', status: 'verkennen',
  enthousiasme: 4, inspanning: 'middel', tags: ['nacht', 'bus'],
  sjabloon_antwoorden: { logline: 'Iets moois' }, extern_url: 'https://notion.so/x',
  created_at: '2026-01-02T10:00:00Z', updated_at: '2026-02-03T11:00:00Z',
  last_reviewed_at: '2026-03-04T12:00:00Z', gepromoveerd_at: null,
}

console.log('\nOmzetten van een idee:')
proef('alle velden komen over met de nieuwe namen', () => {
  const uit = naarFirestoreIdee(volledig, 'uid-1')
  assert.equal(uit.userId, 'uid-1')
  assert.equal(uit.titel, 'Een idee')
  assert.equal(uit.type, 'film')
  assert.equal(uit.enthousiasme, 4)
  assert.deepEqual(uit.tags, ['nacht', 'bus'])
  assert.deepEqual(uit.sjabloonAntwoorden, { logline: 'Iets moois' })
  assert.equal(uit.externUrl, 'https://notion.so/x')
  assert.equal(uit.createdAt.toISOString(), '2026-01-02T10:00:00.000Z')
  assert.equal(uit.updatedAt.toISOString(), '2026-02-03T11:00:00.000Z')
  assert.equal(uit.lastReviewedAt.toISOString(), '2026-03-04T12:00:00.000Z')
  assert.equal(uit.gepromoveerdAt, null)
})
proef('er blijft geen enkele snake_case-naam achter', () => {
  const uit = naarFirestoreIdee(volledig, 'uid-1')
  const fout = Object.keys(uit).filter((k) => k.includes('_'))
  assert.deepEqual(fout, [], 'velden met underscore: ' + fout.join(', '))
})
proef('een kaal idee krijgt bruikbare standaardwaarden', () => {
  const uit = naarFirestoreIdee({ id: 'x', titel: 'Kaal' }, 'uid-1')
  assert.equal(uit.type, 'overig')
  assert.equal(uit.status, 'vonk')
  assert.deepEqual(uit.tags, [])
  assert.deepEqual(uit.sjabloonAntwoorden, {})
})
proef('tijdstempels zijn nooit leeg — anders valt het idee uit queries weg', () => {
  const uit = naarFirestoreIdee({ id: 'x', titel: 'Kaal' }, 'uid-1')
  assert.ok(uit.createdAt instanceof Date && !Number.isNaN(uit.createdAt.getTime()))
  assert.ok(uit.updatedAt instanceof Date && !Number.isNaN(uit.updatedAt.getTime()))
})
proef('updatedAt valt terug op createdAt als die ontbreekt', () => {
  const uit = naarFirestoreIdee({ id: 'x', titel: 'K', created_at: '2026-01-02T10:00:00Z' }, 'u')
  assert.equal(uit.updatedAt.toISOString(), '2026-01-02T10:00:00.000Z')
})

console.log('\nOmzetten van een fragment:')
proef('inhoud, link en afbeelding komen over', () => {
  const uit = naarFirestoreFragment(
    { id: 'f', inhoud: 'Tekst', link: 'https://x.nl', afbeelding_url: 'https://y.nl/a.png', created_at: '2026-01-02T10:00:00Z' },
    'uid-1',
  )
  assert.equal(uit.inhoud, 'Tekst')
  assert.equal(uit.link, 'https://x.nl')
  assert.equal(uit.afbeeldingUrl, 'https://y.nl/a.png')
  assert.equal(uit.createdAt.toISOString(), '2026-01-02T10:00:00.000Z')
})

// --- opnieuw proberen bij een tijdelijke weigering ---------------------------
// PostgREST weigert soms met PGRST303 omdat het kortlevende token een fractie
// voorloopt op de klok van de database. Dat mag de migratie niet laten stranden.
const { createServer } = await import('node:http')
const { haalUitSupabase } = await import('../scripts/migreer-naar-firebase.mjs')

async function metServer(antwoorden, fn) {
  let beurt = 0
  const server = createServer((_verzoek, antwoord) => {
    const nu = antwoorden[Math.min(beurt++, antwoorden.length - 1)]
    antwoord.writeHead(nu.status, { 'Content-Type': 'application/json' })
    antwoord.end(nu.body)
  })
  await new Promise((klaar) => server.listen(0, '127.0.0.1', klaar))
  process.env.SUPABASE_URL = `http://127.0.0.1:${server.address().port}`
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'sb_secret_proef'
  try {
    return await fn()
  } finally {
    server.close()
    console.log(`     (${beurt} verzoek(en) gedaan)`)
  }
}

const KLOKFOUT = { status: 401, body: '{"code":"PGRST303","message":"JWT issued at future"}' }
const GOED = { status: 200, body: '[{"id":"1","titel":"Een idee"}]' }

console.log('\nTijdelijke weigering van Supabase:')
await (async () => {
  try {
    const rijen = await metServer([KLOKFOUT, KLOKFOUT, GOED], () => haalUitSupabase('idea', 5))
    assert.equal(rijen[0].titel, 'Een idee')
    console.log('  ✓ gaat door na twee klokfouten')
    geslaagd++
  } catch (f) { console.log('  ✗ gaat door na twee klokfouten\n     ', f.message); process.exitCode = 1 }

  try {
    await metServer([KLOKFOUT], () => haalUitSupabase('idea', 2))
    console.log('  ✗ geeft uiteindelijk wel op'); process.exitCode = 1
  } catch (f) {
    assert.ok(f.message.includes('PGRST303'))
    console.log('  ✓ geeft uiteindelijk op, met de echte foutmelding')
    geslaagd++
  }

  try {
    await metServer([{ status: 403, body: '{"message":"nope"}' }], () => haalUitSupabase('idea', 5))
    console.log('  ✗ probeert andere fouten niet opnieuw'); process.exitCode = 1
  } catch (f) {
    assert.ok(f.message.includes('403'))
    console.log('  ✓ probeert een echte fout (403) niet opnieuw')
    geslaagd++
  }
})()

console.log(`\n${geslaagd} proeven geslaagd${process.exitCode ? ' — er zijn fouten' : ''}`)
