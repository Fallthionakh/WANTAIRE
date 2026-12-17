import { SearchX, SlidersHorizontal } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import ItemCard from '../components/ItemCard'
import { Empty, Spinner } from '../components/ui'
import { CONDITIONS, DESTINIES } from '../lib/constants'
import { supabase } from '../lib/supabase'
import type { Category, Item } from '../lib/types'

const PAGE_SIZE = 12
const SORTS = [
  { value: 'recent', label: 'Plus récentes' },
  { value: 'prix_asc', label: 'Prix croissant' },
  { value: 'prix_desc', label: 'Prix décroissant' },
  { value: 'populaires', label: 'Plus vues' },
]

export default function Catalog() {
  const [params, setParams] = useSearchParams()
  const [items, setItems] = useState<Item[] | null>(null)
  const [count, setCount] = useState(0)
  const [cats, setCats] = useState<Category[]>([])
  const [showFilters, setShowFilters] = useState(false)
  const [qInput, setQInput] = useState(params.get('q') ?? '')

  const get = (k: string) => params.get(k) ?? ''
  const page = Math.max(1, Number(get('page') || 1))
  const set = (k: string, v: string) => {
    const p = new URLSearchParams(params)
    if (v) p.set(k, v); else p.delete(k)
    if (k !== 'page') p.delete('page')
    setParams(p)
  }

  useEffect(() => { supabase.from('categories').select('*').order('position').then(({ data }) => setCats((data as Category[]) ?? [])) }, [])
  useEffect(() => { setQInput(params.get('q') ?? '') }, [params])

  useEffect(() => {
    setItems(null)
    let query = supabase.from('items').select('*', { count: 'exact' }).neq('status', 'archive')
    const q = get('q').trim()
    if (q) query = query.or(`title.ilike.%${q.replace(/[%,()]/g, ' ')}%,description.ilike.%${q.replace(/[%,()]/g, ' ')}%`)
    if (get('destinee')) query = query.eq('destiny', get('destinee'))
    if (get('categorie')) query = query.eq('category_id', Number(get('categorie')))
    if (get('type')) query = query.eq('kind', get('type'))
    if (get('etat')) query = query.eq('condition', get('etat'))
    if (get('ville')) query = query.ilike('location', `%${get('ville')}%`)
    if (get('prix_min')) query = query.gte('price', Number(get('prix_min')))
    if (get('prix_max')) query = query.lte('price', Number(get('prix_max')))
    if (get('dispo') === '1') query = query.eq('status', 'disponible')
    const sort = get('tri') || 'recent'
    if (sort === 'prix_asc') query = query.order('price', { ascending: true, nullsFirst: false })
    else if (sort === 'prix_desc') query = query.order('price', { ascending: false, nullsFirst: false })
    else if (sort === 'populaires') query = query.order('views', { ascending: false })
    query = query.order('created_at', { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1)
    query.then(({ data, count }) => { setItems((data as Item[]) ?? []); setCount(count ?? 0) })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params])

  const pages = Math.max(1, Math.ceil(count / PAGE_SIZE))
  const activeDestiny = get('destinee')
  const title = activeDestiny ? `Annonces ${DESTINIES.find((d) => d.value === activeDestiny)?.verb.toLowerCase()}` : 'Annonces'

  return (
    <div className="container-page py-8">
      <h1 className="text-3xl font-bold text-stone-900">{title}</h1>
      <form onSubmit={(e) => { e.preventDefault(); set('q', qInput.trim()) }} className="mt-4 flex gap-2">
        <input className="input" placeholder="Rechercher une annonce…" aria-label="Rechercher une annonce" value={qInput} onChange={(e) => setQInput(e.target.value)} />
        <button className="btn-primary">Rechercher</button>
        <button type="button" onClick={() => setShowFilters(!showFilters)} className="btn-outline lg:hidden" aria-label="Filtres"><SlidersHorizontal className="h-4 w-4" /></button>
      </form>

      <div className="mt-4 flex flex-wrap gap-2">
        <button onClick={() => set('destinee', '')} aria-pressed={!activeDestiny} className={`rounded-full px-4 py-1.5 text-sm font-medium ${!activeDestiny ? 'bg-stone-900 text-white' : 'bg-white border border-stone-300 text-stone-700'}`}>Toutes</button>
        {DESTINIES.map((d) => (
          <button key={d.value} onClick={() => set('destinee', activeDestiny === d.value ? '' : d.value)} aria-pressed={activeDestiny === d.value}
            className={`rounded-full px-4 py-1.5 text-sm font-medium ${activeDestiny === d.value ? 'bg-stone-900 text-white' : 'bg-white border border-stone-300 text-stone-700'}`}>{d.label}</button>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside className={`${showFilters ? 'block' : 'hidden'} card h-fit space-y-4 p-5 lg:block`}>
          <div><label className="label">Catégorie</label>
            <select className="input" value={get('categorie')} onChange={(e) => set('categorie', e.target.value)}>
              <option value="">Toutes</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select></div>
          <div><label className="label">Type</label>
            <select className="input" value={get('type')} onChange={(e) => set('type', e.target.value)}>
              <option value="">Biens et services</option><option value="bien">Biens</option><option value="service">Services</option>
            </select></div>
          <div><label className="label">Ville / quartier</label>
            <input className="input" defaultValue={get('ville')} onBlur={(e) => set('ville', e.target.value.trim())} placeholder="Ex. Dakar" /></div>
          <div><label className="label">Prix (FCFA)</label>
            <div className="flex gap-2">
              <input className="input" type="number" min={0} placeholder="Min" defaultValue={get('prix_min')} onBlur={(e) => set('prix_min', e.target.value)} />
              <input className="input" type="number" min={0} placeholder="Max" defaultValue={get('prix_max')} onBlur={(e) => set('prix_max', e.target.value)} />
            </div></div>
          <div><label className="label">État</label>
            <select className="input" value={get('etat')} onChange={(e) => set('etat', e.target.value)}>
              <option value="">Tous</option>{CONDITIONS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={get('dispo') === '1'} onChange={(e) => set('dispo', e.target.checked ? '1' : '')} />Disponibles seulement</label>
          <button className="btn-ghost w-full" onClick={() => setParams(new URLSearchParams())}>Réinitialiser les filtres</button>
        </aside>

        <div>
          <div className="mb-4 flex items-center justify-between text-sm text-stone-600">
            <span>{items ? `${count} annonce${count > 1 ? 's' : ''}` : ''}</span>
            <select className="input w-auto" value={get('tri') || 'recent'} onChange={(e) => set('tri', e.target.value === 'recent' ? '' : e.target.value)} aria-label="Trier">
              {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
          {items === null ? <Spinner /> : items.length === 0 ? (
            <Empty icon={<SearchX className="h-10 w-10" />} title="Aucune annonce trouvée">Essayez d'élargir vos critères de recherche.</Empty>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">{items.map((it) => <ItemCard key={it.id} item={it} />)}</div>
          )}
          {pages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-2">
              <button className="btn-outline" disabled={page <= 1} onClick={() => set('page', String(page - 1))}>Précédent</button>
              <span className="text-sm text-stone-600">Page {page} / {pages}</span>
              <button className="btn-outline" disabled={page >= pages} onClick={() => set('page', String(page + 1))}>Suivant</button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
