import {
  addDoc, collection, deleteDoc, doc, getDoc, getDocs, increment, limit, onSnapshot, orderBy, query,
  runTransaction, serverTimestamp, setDoc, Timestamp, updateDoc, where, writeBatch, type DocumentData, type DocumentSnapshot,
} from 'firebase/firestore'
import { db } from './firebase'
import type { Conversation, Item, ItemInput, Message, MovementType, Profile, StockMovement } from './types'

// ---------- utilitaires ----------
const iso = (v: unknown): string => (v instanceof Timestamp ? v.toDate().toISOString() : typeof v === 'string' ? v : new Date().toISOString())
function fromDoc<T>(snap: DocumentSnapshot<DocumentData>): T {
  const d = snap.data() ?? {}
  const out: Record<string, unknown> = { id: snap.id }
  for (const [k, v] of Object.entries(d)) out[k] = v instanceof Timestamp ? iso(v) : v
  for (const k of ['created_at', 'updated_at', 'last_message_at']) if (k in d) out[k] = iso(d[k])
  return out as T
}
const byDateDesc = (k: 'created_at' | 'last_message_at') => (a: Record<string, string>, b: Record<string, string>) => (b[k] ?? '').localeCompare(a[k] ?? '')

// ---------- profils ----------
export async function getProfile(uid: string) {
  const s = await getDoc(doc(db, 'profiles', uid))
  return s.exists() ? fromDoc<Profile>(s) : null
}
export async function createProfile(uid: string, p: { full_name: string; phone: string | null; city: string | null }) {
  // Le profil a pu être créé juste avant (connexion détectée pendant l'inscription) : on le complète
  const existing = await getDoc(doc(db, 'profiles', uid))
  if (existing.exists()) {
    await updateDoc(doc(db, 'profiles', uid), { full_name: p.full_name, phone: p.phone ?? existing.data().phone ?? null, city: p.city ?? existing.data().city ?? null })
    return
  }
  await setDoc(doc(db, 'profiles', uid), { full_name: p.full_name, username: null, avatar: null, phone: p.phone, city: p.city, bio: null, created_at: serverTimestamp() })
}
export async function updateProfile(uid: string, p: Partial<Omit<Profile, 'id' | 'created_at'>>) {
  await updateDoc(doc(db, 'profiles', uid), p)
}

// ---------- annonces ----------
export async function listItems(max = 500) {
  const s = await getDocs(query(collection(db, 'items'), orderBy('created_at', 'desc'), limit(max)))
  return s.docs.map((d) => fromDoc<Item>(d)).filter((i) => i.status !== 'archive')
}
export async function listItemsByOwner(uid: string, includeArchived = false) {
  const s = await getDocs(query(collection(db, 'items'), where('owner_id', '==', uid)))
  return s.docs.map((d) => fromDoc<Item>(d)).filter((i) => includeArchived || i.status !== 'archive')
    .sort(byDateDesc('created_at') as never) as Item[]
}
export async function getItem(id: string) {
  const s = await getDoc(doc(db, 'items', id))
  return s.exists() ? fromDoc<Item>(s) : null
}
export async function createItem(uid: string, input: ItemInput, quantity: number) {
  const ref = doc(collection(db, 'items'))
  const batch = writeBatch(db)
  batch.set(ref, {
    ...input, owner_id: uid, quantity, status: quantity > 0 ? 'disponible' : 'indisponible', views: 0,
    created_at: serverTimestamp(), updated_at: serverTimestamp(),
  })
  if (input.kind === 'bien' && quantity > 0) {
    batch.set(doc(collection(ref, 'movements')), { owner_id: uid, movement_type: 'entree', quantity, quantity_after: quantity, note: 'Stock initial', created_at: serverTimestamp() })
  }
  await batch.commit()
  return ref.id
}
export async function updateItem(id: string, patch: Partial<ItemInput> & { status?: Item['status'] }) {
  await updateDoc(doc(db, 'items', id), { ...patch, updated_at: serverTimestamp() })
}
export async function duplicateItem(item: Item) {
  const { id: _id, owner_id, quantity, status: _s, views: _v, created_at: _c, updated_at: _u, ...input } = item
  return createItem(owner_id, { ...input, title: `${item.title} (copie)`.slice(0, 120) }, item.kind === 'bien' ? quantity : 1)
}
export async function deleteItem(item: Item) {
  const mv = await getDocs(collection(db, 'items', item.id, 'movements'))
  const batch = writeBatch(db)
  mv.docs.forEach((d) => batch.delete(d.ref))
  item.photos.forEach((p) => batch.delete(doc(db, 'photos', p)))
  batch.delete(doc(db, 'items', item.id))
  await batch.commit()
}
export function incrementViews(id: string) {
  return updateDoc(doc(db, 'items', id), { views: increment(1) }).catch(() => undefined)
}

// ---------- photos (stockées en base, compressées) ----------
const photoCache = new Map<string, Promise<string | null>>()
export async function savePhoto(uid: string, data: string) {
  const ref = await addDoc(collection(db, 'photos'), { owner_id: uid, data, created_at: serverTimestamp() })
  photoCache.set(ref.id, Promise.resolve(data))
  return ref.id
}
export function getPhoto(id: string) {
  if (!photoCache.has(id)) photoCache.set(id, getDoc(doc(db, 'photos', id)).then((s) => (s.exists() ? (s.data().data as string) : null)).catch(() => null))
  return photoCache.get(id)!
}
export function deletePhoto(id: string) {
  photoCache.delete(id)
  return deleteDoc(doc(db, 'photos', id))
}

// ---------- stock ----------
export async function addMovement(itemId: string, uid: string, type: MovementType, qty: number, note: string | null) {
  const itemRef = doc(db, 'items', itemId)
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(itemRef)
    if (!snap.exists()) throw new Error('Annonce introuvable')
    const cur = snap.data().quantity as number
    let status = snap.data().status as Item['status']
    const next = ['entree', 'retour_pret', 'retour_location'].includes(type) ? cur + qty : type === 'ajustement' ? qty : cur - qty
    if (next < 0) throw new Error(`Stock insuffisant : ${cur} disponible(s)`)
    if (next === 0 && (status === 'disponible' || status === 'reserve')) status = 'indisponible'
    else if (next > 0 && status === 'indisponible') status = 'disponible'
    tx.update(itemRef, { quantity: next, status, updated_at: serverTimestamp() })
    tx.set(doc(collection(itemRef, 'movements')), { owner_id: uid, movement_type: type, quantity: qty, quantity_after: next, note, created_at: serverTimestamp() })
  })
}
export async function listMovements(itemId: string) {
  const s = await getDocs(query(collection(db, 'items', itemId, 'movements'), orderBy('created_at', 'desc'), limit(200)))
  return s.docs.map((d) => fromDoc<StockMovement>(d))
}

// ---------- messagerie ----------
export async function contactOwner(item: Item, ownerName: string, body: string, sender: { uid: string; name: string } | { guest_name: string; guest_email: string; guest_phone: string | null }) {
  const text = body.trim()
  if (!text) throw new Error('Message vide')
  const batch = writeBatch(db)
  if ('uid' in sender) {
    if (sender.uid === item.owner_id) throw new Error('Vous êtes le dépositaire de cette annonce')
    const convRef = doc(db, 'conversations', `${item.id}_${sender.uid}`)
    const existing = await getDoc(convRef)
    if (existing.exists()) {
      batch.update(convRef, { last_message: text.slice(0, 140), last_message_at: serverTimestamp(), unread_owner: increment(1) })
    } else {
      batch.set(convRef, {
        item_id: item.id, item_title: item.title, owner_id: item.owner_id, owner_name: ownerName, member_id: sender.uid, member_name: sender.name,
        participants: [item.owner_id, sender.uid], guest_name: null, guest_email: null, guest_phone: null,
        last_message: text.slice(0, 140), last_message_at: serverTimestamp(), unread_owner: 1, unread_member: 0, created_at: serverTimestamp(),
      })
    }
    batch.set(doc(collection(convRef, 'messages')), { sender_id: sender.uid, from_owner: false, body: text, created_at: serverTimestamp() })
    await batch.commit()
    return convRef.id
  }
  const convRef = doc(collection(db, 'conversations'))
  batch.set(convRef, {
    item_id: item.id, item_title: item.title, owner_id: item.owner_id, owner_name: ownerName, member_id: null, member_name: null,
    participants: [item.owner_id], guest_name: sender.guest_name.trim(), guest_email: sender.guest_email.trim(), guest_phone: sender.guest_phone?.trim() || null,
    last_message: text.slice(0, 140), last_message_at: serverTimestamp(), unread_owner: 1, unread_member: 0, created_at: serverTimestamp(),
  })
  batch.set(doc(collection(convRef, 'messages')), { sender_id: null, from_owner: false, body: text, created_at: serverTimestamp() })
  await batch.commit()
  return convRef.id
}

export function watchConversations(uid: string, cb: (c: Conversation[]) => void) {
  return onSnapshot(query(collection(db, 'conversations'), where('participants', 'array-contains', uid)), (s) => {
    cb(s.docs.map((d) => fromDoc<Conversation>(d)).sort(byDateDesc('last_message_at') as never))
  })
}
export async function countUnread(uid: string) {
  const s = await getDocs(query(collection(db, 'conversations'), where('participants', 'array-contains', uid)))
  return s.docs.reduce((n, d) => n + (d.data().owner_id === uid ? d.data().unread_owner ?? 0 : d.data().unread_member ?? 0), 0)
}
export function watchMessages(convId: string, cb: (m: Message[]) => void) {
  return onSnapshot(query(collection(db, 'conversations', convId, 'messages'), orderBy('created_at')), (s) => cb(s.docs.map((d) => fromDoc<Message>(d))))
}
export async function sendMessage(conv: Conversation, uid: string, body: string) {
  const text = body.trim()
  if (!text) return
  const isOwner = conv.owner_id === uid
  const ref = doc(db, 'conversations', conv.id)
  const batch = writeBatch(db)
  batch.set(doc(collection(ref, 'messages')), { sender_id: uid, from_owner: isOwner, body: text, created_at: serverTimestamp() })
  batch.update(ref, { last_message: text.slice(0, 140), last_message_at: serverTimestamp(), [isOwner ? 'unread_member' : 'unread_owner']: increment(1) })
  await batch.commit()
}
export async function markRead(conv: Conversation, uid: string) {
  const field = conv.owner_id === uid ? 'unread_owner' : 'unread_member'
  if ((conv[field] ?? 0) > 0) await updateDoc(doc(db, 'conversations', conv.id), { [field]: 0 })
}
