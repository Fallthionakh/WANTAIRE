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
      return 'Gratuit'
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
