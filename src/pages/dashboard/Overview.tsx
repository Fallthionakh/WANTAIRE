import { AlertTriangle, Boxes, Eye, List, MessageSquare, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Spinner } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { DESTINIES, STATUSES } from '../../lib/constants'
import { supabase } from '../../lib/supabase'
import type { Item } from '../../lib/types'

export default function Overview() {
  const { user, profile } = useAuth()
  const [items, setItems] = useState<Item[] | null>(null)
  const [unread, setUnread] = useState(0)

  useEffect(() => {
    if (!user) return
    supabase.from('items').select('*').eq('owner_id', user.id).then(({ data }) => setItems((data as Item[]) ?? []))
    supabase.from('messages').select('id', { count: 'exact', head: true })
      .is('read_at', null).or(`sender_id.is.null,sender_id.neq.${user.id}`)
      .then(({ count }) => setUnread(count ?? 0))
  }, [user])

  if (!items) return <Spinner />
  const active = items.filter((i) => i.status !== 'archive')
  const lowStock = active.filter((i) => i.kind === 'bien' && i.quantity <= i.low_stock_threshold)
  const views = items.reduce((s, i) => s + i.views, 0)

  const stats = [
    { label: 'Annonces actives', value: active.length, icon: List, to: '/espace/annonces' },
    { label: 'Messages non lus', value: unread, icon: MessageSquare, to: '/espace/messages' },
    { label: 'Alertes de stock', value: lowStock.length, icon: AlertTriangle, to: '/espace/stock' },
    { label: 'Vues totales', value: views, icon: Eye, to: '/espace/annonces' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-bold">Bonjour {profile?.full_name?.split(' ')[0] ?? ''} 👋</h1><p className="text-stone-500">Voici l'état de vos déclarations.</p></div>
        <Link to="/espace/declarer" className="btn-accent"><Plus className="h-4 w-4" />Déclarer un bien ou service</Link>
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, to }) => (
          <Link key={label} to={to} className="card p-5 transition hover:border-brand-300">
            <Icon className="h-5 w-5 text-brand-600" /><p className="mt-3 text-3xl font-extrabold">{value}</p><p className="text-sm text-stone-500">{label}</p>
          </Link>
        ))}
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="card p-5">
          <h2 className="mb-4 font-bold">Par destinée</h2>
          <ul className="space-y-2">
            {DESTINIES.map((d) => {
              const n = active.filter((i) => i.destiny === d.value).length
              return <li key={d.value} className="flex items-center justify-between text-sm"><span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${d.badge}`}>{d.label}</span><span className="font-semibold">{n}</span></li>
            })}
          </ul>
        </div>
        <div className="card p-5">
          <h2 className="mb-4 font-bold">Par statut</h2>
          <ul className="space-y-2">
            {STATUSES.map((s) => <li key={s.value} className="flex items-center justify-between text-sm"><span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.cls}`}>{s.label}</span><span className="font-semibold">{items.filter((i) => i.status === s.value).length}</span></li>)}
          </ul>
        </div>
      </div>
      {lowStock.length > 0 && (
        <div className="card border-amber-200 bg-amber-50 p-5">
          <h2 className="mb-3 flex items-center gap-2 font-bold text-amber-900"><AlertTriangle className="h-5 w-5" />Stock faible</h2>
          <ul className="space-y-1 text-sm">
            {lowStock.map((i) => <li key={i.id} className="flex justify-between"><span>{i.title}</span><span className="font-semibold">{i.quantity} restant(s)</span></li>)}
          </ul>
          <Link to="/espace/stock" className="btn-outline mt-4"><Boxes className="h-4 w-4" />Gérer le stock</Link>
        </div>
      )}
    </div>
  )
}
