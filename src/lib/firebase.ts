import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth } from 'firebase/auth'
import { connectFirestoreEmulator, initializeFirestore } from 'firebase/firestore'

const env = import.meta.env
// Configuration web du projet Firebase « wantaire » (valeurs publiques, pas des secrets).
// Peut être remplacée par les variables VITE_FIREBASE_* d'un fichier .env.
const config = {
  apiKey: (env.VITE_FIREBASE_API_KEY as string | undefined) || 'AIzaSyAT7XTkSQ-ozGlJpeTk4EXn2BOkDz9TfBA',
  authDomain: (env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined) || 'wantaire.firebaseapp.com',
  projectId: (env.VITE_FIREBASE_PROJECT_ID as string | undefined) || 'wantaire',
  appId: (env.VITE_FIREBASE_APP_ID as string | undefined) || '1:641813416434:web:0e99b7e4f3ce656e3bc36b',
  messagingSenderId: (env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined) || '641813416434',
}
// Les émulateurs ne sont jamais utilisés dans une version de production
const useEmulators = env.DEV && env.VITE_USE_EMULATORS === '1'

export const firebaseConfigured = Boolean(config.apiKey && config.projectId) || useEmulators

export const app = initializeApp(
  useEmulators ? { apiKey: 'demo-key', projectId: 'demo-wantaire', authDomain: 'demo-wantaire.firebaseapp.com', appId: 'demo' } : config,
)
export const auth = getAuth(app)
auth.languageCode = 'fr'
export const db = initializeFirestore(app, { ignoreUndefinedProperties: true })

if (useEmulators) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
}
