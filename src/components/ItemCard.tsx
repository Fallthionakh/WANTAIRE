import { ImageOff, MapPin, Package } from 'lucide-react'
import { Link } from 'react-router-dom'
import { priceLabel } from '../lib/format'
import { publicUrl } from '../lib/supabase'
import type { Item } from '../lib/types'
import { DestinyBadge } from './ui'

export default function ItemCard({ item }: { item: Item }) {
  const img = publicUrl(item.photos?.[0])
  return (
    <Link to={`/annonces/${item.id}`} className="card group overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[4/3] overflow-hidden bg-stone-100">
        {img ? (
          <img src={img} alt={item.title} loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
        ) : (
          <div className="flex h-full items-center justify-center text-stone-300"><ImageOff className="h-10 w-10" /></div>
        )}
        <DestinyBadge destiny={item.destiny} className="absolute left-3 top-3 shadow-sm" />
        {item.kind === 'service' && <span className="absolute right-3 top-3 rounded-full bg-white/90 px-2 py-0.5 text-xs font-medium text-stone-700">Service</span>}
        {item.status !== 'disponible' && (
          <span className="absolute bottom-3 left-3 rounded-full bg-stone-900/80 px-2.5 py-0.5 text-xs font-semibold text-white">
            {item.status === 'reserve' ? 'Réservé' : 'Indisponible'}
          </span>
        )}
      </div>
      <div className="space-y-1.5 p-4">
        <h3 className="line-clamp-1 font-semibold text-stone-900">{item.title}</h3>
        <p className="text-lg font-bold text-brand-700">{priceLabel(item)}</p>
        <div className="flex items-center justify-between text-xs text-stone-500">
          <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{item.location || 'Non précisé'}</span>
          {item.kind === 'bien' && <span className="flex items-center gap-1"><Package className="h-3.5 w-3.5" />{item.quantity} en stock</span>}
        </div>
      </div>
    </Link>
  )
}
