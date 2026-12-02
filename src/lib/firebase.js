import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth } from 'firebase/auth'
import {
  connectFirestoreEmulator,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore'

const configuratie = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

export const isGeconfigureerd = Boolean(
  configuratie.apiKey && configuratie.projectId && configuratie.authDomain,
)

export const app = isGeconfigureerd ? initializeApp(configuratie) : null
export const auth = app ? getAuth(app) : null

// Met een persistente cache blijft de app bruikbaar zonder netwerk: lezen komt
// van schijf en schrijven wordt lokaal in de wachtrij gezet tot je weer online
// bent. Dat is precies het "offline vangen" dat met Supabase niet kon.
export const db = app
  ? initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    })
  : null

// Lokaal ontwikkelen tegen de emulators in plaats van je echte project:
// VITE_FIREBASE_EMULATOR=1 npm run dev
if (app && import.meta.env.VITE_FIREBASE_EMULATOR === '1') {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
}
