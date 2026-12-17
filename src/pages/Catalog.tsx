import { SearchX, SlidersHorizontal } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import ItemCard from '../components/ItemCard'
import { Empty, Spinner } from '../components/ui'
import { CATEGORIES, CONDITIONS, DESTINIES } from '../lib/constants'
import { listItems } from '../lib/db'
import type { Item } from '../lib/types'

const PAGE_SIZE = 12
const SORTS = [
  { value: 'recent', label: 'Plus récentes' },
  { value: 'prix_asc', label: 'Prix croissant' },
  { value: 'prix_desc', label: 'Prix décroissant' },
  { value: 'populaires', label: 'Plus vues' },
]

export default function Catalog() {
  const [params, setParams] = useSearchParams()
  const [all, setAll] = useState<Item[] | null>(null)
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

  useEffect(() => { listItems().then(setAll).catch(() => setAll([])) }, [])
  useEffect(() => { setQInput(params.get('q') ?? '') }, [params])

  const filtered = useMemo(() => {
    if (!all) return null
    const norm = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    const q = norm(get('q').trim())
    const ville = norm(get('ville').trim())
    const min = get('prix_min') ? Number(get('prix_min')) : null
    const max = get('prix_max') ? Number(get('prix_max')) : null
    const res = all.filter((i) =>
      (!q || norm(`${i.title} ${i.description}`).includes(q)) &&
      (!get('destinee') || i.destiny === get('destinee')) &&
      (!get('categorie') || i.category_id === get('categorie')) &&
      (!get('type') || i.kind === get('type')) &&
      (!get('etat') || i.condition === get('etat')) &&
      (!ville || norm(i.location ?? '').includes(ville)) &&
      (min == null || (i.price != null && i.price >= min)) &&
      (max == null || (i.price != null && i.price <= max)) &&
      (get('dispo') !== '1' || i.status === 'disponible'))
    const sort = get('tri') || 'recent'
    if (sort === 'prix_asc') res.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity))
    else if (sort === 'prix_desc') res.sort((a, b) => (b.price ?? -1) - (a.price ?? -1))
    else if (sort === 'populaires') res.sort((a, b) => b.views - a.views)
    return res
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all, params])

  const count = filtered?.length ?? 0
  const items = filtered ? filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE) : null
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

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className={`${showFilters ? 'block' : 'hidden'} card h-fit space-y-4 p-5 lg:block`}>
          <div><label className="label">Catégorie</label>
            <select className="input" value={get('categorie')} onChange={(e) => set('categorie', e.target.value)}>
              <option value="">Toutes</option>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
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

        <div className="min-w-0">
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
