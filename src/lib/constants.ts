import type { Category, Condition, Destiny, ItemStatus, MovementType, RentUnit } from './types'

export const DESTINIES: { value: Destiny; label: string; verb: string; desc: string; badge: string; tile: string; soft: string }[] = [
  { value: 'vendre', label: 'Vendre', verb: 'À vendre', desc: 'Cédez vos biens au juste prix', badge: 'bg-blue-100 text-blue-800', tile: 'from-blue-500 to-blue-600', soft: 'bg-blue-50 text-blue-600 ring-blue-100' },
  { value: 'echanger', label: 'Échanger', verb: 'À échanger', desc: 'Troquez contre ce qui vous manque', badge: 'bg-violet-100 text-violet-800', tile: 'from-violet-500 to-violet-600', soft: 'bg-violet-50 text-violet-600 ring-violet-100' },
  { value: 'offrir', label: 'Offrir', verb: 'À donner', desc: 'Donnez une seconde vie à vos objets', badge: 'bg-green-100 text-green-800', tile: 'from-green-500 to-emerald-600', soft: 'bg-emerald-50 text-emerald-600 ring-emerald-100' },
  { value: 'preter', label: 'Prêter', verb: 'À prêter', desc: 'Dépannez vos voisins en toute confiance', badge: 'bg-orange-100 text-orange-800', tile: 'from-orange-400 to-orange-500', soft: 'bg-orange-50 text-orange-600 ring-orange-100' },
  { value: 'louer', label: 'Louer', verb: 'À louer', desc: 'Rentabilisez ce qui dort chez vous', badge: 'bg-teal-100 text-teal-800', tile: 'from-teal-500 to-cyan-600', soft: 'bg-teal-50 text-teal-600 ring-teal-100' },
]
export const destinyInfo = (d: Destiny) => DESTINIES.find((x) => x.value === d)!

export const CONDITIONS: { value: Condition; label: string }[] = [
  { value: 'neuf', label: 'Neuf' },
  { value: 'tres_bon', label: 'Très bon état' },
  { value: 'bon', label: 'Bon état' },
  { value: 'usage', label: 'Usagé' },
]
export const conditionLabel = (c: Condition | null) => CONDITIONS.find((x) => x.value === c)?.label ?? '—'

export const RENT_UNITS: { value: RentUnit; label: string; per: string }[] = [
  { value: 'heure', label: 'Heure', per: '/ heure' },
  { value: 'jour', label: 'Jour', per: '/ jour' },
  { value: 'semaine', label: 'Semaine', per: '/ semaine' },
  { value: 'mois', label: 'Mois', per: '/ mois' },
]

export const STATUSES: { value: ItemStatus; label: string; cls: string }[] = [
  { value: 'disponible', label: 'Disponible', cls: 'bg-emerald-100 text-emerald-800' },
  { value: 'reserve', label: 'Réservé', cls: 'bg-amber-100 text-amber-800' },
  { value: 'indisponible', label: 'Indisponible', cls: 'bg-stone-200 text-stone-700' },
  { value: 'archive', label: 'Archivé', cls: 'bg-stone-100 text-stone-500' },
]
export const statusInfo = (s: ItemStatus) => STATUSES.find((x) => x.value === s)!

export const MOVEMENTS: { value: MovementType; label: string; sign: '+' | '-' | '=' }[] = [
  { value: 'entree', label: 'Entrée en stock', sign: '+' },
  { value: 'sortie', label: 'Sortie (vente, don…)', sign: '-' },
  { value: 'pret_sorti', label: 'Prêt sorti', sign: '-' },
  { value: 'retour_pret', label: 'Retour de prêt', sign: '+' },
  { value: 'location_sortie', label: 'Location sortie', sign: '-' },
  { value: 'retour_location', label: 'Retour de location', sign: '+' },
  { value: 'ajustement', label: 'Ajustement (inventaire)', sign: '=' },
]
export const movementInfo = (m: MovementType) => MOVEMENTS.find((x) => x.value === m)!

export const CATEGORIES: Category[] = [
  { id: 'electronique', name: 'Électronique', icon: 'Smartphone' },
  { id: 'maison', name: 'Maison & Meubles', icon: 'Sofa' },
  { id: 'vetements', name: 'Vêtements', icon: 'Shirt' },
  { id: 'vehicules', name: 'Véhicules', icon: 'Car' },
  { id: 'immobilier', name: 'Immobilier', icon: 'Home' },
  { id: 'outils', name: 'Outils', icon: 'Wrench' },
  { id: 'loisirs', name: 'Livres & Loisirs', icon: 'BookOpen' },
  { id: 'services', name: 'Services', icon: 'HandHelping' },
  { id: 'autres', name: 'Autres', icon: 'Package' },
]
export const categoryName = (id: string | null | undefined) => CATEGORIES.find((c) => c.id === id)?.name ?? '—'
