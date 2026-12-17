export type Destiny = 'vendre' | 'echanger' | 'offrir' | 'preter' | 'louer'
export type ItemKind = 'bien' | 'service'
export type ItemStatus = 'disponible' | 'reserve' | 'indisponible' | 'archive'
export type Condition = 'neuf' | 'tres_bon' | 'bon' | 'usage'
export type RentUnit = 'heure' | 'jour' | 'semaine' | 'mois'
export type MovementType = 'entree' | 'sortie' | 'ajustement' | 'pret_sorti' | 'retour_pret' | 'location_sortie' | 'retour_location'

export interface Profile {
  id: string
  full_name: string
  username: string | null
  avatar: string | null
  phone: string | null
  city: string | null
  bio: string | null
  created_at: string
}

export interface Category { id: string; name: string; icon: string }

export interface ItemInput {
  kind: ItemKind
  title: string
  description: string
  category_id: string
  destiny: Destiny
  price: number | null
  currency: string
  rent_unit: RentUnit | null
  exchange_wish: string | null
  loan_max_days: number | null
  condition: Condition | null
  location: string | null
  low_stock_threshold: number
  photos: string[]
  thumb: string | null
}

export interface Item extends ItemInput {
  id: string
  owner_id: string
  quantity: number
  status: ItemStatus
  views: number
  created_at: string
  updated_at: string
}

export interface StockMovement {
  id: string
  owner_id: string
  movement_type: MovementType
  quantity: number
  quantity_after: number
  note: string | null
  created_at: string
}

export interface Conversation {
  id: string
  item_id: string
  item_title: string
  owner_id: string
  owner_name: string
  member_id: string | null
  member_name: string | null
  participants: string[]
  guest_name: string | null
  guest_email: string | null
  guest_phone: string | null
  last_message: string
  last_message_at: string
  unread_owner: number
  unread_member: number
  created_at: string
}

export interface Message {
  id: string
  sender_id: string | null
  from_owner: boolean
  body: string
  created_at: string
}
