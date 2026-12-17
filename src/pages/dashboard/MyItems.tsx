import { Archive, Copy, ExternalLink, ImageOff, List, Pencil, Plus, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert, DestinyBadge, Empty, Spinner } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { STATUSES } from '../../lib/constants'
import { deleteItem, duplicateItem, listItemsByOwner, updateItem } from '../../lib/db'
import { errMsg, formatDate, priceLabel } from '../../lib/format'
import type { Item, ItemStatus } from '../../lib/types'

export default function MyItems() {
  const { user } = useAuth()
  const [items, setItems] = useState<Item[] | null>(null)
  const [filter, setFilter] = useState<ItemStatus | ''>('')
  const [msg, setMsg] = useState<{ kind: 'error' | 'success'; text: string } | null>(null)

  const load = useCallback(() => {
    if (!user) return
    listItemsByOwner(user.uid, true).then(setItems).catch((e) => { setItems([]); setMsg({ kind: 'error', text: errMsg(e) }) })
  }, [user])
  useEffect(load, [load])

  const setStatus = async (it: Item, status: ItemStatus) => {
    if (status === 'disponible' && it.quantity === 0) return setMsg({ kind: 'error', text: 'Stock à 0 : ajoutez une entrée de stock avant de remettre en disponible.' })
    try { await updateItem(it.id, { status }); load() } catch (e) { setMsg({ kind: 'error', text: errMsg(e) }) }
  }
  const duplicate = async (it: Item) => {
    try { await duplicateItem({ ...it, photos: [] }); setMsg({ kind: 'success', text: 'Annonce dupliquée (sans les photos, ajoutez-les en la modifiant).' }); load() }
    catch (e) { setMsg({ kind: 'error', text: errMsg(e) }) }
  }
  const remove = async (it: Item) => {
    if (!window.confirm(`Supprimer définitivement « ${it.title} » ?`)) return
    try { await deleteItem(it); load() } catch (e) { setMsg({ kind: 'error', text: errMsg(e) }) }
  }

  if (!items) return <Spinner />
  const shown = filter ? items.filter((i) => i.status === filter) : items

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Mes annonces</h1>
        <Link to="/espace/declarer" className="btn-accent"><Plus className="h-4 w-4" />Nouvelle annonce</Link>
      </div>
      <div className="flex flex-wrap gap-2">
        <button onClick={() => setFilter('')} className={`rounded-full px-3 py-1 text-sm ${!filter ? 'bg-stone-900 text-white' : 'border border-stone-300 bg-white'}`}>Toutes ({items.length})</button>
        {STATUSES.map((s) => <button key={s.value} onClick={() => setFilter(s.value)} className={`rounded-full px-3 py-1 text-sm ${filter === s.value ? 'bg-stone-900 text-white' : 'border border-stone-300 bg-white'}`}>{s.label} ({items.filter((i) => i.status === s.value).length})</button>)}
      </div>
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
      {shown.length === 0 ? (
        <Empty icon={<List className="h-10 w-10" />} title="Aucune annonce"><Link to="/espace/declarer" className="btn-primary mt-3">Déclarer un bien ou service</Link></Empty>
      ) : (
        <ul className="space-y-3">
          {shown.map((it) => {
            const img = it.thumb
            return (
              <li key={it.id} className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                <div className="h-20 w-full shrink-0 overflow-hidden rounded-xl bg-stone-100 sm:w-28">
                  {img ? <img src={img} alt="" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-stone-300"><ImageOff /></div>}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2"><DestinyBadge destiny={it.destiny} /><span className="text-xs text-stone-500">{formatDate(it.created_at)} · {it.views} vues{it.kind === 'bien' ? ` · stock ${it.quantity}` : ''}</span></div>
                  <p className="truncate font-semibold">{it.title}</p>
                  <p className="text-sm font-semibold text-brand-700">{priceLabel(it)}</p>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <select aria-label="Statut" className="input w-auto py-1.5" value={it.status} onChange={(e) => setStatus(it, e.target.value as ItemStatus)}>
                    {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                  <Link to={`/annonces/${it.id}`} className="btn-ghost p-2" title="Voir"><ExternalLink className="h-4 w-4" /></Link>
                  <Link to={`/espace/annonces/${it.id}/modifier`} className="btn-ghost p-2" title="Modifier"><Pencil className="h-4 w-4" /></Link>
                  <button onClick={() => duplicate(it)} className="btn-ghost p-2" title="Dupliquer"><Copy className="h-4 w-4" /></button>
                  {it.status !== 'archive' && <button onClick={() => setStatus(it, 'archive')} className="btn-ghost p-2" title="Archiver"><Archive className="h-4 w-4" /></button>}
                  <button onClick={() => remove(it)} className="btn-ghost p-2 text-red-600" title="Supprimer"><Trash2 className="h-4 w-4" /></button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
