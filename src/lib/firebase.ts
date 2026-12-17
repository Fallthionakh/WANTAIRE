import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth } from 'firebase/auth'
import { connectFirestoreEmulator, initializeFirestore } from 'firebase/firestore'

const env = import.meta.env
const config = {
  apiKey: env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  appId: env.VITE_FIREBASE_APP_ID as string | undefined,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
}
const useEmulators = env.VITE_USE_EMULATORS === '1'

export const firebaseConfigured = Boolean(config.apiKey && config.projectId) || useEmulators

export const app = initializeApp(
  config.apiKey && config.projectId ? config : { apiKey: 'demo-key', projectId: 'demo-wantaire', authDomain: 'demo-wantaire.firebaseapp.com', appId: 'demo' },
)
export const auth = getAuth(app)
auth.languageCode = 'fr'
export const db = initializeFirestore(app, { ignoreUndefinedProperties: true })

if (useEmulators) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
}
