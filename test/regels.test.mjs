import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from '@firebase/rules-unit-testing'
import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, query, where } from 'firebase/firestore'

const omgeving = await initializeTestEnvironment({
  projectId: 'vonkenboek-test',
  firestore: {
    host: '127.0.0.1',
    port: 8080,
    rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8'),
  },
})

const ik = omgeving.authenticatedContext('ik').firestore()
const ander = omgeving.authenticatedContext('ander').firestore()
const anoniem = omgeving.unauthenticatedContext().firestore()

const geldigIdee = (userId = 'ik') => ({
  userId,
  titel: 'App die je dromen ondertitelt',
  type: 'app',
  status: 'vonk',
  enthousiasme: null,
  inspanning: null,
  tags: [],
  sjabloonAntwoorden: {},
  externUrl: null,
  lastReviewedAt: null,
  gepromoveerdAt: null,
})

let geslaagd = 0
const proef = async (naam, fn) => {
  try {
    await fn()
    console.log('  ✓', naam)
    geslaagd++
  } catch (fout) {
    console.log('  ✗', naam, '\n     ', fout.message.split('\n')[0])
    process.exitCode = 1
  }
}

console.log('\nEigenaarschap:')
await proef('eigen idee aanmaken mag', () =>
  assertSucceeds(setDoc(doc(ik, 'ideas/a1'), geldigIdee())))
await proef('eigen idee lezen mag', () =>
  assertSucceeds(getDoc(doc(ik, 'ideas/a1'))))
await proef('andermans idee lezen mag NIET', () =>
  assertFails(getDoc(doc(ander, 'ideas/a1'))))
await proef('andermans idee wijzigen mag NIET', () =>
  assertFails(updateDoc(doc(ander, 'ideas/a1'), { titel: 'gekaapt' })))
await proef('andermans idee verwijderen mag NIET', () =>
  assertFails(deleteDoc(doc(ander, 'ideas/a1'))))
await proef('idee aanmaken op naam van een ander mag NIET', () =>
  assertFails(setDoc(doc(ander, 'ideas/a2'), geldigIdee('ik'))))
await proef('idee overdragen aan een ander mag NIET', () =>
  assertFails(updateDoc(doc(ik, 'ideas/a1'), { ...geldigIdee('ander') })))
await proef('niet ingelogd lezen mag NIET', () =>
  assertFails(getDoc(doc(anoniem, 'ideas/a1'))))
await proef('niet ingelogd schrijven mag NIET', () =>
  assertFails(setDoc(doc(anoniem, 'ideas/a3'), geldigIdee('ik'))))

console.log('\nValidatie (verving de CHECK-constraints):')
for (const type of ['app', 'film', 'beeld', 'project', 'overig']) {
  await proef(`type ${type} mag wel`, () =>
    assertSucceeds(setDoc(doc(ik, `ideas/type-${type}`), { ...geldigIdee(), type })))
}
await proef('onbekend type mag NIET', () =>
  assertFails(setDoc(doc(ik, 'ideas/b1'), { ...geldigIdee(), type: 'podcast' })))
await proef('onbekende status mag NIET', () =>
  assertFails(setDoc(doc(ik, 'ideas/b2'), { ...geldigIdee(), status: 'misschien' })))
await proef('lege titel mag NIET', () =>
  assertFails(setDoc(doc(ik, 'ideas/b3'), { ...geldigIdee(), titel: '' })))
await proef('titel langer dan 200 mag NIET', () =>
  assertFails(setDoc(doc(ik, 'ideas/b4'), { ...geldigIdee(), titel: 'x'.repeat(201) })))
await proef('enthousiasme 6 mag NIET', () =>
  assertFails(setDoc(doc(ik, 'ideas/b5'), { ...geldigIdee(), enthousiasme: 6 })))
await proef('enthousiasme 3 mag wel', () =>
  assertSucceeds(setDoc(doc(ik, 'ideas/b6'), { ...geldigIdee(), enthousiasme: 3 })))
await proef('onbekende inspanning mag NIET', () =>
  assertFails(setDoc(doc(ik, 'ideas/b7'), { ...geldigIdee(), inspanning: 'enorm' })))
await proef('inspanning middel mag wel', () =>
  assertSucceeds(setDoc(doc(ik, 'ideas/b8'), { ...geldigIdee(), inspanning: 'middel' })))

console.log('\nFragmenten:')
const fragment = { userId: 'ik', inhoud: 'Een gedachte', link: null, afbeeldingUrl: null }
await proef('eigen fragment toevoegen mag', () =>
  assertSucceeds(setDoc(doc(ik, 'ideas/a1/fragments/f1'), fragment)))
await proef('eigen fragment lezen mag', () =>
  assertSucceeds(getDoc(doc(ik, 'ideas/a1/fragments/f1'))))
await proef('andermans fragment lezen mag NIET', () =>
  assertFails(getDoc(doc(ander, 'ideas/a1/fragments/f1'))))
await proef('fragment in andermans idee plaatsen mag NIET', () =>
  assertFails(setDoc(doc(ander, 'ideas/a1/fragments/f2'), { ...fragment, userId: 'ik' })))
await proef('volledig leeg fragment mag NIET', () =>
  assertFails(setDoc(doc(ik, 'ideas/a1/fragments/f3'), { userId: 'ik', inhoud: null, link: null, afbeeldingUrl: null })))

console.log('\nKoppelingen:')
await proef('eigen koppeling mag', () =>
  assertSucceeds(setDoc(doc(ik, 'ideaLinks/k1'), { userId: 'ik', ideaA: 'a1', ideaB: 'b6' })))
await proef('koppeling naar zichzelf mag NIET', () =>
  assertFails(setDoc(doc(ik, 'ideaLinks/k2'), { userId: 'ik', ideaA: 'a1', ideaB: 'a1' })))
await proef('andermans koppeling lezen mag NIET', () =>
  assertFails(getDoc(doc(ander, 'ideaLinks/k1'))))

console.log('\nOnbekende collecties:')
await proef('schrijven in een verzonnen collectie mag NIET', () =>
  assertFails(setDoc(doc(ik, 'geheim/x'), { iets: 1 })))

console.log(`\n${geslaagd} proeven geslaagd${process.exitCode ? ' — er zijn fouten' : ''}`)
await omgeving.cleanup()
