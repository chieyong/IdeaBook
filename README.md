# Vonkenboek

Een persoonlijke app om ideeën vast te leggen: app-ideeën, korte films, projectjes.
Het uitgangspunt: **vangen moet binnen vijf seconden kunnen, ordenen komt later.**
Bij het invoeren vraagt de app nooit om structuur.

React + Vite · Firebase (Firestore, Auth met e-maillink) · PWA · Netlify.

## Wat er nu in zit (fase 1)

- **Vangen** — één veld voor je idee, optioneel één zin erbij. Enter bewaart meteen.
- **Type met één tik** — App, Film, Project of Overig; standaard is `overig`.
- **Toevoegen aan bestaand idee** — zoek op titel en je tekst wordt een fragment op dat idee.
- **Inbox** — alles wat je vangt krijgt status `vonk` en verschijnt op het startscherm.
- **Overzicht** — alle ideeën, te filteren op type en status.
- **Detailpagina** — tijdlijn van losse fragmenten, met een veld om er een bij te zetten.
- **PWA** — manifest en service worker, dus installeerbaar op je homescreen.
- **Offline bruikbaar** — Firestore bewaart alles lokaal en synchroniseert later.
- Licht en donker thema via `prefers-color-scheme`, mobile-first.

Fase 2 (sjablonen, status, tags, scores, matrix) en fase 3 (review, herontdek,
kerkhof, koppelen) zitten er nog niet in; het datamodel houdt er wel al rekening mee.

## Zelf opstarten

```bash
npm install
cp .env.example .env     # vul je Firebase-gegevens in
npm run dev
```

## Wat je in Firebase instelt

1. **Project aanmaken** op [console.firebase.google.com](https://console.firebase.google.com).
2. **Web-app toevoegen** (het `</>`-icoon). De zes waarden die je dan krijgt, gaan
   in je `.env` — zie `.env.example`. Je hoeft het codefragment uit de console
   niet over te nemen: `src/lib/firebase.js` bouwt de configuratie zelf op uit
   die variabelen. De waarden mogen in de frontend staan, ook de `apiKey`: die
   identificeert alleen je project en zit in elke uitgeleverde bundel. De
   beveiliging zit in `firestore.rules` en in de toegestane domeinen.
3. **Firestore aanzetten** — *Build → Firestore Database → Create database*.
   Kies productiemodus; de regels zetten we hierna zelf.
4. **Auth aanzetten** — *Build → Authentication → Sign-in method → Email/Password*.
   Zet daar **Email link (passwordless sign-in)** aan. Een wachtwoord heb je niet nodig.
5. **Toegestane domeinen** — *Authentication → Settings → Authorized domains*.
   `localhost` staat er standaard; voeg je Netlify-domein toe. Elk adres waarop de
   app draait moet hier staan, anders weigert Firebase de inloglink.
6. **Regels en indexen publiceren:**

   ```bash
   npx firebase-tools login
   npx firebase-tools deploy --only firestore
   ```

   Het project (`sparkbook-71d25`) staat in `.firebaserc`, dus `--project` hoeft niet.

   Dat zet `firestore.rules` en `firestore.indexes.json` live. **Doe dit vóór je
   de app in gebruik neemt** — zonder die regels staat je database open.

## Wat je in Netlify instelt

Build command en publish directory staan al in `netlify.toml`. Zet bij
*Site configuration → Environment variables* dezelfde zes variabelen als in je
`.env`. Ze worden tijdens de build ingebakken, dus na het wijzigen ervan moet je
opnieuw deployen. Vergeet daarna niet je Netlify-domein toe te voegen bij de
toegestane domeinen in Firebase (stap 5).

## Je ideeën uit Supabase overzetten

Dit project draaide eerst op Supabase. Zit daar nog data in, zet die dan over
vóór je het Supabase-project opheft:

```bash
SUPABASE_URL=https://jkiipthtwgzpvoagyqte.supabase.co \
SUPABASE_SERVICE_ROLE_KEY=... \
GOOGLE_APPLICATION_CREDENTIALS=./serviceaccount.json \
node scripts/migreer-naar-firebase.mjs --email jij@voorbeeld.nl
```

Standaard is dit een **proefronde**: je ziet wat er zou gebeuren en er wordt niets
geschreven. Voeg `--schrijf` toe om door te zetten. Log eerst één keer in de app
in, anders bestaat je Firebase-account nog niet.

De service-accountsleutel haal je op bij *Project settings → Service accounts →
Generate new private key*. Die sleutel en de Supabase `service_role` key horen
**alleen** in dit lokale script: niet in `.env`, niet bij Netlify, nooit in de
frontend. Ze staan in `.gitignore`.

Het script houdt de Supabase-id's aan als Firestore-id's, dus je kunt het
opnieuw draaien zonder dubbele ideeën te krijgen.

## Proeven draaien

Alles draait tegen de Firebase-emulators; je echte project wordt niet aangeraakt.
Java is vereist (de Firestore-emulator draait op de JVM).

```bash
npm test              # alles
npm run test:regels   # alleen de beveiligingsregels (snel)
npm run test:e2e      # de hele app in een echte browser
npm run test:migratie # de omzetting van Supabase-velden
```

De regelproeven controleren dat niemand bij andermans ideeën kan en dat de
validatie klopt. De e2e-proeven doorlopen inloggen, vangen, zoeken, filteren en
de tijdlijn in een echte browser, mét de regels actief.

## Structuur

```
src/
  components/   VangenKaart, IdeeKaart, TypeChips, Balk, GroeiVeld
  context/      AuthContext (inloggen met een e-maillink)
  lib/          firebase-client, datatoegang (ideeen.js), constanten, datumopmaak
  pages/        Vangen, Lijst, Detail, Login, Instellen
test/           beveiligingsregels, end-to-end, migratie
scripts/
  genereer-iconen.mjs        maakt de PWA-iconen opnieuw
  migreer-naar-firebase.mjs  haalt je data uit Supabase
firestore.rules              wie wat mag, en wat een geldig idee is
firestore.indexes.json       de samengestelde indexen
supabase/migrations/         het oude Postgres-schema, als naslag bij de migratie
```

## Hoe het datamodel naar Firestore is vertaald

- **`idea` → de collectie `ideas`**, met de velden in camelCase (`createdAt` in
  plaats van `created_at`). De Postgres-enums zijn gewone strings geworden; dat
  ze geldig blijven, bewaken `firestore.rules`.
- **`fragment` → een subcollectie `ideas/{id}/fragments`.** Elk fragment draagt
  ook `userId`, zodat de regels zonder omweg werken.
- **`idea_link` → de collectie `ideaLinks`.**
- **Row Level Security → `firestore.rules`.** Die vervangen ook de
  `CHECK`-constraints: Firestore heeft geen enums of lengtegrenzen.
- **De trigger op `updated_at`** is nu een batch-schrijfactie: een nieuw fragment
  en het bijwerken van het idee gaan in één keer.
- **`ON DELETE CASCADE` bestaat niet in Firestore.** Een idee verwijderen ruimt
  daarom expliciet de fragmenten en koppelingen op.

Twee dingen werken bewust anders dan je van een database zou verwachten:

- **Sorteren en zoeken gebeuren in de app, niet in de query.** Firestore kan geen
  "bevat"-zoekopdracht, dus zoeken op een deel van een titel moet lokaal. En een
  `orderBy` in de query is ronduit gevaarlijk: een document waarin dat veld
  ontbreekt verdwijnt dan zonder foutmelding uit de resultaten. Voor een app die
  je ideeën moet bewaren is dat de slechtst denkbare faalwijze, dus sorteren we
  zelf. Voor een persoonlijke verzameling is dat ook gewoon sneller.
- **Elke query filtert op `userId`.** Niet alleen voor de netheid: Firestore staat
  het uitlezen van een collectie pas toe als de query zelf garandeert dat er
  uitsluitend toegestane documenten terugkomen.
