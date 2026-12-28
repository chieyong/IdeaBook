# SparkBook

Een persoonlijke app om ideeen vast te leggen: app-ideeen, korte films,
projectjes. Het uitgangspunt: **vangen moet binnen vijf seconden kunnen, ordenen
komt later.** Bij het invoeren vraagt de app nooit om structuur.

React + Vite - Firebase (Firestore, Auth met e-maillink) - PWA - Firebase Hosting.

## Wat er nu in zit (fase 1)

- **Vangen** — één veld voor je idee, optioneel één zin erbij. Enter bewaart meteen.
- **Type met één tik** — App, Verhaal, Beeld, Ding of Overig; standaard is `overig`.
- **Toevoegen aan bestaand idee** — zoek op titel en je tekst wordt een fragment op dat idee.
- **Inbox** — alles wat je vangt krijgt status `vonk` en verschijnt op het startscherm.
- **Overzicht** — alle ideeën, te filteren op type en status.
- **Veld** — al je ideeën als inktplanten, met het penseel van Kizashi. Elk type
  heeft zijn eigen blad, elk blad is een fragment, het hart toont de status. Ook
  als tijdlijn per maand. `penseel.js` tekent, `veld.js` bepaalt de plek.
- **Detailpagina** — tijdlijn van losse fragmenten, met een veld om er een bij te zetten.
- **Aanpassen, archiveren, verwijderen** — titel, type en status wijzigen; archiveren
  haalt een idee uit de lijst zonder het kwijt te raken; verwijderen vraagt eerst.
- **Inloggen met een e-maillink** — geen wachtwoord te onthouden. Lees wel
  *Inloggen en de webapp op je telefoon* hieronder; daar zit een addertje.
- **Demo zonder inloggen** — wie niet is ingelogd ziet verzonnen ideeën om mee te
  spelen. Die staan in `src/lib/demo.js`, alleen in het geheugen: de demo raakt
  Firestore niet aan en herladen zet alles terug. Op een apparaat waar je eerder
  inlogde verschijnt het loginscherm, zodat je niet per ongeluk in de demo vangt.
- **Nederlands of Engels** — te wisselen met NL | EN in de merkbalk; de keuze
  blijft bewaard en zonder keuze volgt de app de taal van je apparaat.
- **Aanloop** — een korte filmleader bij het openen: dradenkruis, veeg en aftelling.
- **PWA** — manifest en service worker, dus installeerbaar op je homescreen.
- **Licht of donker** — volgt je systeem, of je zet het vast op licht of donker
  bij *Account → Weergave*. Mobile-first.
- **Retro-vormgeving** — brede mono-displayletters, papier-en-inkt palet, omgekeerde panelen.

Fase 2 (sjablonen, tags, scores, matrix) en fase 3 (review, herontdek, koppelen)
zitten er nog niet in; het datamodel houdt er wel al rekening mee. Fragmenten zijn
nog niet los te wijzigen of te verwijderen.
- **Offline bruikbaar** — Firestore bewaart alles lokaal en synchroniseert later.

## Zelf opstarten

```bash
npm install
cp .env.example .env     # vul je Firebase-gegevens in
npm run dev
```

## Wat je in Firebase instelt

Het project is `sparkbook-71d25`; dat staat in `.firebaserc`.

1. **Web-app toevoegen** in de console (het `</>`-icoon). De zes waarden die je
   dan krijgt gaan in je `.env` — zie `.env.example`. Je hoeft het codefragment
   uit de console niet over te nemen: `src/lib/firebase.js` bouwt de configuratie
   zelf op uit die variabelen. Ze mogen in de frontend staan, ook de `apiKey`:
   die identificeert alleen je project en zit in elke uitgeleverde bundel.
2. **Firestore aanzetten** — *Build - Firestore Database - Create database*,
   productiemodus. De locatie kun je later niet meer wijzigen.
3. **Auth aanzetten** — *Build - Authentication - Sign-in method - Email/Password*,
   en daarbinnen ook **Email link (passwordless sign-in)**. Die tweede schakelaar
   wordt makkelijk vergeten; zonder dat doet de inloglink niets. Zet ook **Google**
   aan, voor de knop *Inloggen met Google*.
4. **Toegestane domeinen** — *Authentication - Settings - Authorized domains*.
   `localhost` staat er standaard; zet `sparkbook.vizcraft.nl` erbij. Elk adres waarop
   de app draait moet hier staan, anders weigert Firebase de inloglink.
5. **Regels en indexen publiceren:**

   ```bash
   npx firebase-tools login
   npx firebase-tools deploy --only firestore
   ```

   Doe dit **voordat** je de app in gebruik neemt — zonder gepubliceerde
   `firestore.rules` staat je database open voor iedereen die het project-id kent,
   en dat id zit in de bundel.

   Liever zonder terminal? Plak de inhoud van `firestore.rules` in de regeleditor
   in de console en klik *Publish*. Dat levert hetzelfde op.

## Live zetten

Een push naar `main` bouwt de app en zet hem op Firebase Hosting, via
`.github/workflows/deploy.yml`. Een pull request krijgt een eigen preview-adres.
De workflow gebruikt het GitHub-secret `FIREBASE_SERVICE_ACCOUNT`; de zes
configuratiewaarden voor de build staan in `.env.production`.

De workflow zet alleen de site live. Wijzig je `firestore.rules`, publiceer die
dan apart (zie stap 5 hierboven), en doe dat voordat de app live gaat.

## Je ideeen uit Supabase overzetten

Dit project draaide eerst op Supabase. Zit daar nog data in, zet die dan over
voordat je dat project opheft:

```bash
SUPABASE_URL=https://jkiipthtwgzpvoagyqte.supabase.co \
SUPABASE_SERVICE_ROLE_KEY=sb_secret_... \
GOOGLE_APPLICATION_CREDENTIALS=./serviceaccount.json \
node scripts/migreer-naar-firebase.mjs --email jij@voorbeeld.nl
```

Standaard is dit een **proefronde**: je ziet wat er zou gebeuren en er wordt niets
geschreven. Voeg `--schrijf` toe om door te zetten. Log eerst een keer in de app
in, anders bestaat je Firebase-account nog niet.

De service-accountsleutel haal je op bij *Project settings - Service accounts*.
De Supabase-sleutel is de **secret key** (`sb_secret_...`) onder *Project
Settings - API Keys*; in het oude sleutelsysteem heette die `service_role`. Niet
de publishable key: die respecteert Row Level Security en levert dus niets op.
Beide sleutels horen alleen in dit lokale script:
niet in `.env`, nooit in de frontend. Ze staan in `.gitignore`.

Het script houdt de Supabase-id's aan als Firestore-id's, dus je kunt het opnieuw
draaien zonder dubbele ideeen te krijgen.

## Proeven draaien

Alles draait tegen de Firebase-emulators; je echte project wordt niet aangeraakt.
Java is vereist, want de Firestore-emulator draait op de JVM.

```bash
npm test              # alles
npm run test:regels   # alleen de beveiligingsregels (snel)
npm run test:e2e      # de hele app in een echte browser
npm run test:migratie # de omzetting van Supabase-velden
```

De regelproeven controleren dat niemand bij andermans ideeen kan en dat de
validatie klopt. De e2e-proeven doorlopen inloggen, vangen, zoeken, filteren en
de tijdlijn in een echte browser, met de regels actief.

## Structuur

```
src/
  components/   VangenKaart, IdeeKaart, TypeChips, Balk, GroeiVeld, Leader, TaalKnop
  context/      AuthContext (inloggen met een e-maillink), TaalContext, ThemaContext
  lib/          firebase-client, datatoegang (ideeen.js), penseel, veld, constanten, datum, teksten
  pages/        Vangen, Lijst, Veld, Detail, Login, Account, Instellen
test/           beveiligingsregels, end-to-end, migratie
firestore.rules         wie wat mag, en wat een geldig idee is
firestore.indexes.json  de samengestelde indexen
firebase.json           hosting, emulators en de verwijzing naar de regels
.firebaserc             het project waar deployen naartoe gaat
supabase/
  migrations/   het oude Postgres-schema, als naslag bij de migratie
public/
  fonts/        Martian Mono + Space Grotesk (OFL), meegeleverd voor offline gebruik
  icons/        PWA-iconen
scripts/
  genereer-iconen.mjs        tekent het leadermerk als PWA-iconen
  migreer-naar-firebase.mjs  haalt je data uit Supabase
```

## Inloggen en de webapp op je telefoon

Inloggen gaat met een link in je mail: je vult je adres in, klikt de link, klaar.
Geen wachtwoord om te onthouden of te verliezen.

**Let op bij de webapp op je beginscherm.** Op iOS heeft een webapp op je
beginscherm zijn eigen opslag, los van Safari. Klik je de inloglink in je mail,
dan opent die in Safari en landt je sessie daar — de webapp ziet er niets van en
vraagt bij de volgende keer openen opnieuw om een link.

In de praktijk valt dat mee zolang je ingelogd blijft: Firebase vernieuwt je
sessie vanzelf en je hoeft dus zelden opnieuw in te loggen. Maar gebeurt het
toch, log dan in vanuit de webapp zelf en open de link op datzelfde apparaat.
Lukt dat niet, dan vraagt de app om je e-mailadres ter bevestiging en kun je de
sessie alsnog in de webapp zetten.

Wil je hier helemaal geen last van hebben, dan is inloggen met een wachtwoord de
oplossing: dat vul je in de app zelf in, dus de sessie komt meteen op de goede
plek terecht. Firebase ondersteunt dat naast de e-maillink.

## Archiveren, aanpassen, verwijderen

Alledrie gaan via de detailpagina. `firestore.rules` staat `update` en `delete`
toe aan de eigenaar, en `ideeen.js` had `werkIdeeBij` en `verwijderIdee` al
klaarliggen.

- **Aanpassen** zet titel, type en status in één update. Annuleren gooit het
  concept weg zonder de database aan te raken, en een lege titel wordt
  tegengehouden voordat er iets verstuurd wordt (de regels eisen er ook een).
- **Archiveren** is de status `kerkhof`, die `haalIdeeen` al uit de gewone lijst
  filtert. Terughalen zet hem op `verkennen` — de vorige status wordt niet
  bewaard. In de UI heet die status "Archief"; de waarde in de database blijft
  `kerkhof`, zodat bestaande rijen kloppen.
- **Verwijderen** vraagt eerst, in de pagina zelf. Het is definitief. Firestore
  kent geen `on delete cascade`, dus `verwijderIdee` ruimt de fragmenten en
  koppelingen zelf op, in één batch met het idee.

Gearchiveerde ideeën vind je terug via het statusfilter op de archiefpagina.

## Thema

Standaard volgt de app `prefers-color-scheme`. Bij *Account → Weergave* kun je
licht of donker vastzetten; dat zet `data-thema` op `<html>` en wordt onthouden
in `localStorage`.

De CSS regelt dat met één bron voor het donkere palet, die op twee manieren
geldt: `@media (prefers-color-scheme: dark) :root:not([data-thema='licht'])` en
`:root[data-thema='donker']`. Zonder preprocessor is dat blok nu eenmaal twee
keer nodig — daarom staan alle schemagebonden kleuren als variabele in dat ene
blok, en niet verspreid over de stylesheet.

Twee dingen die er makkelijk af vallen bij een wijziging:

- `index.html` zet `data-thema` al vóór de eerste verf met een klein scriptje.
  Zonder dat flitst het systeemthema ~40ms door bij wie licht of donker heeft
  vastgezet. De opslagsleutel staat daar én in `ThemaContext.jsx`.
- De `theme-color` van de statusbalk staat als twee mediaregels in `index.html`.
  Zet je het thema vast, dan plaatst `ThemaContext` er een derde vooraan die
  altijd wint; bij "Systeem" wordt die weer weggehaald.

## Taal

Alle zichtbare tekst staat in `src/lib/teksten.js`, per taal, met platte sleutels
als `vangen.inbox`. Componenten halen hem op met `t('sleutel')` uit
`useTaal()`. Geen bibliotheek: het zijn twee talen en een handvol sleutels.

- De keuze staat in `localStorage` en valt anders terug op `navigator.language`.
- `document.documentElement.lang` volgt mee, en datums ook: `datum.js` maakt zijn
  `Intl`-formatters per taal (`nl-NL` en `en-GB`).
- Statussen en types staan als waarde in de database (`vonk`, `app`) en krijgen
  hun label uit de vertaaltabel. De opgeslagen waarden veranderen dus nooit mee:
  Verhaal staat als `film` in de database en Ding als `project`.

Een derde taal toevoegen is: een blok bijzetten in `teksten.js`, de code in
`TALEN` en `LOCALES` zetten, klaar.

## Vormgeving

De look is retro-technisch: alsof de app op een apparaat uit de jaren tachtig
draait. Alles zit in `src/styles.css`, er is geen CSS-framework.

- **Letters** — `Martian Mono` (breed, blokkerig, variabel in gewicht én breedte)
  voor koppen, knoppen en labels; `Space Grotesk` voor lopende tekst. Beide staan
  als woff2 in `public/fonts/` met een `@font-face` bovenaan de stylesheet, zodat
  de app offline werkt en er geen verzoek naar een derde partij gaat. Ze vallen
  onder de SIL Open Font License 1.1 (zie `public/fonts/LICENSE.txt`).
- **Palet** — papier (warm beige) en inkt (bijna zwart), met `--diep` als het
  omgekeerde vlak: donker op licht, licht op donker. In donkere modus draaien
  beide om, zodat het contrastpaneel altijd blijft werken. `--vonk` is het enige
  accent en wordt spaarzaam gebruikt.
- **Terugkerende elementen** — de `.stempel` (klein, gesperd, in hoofdletters),
  volgnummers op kaarten (`01`, `02`), het typeplaatje op de detailpagina
  (`.specs`), de ronde actieknop (`.knop-rond`) en de kop die naar onderen
  uitdooft (`.hero-titel .vaag` / `.vager`).
- **Aanloop en icoon** — beide gebruiken hetzelfde leadermerk: een ring met een
  dradenkruis dat tot de rand doorloopt en een rondgaande veeg in `--vonk`. De
  aanloop (`Leader.jsx`) telt af van 3 en duurt ongeveer 1,3 seconde. Hij speelt
  één keer per keer dat de app geladen wordt, is met één tik over te slaan, en
  wordt bij `prefers-reduced-motion` helemaal niet getoond. De app rendert er
  ondertussen al achter, dus hij vertraagt het laden niet — alleen het zicht
  erop. Korter of weg? Pas `TIK`, `MERK` en `UITDOVEN` boven in `Leader.jsx` aan,
  of haal `<Leader />` uit `App.jsx`.
- **Toegankelijkheid** — de uitdovende kop blijft leesbaar (52% en 32% dekking),
  animaties respecteren `prefers-reduced-motion` en focus blijft zichtbaar.

## Hoe het datamodel in Firestore zit

- **`ideas`** — een document per idee, met de velden in camelCase (`createdAt`).
  De oude Postgres-enums zijn gewone strings; dat ze geldig blijven bewaken de
  regels.
- **`ideas/{id}/fragments`** — de tijdlijn als subcollectie. Elk fragment draagt
  ook `userId`, zodat de regels zonder omweg werken.
- **`ideaLinks`** — koppelingen tussen ideeen, voor fase 3.
- **`firestore.rules`** doet wat in Postgres twee dingen waren: Row Level
  Security, en de `CHECK`-constraints op de enums en de titellengte.
- **De trigger op `updated_at`** is een batch-schrijfactie geworden: een nieuw
  fragment en het bijwerken van het idee gaan in een keer.

Twee dingen werken bewust anders dan je van een database zou verwachten:

- **Sorteren en zoeken gebeuren in de app, niet in de query.** Firestore kan geen
  "bevat"-zoekopdracht, dus zoeken op een deel van een titel moet lokaal. En een
  `orderBy` in de query is ronduit gevaarlijk: een document waarin dat veld
  ontbreekt verdwijnt dan zonder foutmelding uit de resultaten. Voor een app die
  je ideeen moet bewaren is dat de slechtst denkbare faalwijze.
- **Elke query filtert op `userId`.** Niet alleen voor de netheid: Firestore staat
  het uitlezen van een collectie pas toe als de query zelf garandeert dat er
  uitsluitend toegestane documenten terugkomen.
