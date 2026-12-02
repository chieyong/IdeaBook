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

console.log(`\n${geslaagd} proeven geslaagd${process.exitCode ? ' — er zijn fouten' : ''}`)
