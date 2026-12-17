import { CalendarDays, MapPin } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import ItemCard from '../components/ItemCard'
import { Avatar, Empty, Spinner } from '../components/ui'
import { formatDate } from '../lib/format'
import { supabase } from '../lib/supabase'
import type { Item, Profile } from '../lib/types'

export default function PublicProfile() {
  const { id } = useParams()
  const [profile, setProfile] = useState<Profile | null | undefined>(undefined)
  const [items, setItems] = useState<Item[]>([])

  useEffect(() => {
    if (!id) return
    supabase.from('profiles').select('*').eq('id', id).maybeSingle().then(({ data }) => setProfile(data as Profile | null))
    supabase.from('items').select('*').eq('owner_id', id).neq('status', 'archive').order('created_at', { ascending: false })
      .then(({ data }) => setItems((data as Item[]) ?? []))
  }, [id])

  if (profile === undefined) return <Spinner />
  if (!profile) return <div className="container-page py-16"><Empty title="Membre introuvable" /></div>

  return (
    <div className="container-page py-8">
      <div className="card flex flex-col items-center gap-5 p-8 text-center sm:flex-row sm:text-left">
        <Avatar name={profile.full_name} path={profile.avatar_url} size={96} />
        <div className="space-y-1">
          <h1 className="text-2xl font-bold">{profile.full_name}</h1>
          <div className="flex flex-wrap justify-center gap-4 text-sm text-stone-500 sm:justify-start">
            {profile.city && <span className="flex items-center gap-1"><MapPin className="h-4 w-4" />{profile.city}</span>}
            <span className="flex items-center gap-1"><CalendarDays className="h-4 w-4" />Membre depuis {formatDate(profile.created_at)}</span>
          </div>
          {profile.bio && <p className="max-w-2xl pt-2 text-stone-700">{profile.bio}</p>}
        </div>
      </div>
      <h2 className="mb-4 mt-10 text-xl font-bold">Annonces de {profile.full_name} ({items.length})</h2>
      {items.length === 0 ? <Empty title="Aucune annonce active" /> : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">{items.map((it) => <ItemCard key={it.id} item={it} />)}</div>
      )}
    </div>
  )
}
