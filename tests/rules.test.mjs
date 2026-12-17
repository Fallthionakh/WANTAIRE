// Test des règles Firestore contre l'émulateur : npm run emulators puis npm run test:rules
import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth } from 'firebase/auth'
import {
  collection, connectFirestoreEmulator, doc, getDoc, getDocs, getFirestore, increment, query, runTransaction,
  serverTimestamp, setDoc, updateDoc, where, writeBatch, deleteDoc,
} from 'firebase/firestore'

let n = 0, failed = 0
const cfg = { apiKey: 'demo-key', projectId: 'demo-wantaire', authDomain: 'demo-wantaire.firebaseapp.com' }
function client(name) {
  const app = initializeApp(cfg, name)
  const auth = getAuth(app); connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  const db = getFirestore(app); connectFirestoreEmulator(db, '127.0.0.1', 8080)
  return { auth, db }
}
async function ok(label, p) { n++; try { await p; console.log('✓', label) } catch (e) { failed++; console.log('✗', label, '→', e.code ?? e.message) } }
async function denied(label, p) { n++; try { await p; failed++; console.log('✗ (aurait dû être refusé)', label) } catch (e) { if (e.code === 'permission-denied') console.log('✓ refusé :', label); else { failed++; console.log('✗', label, e.code ?? e.message) } } }

const stamp = Date.now()
const A = client('awa'), B = client('moussa'), G = client('guest')
const ua = (await createUserWithEmailAndPassword(A.auth, `awa${stamp}@test.sn`, 'secret123')).user.uid
const ub = (await createUserWithEmailAndPassword(B.auth, `moussa${stamp}@test.sn`, 'secret123')).user.uid

const prof = (name) => ({ full_name: name, username: null, avatar: null, phone: null, city: 'Dakar', bio: null, created_at: serverTimestamp() })
await ok('Awa crée son profil', setDoc(doc(A.db, 'profiles', ua), prof('Awa Diop')))
await ok('Moussa crée son profil', setDoc(doc(B.db, 'profiles', ub), prof('Moussa Fall')))
await denied('Moussa modifie le profil d’Awa', updateDoc(doc(B.db, 'profiles', ua), { bio: 'pirate' }))
await ok('Visiteur lit un profil', getDoc(doc(G.db, 'profiles', ua)))

const base = { kind: 'bien', title: 'Perceuse Bosch', description: 'Bon état', category_id: 'outils', destiny: 'louer', price: 2500, currency: 'FCFA',
  rent_unit: 'jour', exchange_wish: null, loan_max_days: null, condition: 'bon', location: 'Dakar', low_stock_threshold: 1, photos: [], thumb: null,
  status: 'disponible', views: 0, created_at: serverTimestamp(), updated_at: serverTimestamp() }
const itemRef = doc(collection(A.db, 'items'))
const b1 = writeBatch(A.db)
b1.set(itemRef, { ...base, owner_id: ua, quantity: 3 })
b1.set(doc(collection(itemRef, 'movements')), { owner_id: ua, movement_type: 'entree', quantity: 3, quantity_after: 3, note: 'Stock initial', created_at: serverTimestamp() })
await ok('Awa publie une annonce + stock initial', b1.commit())
await denied('Annonce « louer » sans prix', setDoc(doc(collection(A.db, 'items')), { ...base, owner_id: ua, quantity: 1, price: null }))
await denied('Moussa publie au nom d’Awa', setDoc(doc(collection(B.db, 'items')), { ...base, owner_id: ua, quantity: 1 }))
await denied('Moussa modifie l’annonce d’Awa', updateDoc(doc(B.db, 'items', itemRef.id), { title: 'Volée' }))
await denied('Stock négatif', updateDoc(doc(A.db, 'items', itemRef.id), { quantity: -1 }))
await ok('Visiteur lit les annonces', getDocs(collection(G.db, 'items')))
await ok('Visiteur incrémente les vues', updateDoc(doc(G.db, 'items', itemRef.id), { views: increment(1) }))
await denied('Visiteur met les vues à 1000', updateDoc(doc(G.db, 'items', itemRef.id), { views: 1000 }))

const move = (c, uid, type, qty) => runTransaction(c.db, async (tx) => {
  const r = doc(c.db, 'items', itemRef.id); const s = await tx.get(r)
  const cur = s.data().quantity
  const next = ['entree', 'retour_pret', 'retour_location'].includes(type) ? cur + qty : type === 'ajustement' ? qty : cur - qty
  if (next < 0) throw new Error('Stock insuffisant')
  tx.update(r, { quantity: next, status: next === 0 ? 'indisponible' : 'disponible', updated_at: serverTimestamp() })
  tx.set(doc(collection(r, 'movements')), { owner_id: uid, movement_type: type, quantity: qty, quantity_after: next, note: null, created_at: serverTimestamp() })
})
await ok('Awa : location sortie de 3', move(A, ua, 'location_sortie', 3))
const after = (await getDoc(doc(A.db, 'items', itemRef.id))).data()
n++; if (after.quantity === 0 && after.status === 'indisponible') console.log('✓ stock à 0 → indisponible'); else { failed++; console.log('✗ statut', after) }
await ok('Awa : retour de location de 2', move(A, ua, 'retour_location', 2))
await denied('Moussa ajoute un mouvement sur le stock d’Awa', move(B, ub, 'entree', 5))
await denied('Mouvement avec quantity_after faux', setDoc(doc(collection(A.db, 'items', itemRef.id, 'movements')), { owner_id: ua, movement_type: 'entree', quantity: 1, quantity_after: 99, note: null, created_at: serverTimestamp() }))
await ok('Awa lit son historique', getDocs(collection(A.db, 'items', itemRef.id, 'movements')))
await denied('Moussa lit l’historique d’Awa', getDocs(collection(B.db, 'items', itemRef.id, 'movements')))

// Photos
const photoRef = doc(collection(A.db, 'photos'))
await ok('Awa ajoute une photo', setDoc(photoRef, { owner_id: ua, data: 'data:image/jpeg;base64,AAAA', created_at: serverTimestamp() }))
await ok('Visiteur voit la photo', getDoc(doc(G.db, 'photos', photoRef.id)))
await denied('Moussa supprime la photo d’Awa', deleteDoc(doc(B.db, 'photos', photoRef.id)))

// Contact par un visiteur sans compte
const conv = (owner, extra) => ({ item_id: itemRef.id, item_title: 'Perceuse Bosch', owner_id: owner, owner_name: 'Awa Diop', last_message: 'Bonjour',
  last_message_at: serverTimestamp(), unread_owner: 1, unread_member: 0, created_at: serverTimestamp(), ...extra })
const gConv = doc(collection(G.db, 'conversations'))
const bg = writeBatch(G.db)
bg.set(gConv, conv(ua, { member_id: null, member_name: null, participants: [ua], guest_name: 'Ibou', guest_email: 'ibou@mail.sn', guest_phone: null }))
bg.set(doc(collection(gConv, 'messages')), { sender_id: null, from_owner: false, body: 'Bonjour, dispo ?', created_at: serverTimestamp() })
await ok('Visiteur contacte le dépositaire', bg.commit())
await denied('Visiteur ajoute un 2e message à une conversation existante', setDoc(doc(collection(G.db, 'conversations', gConv.id, 'messages')), { sender_id: null, from_owner: false, body: 'spam', created_at: serverTimestamp() }))
await denied('Visiteur sans email valide', setDoc(doc(collection(G.db, 'conversations')), conv(ua, { member_id: null, member_name: null, participants: [ua], guest_name: 'X', guest_email: 'pas-un-email', guest_phone: null })))
await denied('Visiteur lit les conversations', getDoc(doc(G.db, 'conversations', gConv.id)))

// Membre connecté
const mConv = doc(B.db, 'conversations', `${itemRef.id}_${ub}`)
await ok('Moussa vérifie s’il a déjà une conversation (absente)', getDoc(mConv))
const bm = writeBatch(B.db)
bm.set(mConv, conv(ua, { member_id: ub, member_name: 'Moussa Fall', participants: [ua, ub], guest_name: null, guest_email: null, guest_phone: null }))
bm.set(doc(collection(mConv, 'messages')), { sender_id: ub, from_owner: false, body: 'Je veux louer', created_at: serverTimestamp() })
await ok('Moussa contacte Awa', bm.commit())
await denied('Moussa se fait passer pour le dépositaire', setDoc(doc(collection(B.db, 'conversations', mConv.id, 'messages')), { sender_id: ub, from_owner: true, body: 'x', created_at: serverTimestamp() }))
const ownerConvs = await getDocs(query(collection(A.db, 'conversations'), where('participants', 'array-contains', ua)))
n++; if (ownerConvs.size === 2) console.log('✓ Awa voit ses 2 conversations'); else { failed++; console.log('✗ Awa voit', ownerConvs.size) }
const br = writeBatch(A.db)
br.set(doc(collection(A.db, 'conversations', mConv.id, 'messages')), { sender_id: ua, from_owner: true, body: 'Oui, dispo', created_at: serverTimestamp() })
br.update(doc(A.db, 'conversations', mConv.id), { last_message: 'Oui, dispo', last_message_at: serverTimestamp(), unread_member: increment(1) })
await ok('Awa répond', br.commit())
await ok('Moussa lit le fil', getDocs(collection(B.db, 'conversations', mConv.id, 'messages')))
await ok('Moussa marque comme lu', updateDoc(doc(B.db, 'conversations', mConv.id), { unread_member: 0 }))
await denied('Moussa change le dépositaire d’une conversation', updateDoc(doc(B.db, 'conversations', mConv.id), { owner_id: ub }))
await denied('Moussa lit la conversation du visiteur', getDoc(doc(B.db, 'conversations', gConv.id)))
await ok('Awa supprime son annonce', deleteDoc(doc(A.db, 'items', itemRef.id)))

console.log(`\n${n - failed}/${n} vérifications réussies`)
process.exit(failed ? 1 : 0)
