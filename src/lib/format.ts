import { RENT_UNITS } from './constants'
import type { Item } from './types'

export function formatMoney(n: number, currency = 'FCFA') {
  return `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(n)} ${currency}`
}

export function priceLabel(item: Pick<Item, 'destiny' | 'price' | 'currency' | 'rent_unit' | 'loan_max_days'>) {
  switch (item.destiny) {
    case 'vendre':
      return item.price != null ? formatMoney(item.price, item.currency) : 'Prix sur demande'
    case 'louer': {
      const per = RENT_UNITS.find((u) => u.value === item.rent_unit)?.per ?? ''
      return item.price != null ? `${formatMoney(item.price, item.currency)} ${per}` : 'Prix sur demande'
    }
    case 'offrir':
      return 'À donner'
    case 'echanger':
      return 'À échanger'
    case 'preter':
      return item.loan_max_days ? `Prêt · ${item.loan_max_days} j max` : 'À prêter'
  }
}

export function formatDate(d: string) {
  return new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function timeAgo(d: string) {
  const s = (Date.now() - new Date(d).getTime()) / 1000
  if (s < 60) return "à l'instant"
  if (s < 3600) return `il y a ${Math.floor(s / 60)} min`
  if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`
  if (s < 86400 * 30) return `il y a ${Math.floor(s / 86400)} j`
  return formatDate(d)
}

export function initials(name?: string | null) {
  if (!name) return '?'
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join('')
}

export function errMsg(err: unknown): string {
  const e = err as { code?: string; message?: string }
  switch (e?.code) {
    case 'permission-denied': return "Action refusée : vous n'avez pas les droits nécessaires."
    case 'unavailable': return 'Connexion impossible, vérifiez votre réseau.'
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found': return 'Email ou mot de passe incorrect.'
    case 'auth/email-already-in-use': return 'Un compte existe déjà avec cet email : utilisez « Se connecter » (ou « Mot de passe oublié »).'
    case 'auth/weak-password': return 'Le mot de passe doit contenir au moins 6 caractères.'
    case 'auth/invalid-email': return 'Adresse email invalide.'
    case 'auth/too-many-requests': return 'Trop de tentatives, réessayez dans quelques minutes.'
    case 'auth/network-request-failed': return "Impossible de joindre le serveur. Vérifiez votre connexion internet (ou désactivez un bloqueur de publicités / VPN) puis réessayez."
    case 'auth/operation-not-allowed': return "La connexion par email n'est pas activée dans Firebase."
  }
  return (e?.message ?? String(err)).replace(/^Firebase:\s*/, '')
}

// Numéro au format international pour WhatsApp (par défaut Sénégal, +221)
export function waNumber(phone: string) {
  let d = phone.replace(/[^\d+]/g, '')
  if (d.startsWith('+')) d = d.slice(1)
  else if (d.startsWith('00')) d = d.slice(2)
  else if (/^[37]\d{8}$/.test(d)) d = `221${d}`
  return d.replace(/\D/g, '')
}
export function formatPhone(phone: string) {
  const d = phone.replace(/\D/g, '')
  if (/^[37]\d{8}$/.test(d)) return `${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5, 7)} ${d.slice(7)}`
  return phone
}
