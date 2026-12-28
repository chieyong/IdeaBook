import { chromium } from 'playwright-core'
import { execSync } from 'node:child_process'

const PROJECT = 'vonkenboek-test'
const APP = 'http://127.0.0.1:5179'
const AUTH = 'http://127.0.0.1:9099'
const chrome = execSync("find /opt/pw-browsers -maxdepth 3 -name chrome -type f").toString().trim().split('\n')[0]

const browser = await chromium.launch({ executablePath: chrome, args: ['--no-sandbox'] })
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  locale: 'nl-NL',
})
const page = await context.newPage()
const fouten = []
page.on('console', (m) => m.type() === 'error' && fouten.push(m.text()))
page.on('pageerror', (e) => fouten.push('pageerror: ' + e.message))

let geslaagd = 0
const proef = async (naam, fn) => {
  try { await fn(); console.log('  ✓', naam); geslaagd++ }
  catch (f) { console.log('  ✗', naam, '\n     ', String(f.message).split('\n')[0]); process.exitCode = 1 }
}
const gelijk = (a, b, wat) => { if (a !== b) throw new Error(`${wat}: kreeg ${JSON.stringify(a)}, verwachtte ${JSON.stringify(b)}`) }

// BELANGRIJK: getByText matcht ook de waarde van een invoerveld. Daarom kijken
// we altijd naar de weergegeven delen (lijst, tijdlijn, melding), nooit naar de
// hele pagina — anders bewijst een proef niets.
const lijst = () => page.locator('.lijst')
const tijdlijn = () => page.locator('.tijdlijn')
const wachtTot = async (locator, tekst, wat) => {
  try {
    await locator.filter({ hasText: tekst }).first().waitFor({ timeout: 12000 })
  } catch {
    const zichtbaar = (await page.locator('main').innerText()).replace(/\n+/g, ' / ').slice(0, 260)
    throw new Error(`${wat}: "${tekst}" verscheen niet. Scherm: ${zichtbaar}`)
  }
}
// De vormgeving zet titels in hoofdletters, en innerText geeft de weergegeven
// tekst terug. Daarom vergelijken we hoofdletterongevoelig.
const staatIn = async (locator, tekst) =>
  (await locator.innerText()).toLowerCase().includes(tekst.toLowerCase())
// Na het vangen maakt de kaart zichzelf leeg. Typ je daarvoor al verder, dan
// wist die opschoning je tekst weer — wachten tot het veld leeg is.
const wachtTotLeeg = () =>
  page.waitForFunction(
    () => document.querySelector('[aria-label="Nieuw idee"]')?.value === '',
    null,
    { timeout: 12000 },
  )

console.log('\nDemo zonder inloggen:')
// Alles wat naar Firestore gaat telt mee; in de demo hoort dat nul te zijn.
const naarFirestore = []
page.on('request', (r) => /:8080\/|firestore\.googleapis/.test(r.url()) && naarFirestore.push(r.url()))
await page.goto(APP, { waitUntil: 'domcontentloaded' })
await proef('een bezoeker ziet meteen voorbeeldideeën', async () => {
  await wachtTot(lijst(), 'Film van één minuut vanuit een tramraam', 'demo-inbox')
  gelijk(await page.locator('.demobalk').isVisible(), true, 'demobalk')
})
await page.screenshot({ path: `${process.env.SCHERMMAP ?? '.'}/demo-vangen.png` })
await proef('het label Vonk is leesbaar in de lichte weergave', async () => {
  gelijk(await page.locator('.label-vonk').first().evaluate((el) => getComputedStyle(el).color), 'rgb(255, 255, 255)', 'letterkleur')
})
await proef('de voorbeelden volgen de taal', async () => {
  await page.locator('.taalknop button').last().click()
  await wachtTot(lijst(), 'One-minute film shot from a tram window', 'demo-inbox')
  await page.locator('.taalknop button').first().click()
  await wachtTot(lijst(), 'Film van één minuut', 'demo-inbox')
})
await proef('vangen, aanvullen, aanpassen en verwijderen werken', async () => {
  await page.fill('[aria-label="Nieuw idee"]', 'Bezoekersidee')
  await page.keyboard.press('Enter')
  await wachtTot(lijst(), 'Bezoekersidee', 'demo-inbox')
  await page.locator('.idee-kaart').filter({ hasText: 'Bezoekersidee' }).click()
  await page.fill('[aria-label="Nieuw fragment"]', 'Los eindje')
  await page.getByRole('button', { name: /Voeg toe/ }).click()
  await wachtTot(tijdlijn(), 'Los eindje', 'demo-tijdlijn')
  await page.getByRole('button', { name: /Bewerken/ }).click()
  await page.fill('[aria-label="Titel"]', 'Bezoekersidee twee')
  await page.getByRole('button', { name: /Bewaar/ }).click()
  await wachtTot(page.locator('h1'), 'Bezoekersidee twee', 'nieuwe titel')
  await page.getByRole('button', { name: 'Verwijderen' }).click()
  await page.getByRole('button', { name: 'Ja, verwijder' }).click()
  await wachtTot(lijst(), 'Film van één minuut', 'demo-lijst')
  gelijk(await staatIn(lijst(), 'Bezoekersidee'), false, 'verwijderd')
})
await proef('het veld tekent elk idee, en een tik opent het', async () => {
  await page.locator('.balk a').last().click()
  await page.locator('.veld-plant').first().waitFor({ timeout: 12000 })
  gelijk(await page.locator('.veld-plant').count(), 6, 'planten')
  // Een echte klik op het raakvlak: zo merken we ook als er iets overheen ligt.
  const plek = await page.getByRole('button', { name: /^Buurtkaart van goede bankjes/ }).evaluate((el) => {
    el.scrollIntoView({ block: 'center' })
    const { left, top, width, height } = el.getBoundingClientRect()
    return { left: left + width / 2, top: top + height / 2 }
  })
  await page.mouse.click(plek.left, plek.top)
  await wachtTot(page.locator('.veld-kaart'), 'Zon, schaduw of uitzicht?', 'kaartje')
  await page.locator('.veld-kaart a').click()
  await wachtTot(page.locator('h1'), 'Buurtkaart van goede bankjes', 'detail')
})
await proef('terug naar het veld, met filter en tijdlijn', async () => {
  await page.locator('.terug').click()
  await page.locator('.veld-soorten button').first().click()
  await page.waitForFunction(() => document.querySelectorAll('.veld-plant').length === 2, null, { timeout: 12000 })
  await page.locator('.veld-knoppen .chip').last().click()
  await page.locator('.veld-maand').first().waitFor({ timeout: 12000 })
  gelijk(await page.locator('.veld-plant').count(), 2, 'planten op de tijdlijn')
})
await proef('een adres van een onbekend idee geeft niets prijs', async () => {
  await page.goto(APP + '/idee/iets-van-een-ander', { waitUntil: 'domcontentloaded' })
  await wachtTot(page.locator('.fout'), 'Dit idee bestaat niet meer', 'melding')
})
await proef('de demo praat nooit met de database', async () => {
  gelijk(naarFirestore.length, 0, 'verzoeken naar Firestore')
})

console.log('\nInloggen met een e-maillink:')
await page.getByRole('button', { name: 'Inloggen' }).click()
await proef('loginscherm verschijnt', async () =>
  page.getByRole('button', { name: /inloglink/i }).waitFor({ timeout: 15000 }))
await page.fill('input[type=email]', 'chieyong@voorbeeld.nl')
await page.getByRole('button', { name: /inloglink/i }).click()
await page.waitForTimeout(800)
await proef('bevestiging na versturen', async () =>
  gelijk(await page.locator('.melding').first().isVisible(), true, 'melding zichtbaar'))

const codes = await (await fetch(`${AUTH}/emulator/v1/projects/${PROJECT}/oobCodes`)).json()
const oobCode = new URL(codes.oobCodes.at(-1).oobLink).searchParams.get('oobCode')
await proef('emulator heeft een inloglink gegenereerd', () => { if (!oobCode) throw new Error('geen code') })

await page.goto(`${APP}/?apiKey=fake-api-key&oobCode=${encodeURIComponent(oobCode)}&mode=signIn&lang=nl`,
  { waitUntil: 'domcontentloaded' })
await proef('ingelogd en op het vangscherm', async () => {
  await page.waitForSelector('[aria-label="Nieuw idee"]', { timeout: 15000 })
})
await proef('de inloggegevens staan niet meer in de adresbalk', async () => {
  gelijk(page.url().includes('oobCode'), false, 'oobCode opgeruimd')
})

await proef('na het inloggen is er niets meer van de demo te zien', async () => {
  await page.locator('.leeg').waitFor({ timeout: 12000 })
  gelijk(await page.locator('.demobalk').count(), 0, 'demobalk')
  gelijk(await page.locator('.idee-kaart').count(), 0, 'demo-ideeën')
})

console.log('\nVangen:')
await proef('idee vangen met de Vang-knop', async () => {
  await page.fill('[aria-label="Nieuw idee"]', 'App die je dromen ondertitelt')
  await page.fill('[aria-label="Eén zin erbij (optioneel)"]', 'Begint als grap maar blijft hangen.')
  await page.getByRole('button', { name: 'App', exact: true }).click()
  await page.getByRole('button', { name: /Vang/ }).click()
  await wachtTot(lijst(), 'App die je dromen ondertitelt', 'inbox')
  await wachtTotLeeg()
})
await proef('type valt daarna terug op overig', async () => {
  gelijk(await page.getByRole('button', { name: 'Overig', exact: true }).getAttribute('aria-pressed'), 'true', 'Overig actief')
})
await proef('Enter bewaart ook na het kiezen van een type', async () => {
  // Dit faalde eerder: de focus bleef op de chip-knop staan.
  await page.fill('[aria-label="Nieuw idee"]', 'Korte film over een verhuizende vuurtoren')
  await page.getByRole('button', { name: 'Verhaal', exact: true }).click()
  await page.keyboard.press('Enter')
  await wachtTot(lijst(), 'Korte film over een verhuizende vuurtoren', 'inbox')
  await wachtTotLeeg()
})

console.log('\nZoeken en toevoegen aan bestaand idee:')
await proef('zoeken vindt op een deel van de titel', async () => {
  await page.getByRole('button', { name: 'Bestaand idee' }).click()
  await page.fill('[aria-label="Bestaand idee"]', 'Misschien alleen audio opnemen')
  await page.fill('[aria-label="Zoeken"]', 'dromen')
  await page.locator('.zoekresultaat').first().waitFor({ timeout: 12000 })
  gelijk(await staatIn(page.locator('.zoekresultaten'), 'App die je dromen ondertitelt'), true, 'resultaat')
  gelijk(await staatIn(page.locator('.zoekresultaten'), 'vuurtoren'), false, 'alleen de match')
})
await proef('fragment belandt op het gekozen idee', async () => {
  await page.locator('.zoekresultaat').first().click()
  await page.locator('.melding').first().waitFor({ timeout: 12000 })
  gelijk(await staatIn(page.locator('.melding').first(), 'Toegevoegd aan'), true, 'bevestiging')
})

console.log('\nLijst en filters:')
await proef('lijst toont beide ideeën', async () => {
  await page.goto(APP + '/ideeen', { waitUntil: 'domcontentloaded' })
  await wachtTot(lijst(), 'App die je dromen ondertitelt', 'lijst')
  gelijk(await staatIn(lijst(), 'Korte film over een verhuizende vuurtoren'), true, 'film staat er ook')
  gelijk(await page.locator('.idee-kaart').count(), 2, 'aantal kaarten')
})
await proef('filteren op verhaal laat alleen de film over', async () => {
  await page.getByRole('button', { name: 'Verhaal', exact: true }).click()
  await page.waitForFunction(() => document.querySelectorAll('.idee-kaart').length === 1, null, { timeout: 12000 })
  gelijk(await staatIn(lijst(), 'Korte film over een verhuizende vuurtoren'), true, 'de film')
  gelijk(await staatIn(lijst(), 'App die je dromen'), false, 'de app niet')
})
await proef('filteren op ding laat niets over', async () => {
  await page.getByRole('button', { name: 'Ding', exact: true }).click()
  await page.locator('.leeg').waitFor({ timeout: 12000 })
})

console.log('\nDetail en tijdlijn:')
await proef('tijdlijn toont beide fragmenten op volgorde', async () => {
  await page.getByRole('button', { name: 'Alle', exact: true }).first().click()
  await wachtTot(lijst(), 'App die je dromen ondertitelt', 'lijst')
  await page.locator('.idee-kaart').filter({ hasText: 'dromen' }).click()
  await tijdlijn().waitFor({ timeout: 12000 })
  const tekst = await tijdlijn().innerText()
  gelijk(tekst.includes('Begint als grap maar blijft hangen.'), true, 'eerste fragment')
  gelijk(tekst.includes('Misschien alleen audio opnemen'), true, 'tweede fragment')
  gelijk(tekst.indexOf('Begint als grap') < tekst.indexOf('Misschien alleen'), true, 'oudste bovenaan')
})
await proef('fragment toevoegen vanaf de detailpagina', async () => {
  await page.fill('[aria-label="Nieuw fragment"]', 'Derde gedachte: https://example.com/slaap')
  await page.getByRole('button', { name: /Voeg toe/ }).click()
  await wachtTot(tijdlijn(), 'Derde gedachte', 'tijdlijn')
  const keren = (await tijdlijn().innerText()).split('https://example.com/slaap').length - 1
  gelijk(keren, 1, 'URL staat precies een keer (geen dubbele link)')
})
await page.screenshot({ path: `${process.env.SCHERMMAP ?? '.'}/firebase-detail.png`, fullPage: true })

console.log('\nEen idee aanpassen:')
await proef('type wijzigen van app naar ding', async () => {
  await page.getByRole('button', { name: /Bewerken/ }).click()
  await page.getByRole('button', { name: 'Ding', exact: true }).click()
  await page.getByRole('button', { name: /Bewaar/ }).click()
  await page.locator('.melding').first().waitFor({ timeout: 12000 })
  // De kop toont de typecode; DNG hoort er nu te staan in plaats van APP.
  await page.waitForFunction(
    () => document.querySelector('main')?.innerText.includes('DNG'),
    null,
    { timeout: 12000 },
  )
})
await proef('de wijziging staat er na herladen nog steeds', async () => {
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.waitForFunction(
    () => document.querySelector('main')?.innerText.includes('DNG'),
    null,
    { timeout: 12000 },
  )
})
await proef('en het filter op de lijst volgt mee', async () => {
  await page.goto(APP + '/ideeen', { waitUntil: 'domcontentloaded' })
  await page.getByRole('button', { name: 'Ding', exact: true }).click()
  await wachtTot(lijst(), 'App die je dromen ondertitelt', 'lijst')
})

await proef('type wijzigen naar beeld wordt bewaard', async () => {
  await page.locator('.idee-kaart').filter({ hasText: 'dromen' }).click()
  await page.getByRole('button', { name: /Bewerken/ }).click()
  await page.getByRole('button', { name: 'Beeld', exact: true }).click()
  await page.getByRole('button', { name: /Bewaar/ }).click()
  await page.locator('.melding').first().waitFor({ timeout: 12000 })
  await page.goto(APP + '/ideeen', { waitUntil: 'domcontentloaded' })
  await page.getByRole('button', { name: 'Beeld', exact: true }).click()
  await wachtTot(lijst(), 'App die je dromen ondertitelt', 'lijst')
})

console.log('\nGeen idee mag onzichtbaar worden:')
await proef('idee zonder tijdstempel blijft zichtbaar', async () => {
  // Firebase bewaart de sessie in IndexedDB; de uid halen we bij de emulator op.
  const accounts = await (await fetch(
    `${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:query`,
    { method: 'POST', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }, body: '{}' },
  )).json()
  const uid = accounts.userInfo?.[0]?.localId
  if (!uid) throw new Error('geen ingelogde gebruiker gevonden bij de emulator')
  const antwoord = await fetch(
    `http://127.0.0.1:8080/v1/projects/${PROJECT}/databases/(default)/documents/ideas`,
    // "Bearer owner" omzeilt de regels: dit document hoort juist incompleet te
    // zijn, zoals geimporteerde data dat kan zijn.
    { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' },
      body: JSON.stringify({ fields: {
        userId: { stringValue: uid },
        titel: { stringValue: 'Oud idee zonder tijdstempel' },
        type: { stringValue: 'overig' }, status: { stringValue: 'vonk' },
        tags: { arrayValue: { values: [] } },
      } }) })
  if (!antwoord.ok) throw new Error('kon testdocument niet schrijven: ' + antwoord.status)
  await page.goto(APP + '/ideeen', { waitUntil: 'domcontentloaded' })
  await wachtTot(lijst(), 'Oud idee zonder tijdstempel', 'lijst')
})

await proef('het veld toont de eigen ideeën, ook zonder tijdstempel', async () => {
  await page.goto(APP + '/veld?als=tijdlijn', { waitUntil: 'domcontentloaded' })
  await page.locator('.veld-plant').first().waitFor({ timeout: 12000 })
  gelijk(await page.getByRole('button', { name: /^Oud idee zonder tijdstempel/ }).count(), 1, 'plant zonder tijdstempel')
  await page.getByRole('button', { name: /^App die je dromen ondertitelt/ }).evaluate((el) => el.click())
  gelijk((await page.locator('.veld-kaart-tekst').innerText()).length > 0, true, 'fragment op het kaartje')
})

console.log('\nAfsluiten:')
await proef('herladen houdt je ingelogd en toont de data', async () => {
  await page.goto(APP, { waitUntil: 'domcontentloaded' })
  await wachtTot(lijst(), 'App die je dromen ondertitelt', 'inbox')
})
await proef('uitloggen via de accountpagina', async () => {
  await page.goto(APP + '/account', { waitUntil: 'domcontentloaded' })
  await page.getByRole('button', { name: /Uitloggen/i }).click()
  await page.getByRole('button', { name: /inloglink/i }).waitFor({ timeout: 12000 })
})
// Het Google-venster zelf heeft echt internet nodig; hier proeven we wat voor de
// ideeën telt: hetzelfde adres via Google moet hetzelfde account opleveren.
await proef('Google op hetzelfde adres is hetzelfde account', async () => {
  await page.screenshot({ path: `${process.env.SCHERMMAP ?? '.'}/login.png` })
  gelijk(await page.getByRole('button', { name: 'Inloggen met Google' }).isVisible(), true, 'Google-knop')
  const vraag = async (pad, inhoud) => (await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/${pad}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' },
    body: JSON.stringify(inhoud),
  })).json()
  const eerst = (await vraag(`projects/${PROJECT}/accounts:query`, {})).userInfo
  const idToken = JSON.stringify({ sub: 'google-1', email: 'chieyong@voorbeeld.nl', email_verified: true })
  const google = await vraag('accounts:signInWithIdp?key=fake-api-key', {
    postBody: `id_token=${encodeURIComponent(idToken)}&providerId=google.com`,
    requestUri: 'http://localhost',
    returnSecureToken: true,
    returnIdpCredential: true,
  })
  gelijk(eerst.length, 1, 'aantal accounts vooraf')
  gelijk(google.localId, eerst[0].localId, 'account-id')
})
await proef('daarna blijft het loginscherm staan, met de demo op verzoek', async () => {
  await page.goto(APP, { waitUntil: 'domcontentloaded' })
  await page.getByRole('button', { name: 'Bekijk de demo' }).click()
  await wachtTot(lijst(), 'Film van één minuut', 'demo-inbox')
  gelijk(await staatIn(lijst(), 'App die je dromen'), false, 'eigen idee in de demo')
})
await proef('de taalschakelaar zet de app op Engels', async () => {
  await page.goto(APP, { waitUntil: 'domcontentloaded' })
  await page.getByRole('button', { name: /inloglink/i }).waitFor({ timeout: 12000 })
  await page.locator('.taalknop button').last().click()
  await page.getByRole('button', { name: /Email me a link/i }).waitFor({ timeout: 12000 })
})

console.log(`\n${geslaagd} proeven geslaagd${process.exitCode ? ' — er zijn fouten' : ''}`)
console.log('console-fouten:', fouten.length ? fouten.slice(0, 5) : 'geen')
await browser.close()
