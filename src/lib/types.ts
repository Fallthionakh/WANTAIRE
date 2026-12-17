export type Destiny = 'vendre' | 'echanger' | 'offrir' | 'preter' | 'louer'
export type ItemKind = 'bien' | 'service'
export type ItemStatus = 'disponible' | 'reserve' | 'indisponible' | 'archive'
export type Condition = 'neuf' | 'tres_bon' | 'bon' | 'usage'
export type RentUnit = 'heure' | 'jour' | 'semaine' | 'mois'
export type MovementType = 'entree' | 'sortie' | 'ajustement' | 'pret_sorti' | 'retour_pret' | 'location_sortie' | 'retour_location'

export interface Profile {
  id: string
  full_name: string | null
  username: string | null
  avatar_url: string | null
  phone: string | null
  city: string | null
  bio: string | null
  created_at: string
}

export interface Category { id: number; name: string; slug: string; icon: string | null; position: number }

export interface Item {
  id: string
  owner_id: string
  kind: ItemKind
  title: string
  description: string
  category_id: number | null
  destiny: Destiny
  price: number | null
  currency: string
  rent_unit: RentUnit | null
  exchange_wish: string | null
  loan_max_days: number | null
  condition: Condition | null
  location: string | null
  quantity: number
  low_stock_threshold: number
  status: ItemStatus
  photos: string[]
  views: number
  created_at: string
  updated_at: string
  categories?: Pick<Category, 'name' | 'slug'> | null
  profiles?: Pick<Profile, 'id' | 'full_name' | 'avatar_url' | 'city' | 'created_at' | 'phone'> | null
}

export interface StockMovement {
  id: string
  item_id: string
  owner_id: string
  movement_type: MovementType
  quantity: number
  quantity_after: number | null
  note: string | null
  created_at: string
}

export interface Conversation {
  id: string
  item_id: string | null
  owner_id: string
  member_id: string | null
  guest_name: string | null
  guest_email: string | null
  guest_phone: string | null
  created_at: string
  last_message_at: string
  items?: Pick<Item, 'id' | 'title' | 'photos'> | null
  owner?: Pick<Profile, 'id' | 'full_name' | 'avatar_url'> | null
  member?: Pick<Profile, 'id' | 'full_name' | 'avatar_url'> | null
}

export interface Message {
  id: string
  conversation_id: string
  sender_id: string | null
  from_owner: boolean
  body: string
  read_at: string | null
  created_at: string
}
