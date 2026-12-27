/**
 * Alle zichtbare tekst, per taal. Bewust kort gehouden: de app legt zichzelf
 * niet uit, hij laat zich gebruiken.
 *
 * Sleutels zijn plat en met punten gegroepeerd. {n} wordt vervangen door een
 * meegegeven waarde.
 */
export const TALEN = ['nl', 'en']

export const LOCALES = { nl: 'nl-NL', en: 'en-GB' }

const nl = {
  'nav.vangen': 'Vangen',
  'nav.ideeen': 'Ideeën',
  'algemeen.laden': 'Laden…',
  'algemeen.geduld': 'Even geduld…',

  'vangen.kop1': 'Vang',
  'vangen.kop2': 'elke',
  'vangen.kop3': 'vonk',
  'vangen.inbox': 'Inbox',
  'vangen.alles': 'Alles bekijken',
  'vangen.leeg': 'Nog niets',

  'kaart.nieuw': 'Nieuw idee',
  'kaart.bestaand': 'Bestaand idee',
  'kaart.rec': 'Rec',
  'kaart.type': 'Type',
  'kaart.zoeken': 'Zoeken',
  'kaart.titelNieuw': 'Wat schiet je te binnen?',
  'kaart.titelBestaand': 'Wat wil je toevoegen?',
  'kaart.zin': 'Eén zin erbij (optioneel)',
  'kaart.enter': 'Enter bewaart',
  'kaart.vang': '— Vang',
  'kaart.zoekPlaceholder': 'Zoek op titel…',
  'kaart.nietsGevonden': 'Niets gevonden',
  'kaart.gevangen': 'Gevangen:',
  'kaart.toegevoegd': 'Toegevoegd aan',
  'kaart.geopend': 'Geopend:',

  'lijst.kop1': 'Alle',
  'lijst.kop2': 'ideeën',
  'lijst.eenheid': 'ideeën',
  'lijst.leeg': 'Geen ideeën met dit filter',
  'filter.type': 'Type',
  'filter.status': 'Status',
  'filter.alle': 'Alle',
  'filter.actief': 'Actief',

  'detail.bewerken': 'Bewerken',
  'detail.bewaar': '— Bewaar',
  'detail.bewaren': 'Bewaren…',
  'detail.annuleer': 'Annuleren',
  'detail.titelVeld': 'Titel',
  'detail.statusVeld': 'Status',
  'detail.archiveer': 'Archiveren',
  'detail.terughalen': 'Terughalen',
  'detail.verwijder': 'Verwijderen',
  'detail.zeker': 'Zeker weten? Ook alle fragmenten. Dit kan niet terug.',
  'detail.jaVerwijder': 'Ja, verwijder',
  'detail.nee': 'Nee',
  'detail.opgeslagen': 'Opgeslagen',
  'detail.gearchiveerd': 'Gearchiveerd',
  'detail.teruggehaald': 'Teruggehaald',
  'detail.titelLeeg': 'Een idee heeft een titel nodig.',
  'detail.terug': '← Alle ideeën',
  'detail.idee': 'Idee',
  'detail.status': 'Status',
  'detail.type': 'Type',
  'detail.fragmenten': 'Fragmenten',
  'detail.gevangen': 'Gevangen',
  'detail.nieuwFragment': 'Nieuw fragment',
  'detail.fragmentPlaceholder': 'Een gedachte, een link…',
  'detail.voegToe': '— Voeg toe',
  'detail.tijdlijn': 'Tijdlijn',
  'detail.leeg': 'Nog niets',
  'detail.weg': 'Dit idee bestaat niet meer.',

  'weergave.kop': 'Weergave',
  'weergave.thema': 'Thema',
  'weergave.taal': 'Taal',
  'thema.systeem': 'Systeem',
  'thema.licht': 'Licht',
  'thema.donker': 'Donker',
  'account.terug': '← Vangen',
  'account.uitloggen': 'Uitloggen',
  'account.account': 'Account',


  'login.tagline': 'Vang je ideeën binnen vijf seconden.',
  'login.email': 'E-mailadres',
  'login.bezig': 'Inloggen…',
  'login.link': 'Stuur een inloglink',
  'login.vulEmail': 'Vul eerst je e-mailadres in.',
  'login.linkVerstuurd': 'Check je mail voor de inloglink.',
  'login.bevestigEmail': 'Je opent de link op een ander apparaat. Vul je e-mailadres nog een keer in.',
  'login.bevestigKnop': 'Bevestig en log in',
  'login.geenWachtwoord': 'Geen wachtwoord nodig. Je krijgt een link in je mail.',
  'login.demo': 'Bekijk de demo',

  'demo.kop': 'Demo',
  'demo.uitleg': 'Verzonnen ideeën. Probeer gerust, er wordt niets bewaard.',
  'demo.inloggen': 'Inloggen',


  'instellen.kop1': 'Bijna',
  'instellen.kop2': 'klaar',
  'instellen.uitleg': 'SparkBook mist de verbinding met Firebase. Zet dit in je .env:',
  'instellen.netlify': 'Netlify needs the same values under Environment variables.',

  'type.app': 'App',
  'type.film': 'Verhaal',
  'type.beeld': 'Beeld',
  'type.project': 'Ding',
  'type.overig': 'Overig',

  'status.vonk': 'Vonk',
  'status.verkennen': 'Verkennen',
  'status.uitwerken': 'Uitwerken',
  'status.geparkeerd': 'Geparkeerd',
  'status.gedaan': 'Gedaan',
  'status.kerkhof': 'Archief',
}

const en = {
  'nav.vangen': 'Capture',
  'nav.ideeen': 'Ideas',
  'algemeen.laden': 'Loading…',
  'algemeen.geduld': 'One moment…',

  'vangen.kop1': 'Catch',
  'vangen.kop2': 'every',
  'vangen.kop3': 'spark',
  'vangen.inbox': 'Inbox',
  'vangen.alles': 'View all',
  'vangen.leeg': 'Nothing yet',

  'kaart.nieuw': 'New idea',
  'kaart.bestaand': 'Existing idea',
  'kaart.rec': 'Rec',
  'kaart.type': 'Type',
  'kaart.zoeken': 'Search',
  'kaart.titelNieuw': 'What just came to mind?',
  'kaart.titelBestaand': 'What do you want to add?',
  'kaart.zin': 'One more line (optional)',
  'kaart.enter': 'Enter saves',
  'kaart.vang': '— Catch',
  'kaart.zoekPlaceholder': 'Search by title…',
  'kaart.nietsGevonden': 'Nothing found',
  'kaart.gevangen': 'Caught:',
  'kaart.toegevoegd': 'Added to',
  'kaart.geopend': 'Opened:',

  'lijst.kop1': 'All',
  'lijst.kop2': 'ideas',
  'lijst.eenheid': 'ideas',
  'lijst.leeg': 'No ideas match this filter',
  'filter.type': 'Type',
  'filter.status': 'Status',
  'filter.alle': 'All',
  'filter.actief': 'Active',

  'detail.bewerken': 'Edit',
  'detail.bewaar': '— Save',
  'detail.bewaren': 'Saving…',
  'detail.annuleer': 'Cancel',
  'detail.titelVeld': 'Title',
  'detail.statusVeld': 'Status',
  'detail.archiveer': 'Archive',
  'detail.terughalen': 'Restore',
  'detail.verwijder': 'Delete',
  'detail.zeker': 'Are you sure? Fragments too. This cannot be undone.',
  'detail.jaVerwijder': 'Yes, delete',
  'detail.nee': 'No',
  'detail.opgeslagen': 'Saved',
  'detail.gearchiveerd': 'Archived',
  'detail.teruggehaald': 'Restored',
  'detail.titelLeeg': 'An idea needs a title.',
  'detail.terug': '← All ideas',
  'detail.idee': 'Idea',
  'detail.status': 'Status',
  'detail.type': 'Type',
  'detail.fragmenten': 'Fragments',
  'detail.gevangen': 'Caught',
  'detail.nieuwFragment': 'New fragment',
  'detail.fragmentPlaceholder': 'A thought, a link…',
  'detail.voegToe': '— Add',
  'detail.tijdlijn': 'Timeline',
  'detail.leeg': 'Nothing yet',
  'detail.weg': 'This idea no longer exists.',

  'weergave.kop': 'Display',
  'weergave.thema': 'Theme',
  'weergave.taal': 'Language',
  'thema.systeem': 'System',
  'thema.licht': 'Light',
  'thema.donker': 'Dark',
  'account.terug': '← Capture',
  'account.uitloggen': 'Log out',
  'account.account': 'Account',


  'login.tagline': 'Catch your ideas in five seconds.',
  'login.email': 'Email',
  'login.bezig': 'Logging in…',
  'login.link': 'Email me a link',
  'login.vulEmail': 'Enter your email first.',
  'login.linkVerstuurd': 'Check your email for the link.',
  'login.bevestigEmail': 'You opened the link on another device. Enter your email address once more.',
  'login.bevestigKnop': 'Confirm and sign in',
  'login.geenWachtwoord': 'No password needed. We email you a link.',
  'login.demo': 'View the demo',

  'demo.kop': 'Demo',
  'demo.uitleg': 'Made-up ideas. Try anything, nothing is saved.',
  'demo.inloggen': 'Log in',


  'instellen.kop1': 'Almost',
  'instellen.kop2': 'there',
  'instellen.uitleg': 'SparkBook has no Supabase connection yet. Put this in your .env:',
  'instellen.netlify': 'Netlify needs the same values under Environment variables.',

  'type.app': 'App',
  'type.film': 'Story',
  'type.beeld': 'Visual',
  'type.project': 'Thing',
  'type.overig': 'Other',

  'status.vonk': 'Spark',
  'status.verkennen': 'Exploring',
  'status.uitwerken': 'Developing',
  'status.geparkeerd': 'Parked',
  'status.gedaan': 'Done',
  'status.kerkhof': 'Archived',
}

export const TEKSTEN = { nl, en }

/** Zoekt een tekst op en vult {n}-achtige plekken in. */
export function vertaal(taal, sleutel, waarden) {
  const tekst = TEKSTEN[taal]?.[sleutel] ?? TEKSTEN.nl[sleutel] ?? sleutel
  if (!waarden) return tekst
  return tekst.replace(/\{(\w+)\}/g, (heel, naam) => waarden[naam] ?? heel)
}
