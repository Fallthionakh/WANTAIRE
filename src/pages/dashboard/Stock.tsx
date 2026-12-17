import { AlertTriangle, Boxes, History, Plus, X } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Alert, DestinyBadge, Empty, Spinner, StatusBadge } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { MOVEMENTS, movementInfo } from '../../lib/constants'
import { formatDate } from '../../lib/format'
import { supabase } from '../../lib/supabase'
import type { Item, MovementType, StockMovement } from '../../lib/types'

export default function Stock() {
  const { user } = useAuth()
  const [items, setItems] = useState<Item[] | null>(null)
  const [selected, setSelected] = useState<Item | null>(null)
  const [history, setHistory] = useState<StockMovement[]>([])
  const [mode, setMode] = useState<'add' | 'history' | null>(null)
  const [form, setForm] = useState<{ type: MovementType; qty: string; note: string }>({ type: 'entree', qty: '1', note: '' })
  const [error, setError] = useState('')
  const [q, setQ] = useState('')

  const load = useCallback(() => {
    if (!user) return
    supabase.from('items').select('*').eq('owner_id', user.id).eq('kind', 'bien').neq('status', 'archive').order('title').then(({ data }) => setItems((data as Item[]) ?? []))
  }, [user])
  useEffect(load, [load])

  const open = async (it: Item, m: 'add' | 'history') => {
    setSelected(it); setMode(m); setError(''); setForm({ type: 'entree', qty: '1', note: '' })
    const { data } = await supabase.from('stock_movements').select('*').eq('item_id', it.id).order('created_at', { ascending: false }).limit(100)
    setHistory((data as StockMovement[]) ?? [])
  }
  const close = () => { setSelected(null); setMode(null) }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!selected || !user) return
    setError('')
    const { error } = await supabase.from('stock_movements').insert({ item_id: selected.id, owner_id: user.id, movement_type: form.type, quantity: Number(form.qty), note: form.note.trim() || null })
    if (error) return setError(error.message.replace(/^.*Stock insuffisant/, 'Stock insuffisant'))
    close(); load()
  }

  if (!items) return <Spinner />
  const shown = items.filter((i) => i.title.toLowerCase().includes(q.toLowerCase()))
  const total = items.reduce((s, i) => s + i.quantity, 0)
  const low = items.filter((i) => i.quantity <= i.low_stock_threshold).length

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Gestion de stock</h1>
      <div className="grid grid-cols-3 gap-3">
        <div className="card p-4"><p className="text-2xl font-extrabold">{items.length}</p><p className="text-xs text-stone-500">Articles suivis</p></div>
        <div className="card p-4"><p className="text-2xl font-extrabold">{total}</p><p className="text-xs text-stone-500">Unités en stock</p></div>
        <div className="card p-4"><p className={`text-2xl font-extrabold ${low ? 'text-amber-600' : ''}`}>{low}</p><p className="text-xs text-stone-500">Stock faible</p></div>
      </div>
      <input className="input" placeholder="Filtrer par titre…" value={q} onChange={(e) => setQ(e.target.value)} />
      {items.length === 0 ? (
        <Empty icon={<Boxes className="h-10 w-10" />} title="Aucun bien en stock">Les services n'ont pas de stock. <Link to="/espace/declarer" className="font-semibold text-brand-700">Déclarez un bien</Link></Empty>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-stone-50 text-left text-xs uppercase text-stone-500">
              <tr><th className="px-4 py-3">Article</th><th className="px-4 py-3">Destinée</th><th className="px-4 py-3">Statut</th><th className="px-4 py-3 text-right">Quantité</th><th className="px-4 py-3 text-right">Seuil</th><th className="px-4 py-3" /></tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {shown.map((it) => {
                const isLow = it.quantity <= it.low_stock_threshold
                return (
                  <tr key={it.id} className={isLow ? 'bg-amber-50/60' : ''}>
                    <td className="px-4 py-3 font-medium"><Link to={`/annonces/${it.id}`} className="hover:underline">{it.title}</Link></td>
                    <td className="px-4 py-3"><DestinyBadge destiny={it.destiny} /></td>
                    <td className="px-4 py-3"><StatusBadge status={it.status} /></td>
                    <td className="px-4 py-3 text-right text-base font-bold">{isLow && <AlertTriangle className="mr-1 inline h-4 w-4 text-amber-600" />}{it.quantity}</td>
                    <td className="px-4 py-3 text-right text-stone-500">{it.low_stock_threshold}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <button onClick={() => open(it, 'add')} className="btn-outline px-3 py-1.5"><Plus className="h-4 w-4" />Mouvement</button>
                      <button onClick={() => open(it, 'history')} className="btn-ghost p-2" title="Historique"><History className="h-4 w-4" /></button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {selected && mode && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-4" onClick={close}>
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-6 sm:rounded-2xl" onClick={(e) => e.stopPropagation()} role="dialog">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div><h2 className="text-lg font-bold">{mode === 'add' ? 'Nouveau mouvement' : 'Historique'}</h2><p className="text-sm text-stone-500">{selected.title} · stock actuel {selected.quantity}</p></div>
              <button onClick={close} className="btn-ghost p-2" aria-label="Fermer"><X className="h-5 w-5" /></button>
            </div>
            <div className="mb-4 flex gap-2">
              <button onClick={() => setMode('add')} className={`rounded-full px-3 py-1 text-sm ${mode === 'add' ? 'bg-stone-900 text-white' : 'bg-stone-100'}`}>Ajouter</button>
              <button onClick={() => setMode('history')} className={`rounded-full px-3 py-1 text-sm ${mode === 'history' ? 'bg-stone-900 text-white' : 'bg-stone-100'}`}>Historique ({history.length})</button>
            </div>
            {mode === 'add' ? (
              <form onSubmit={submit} className="space-y-4">
                <div><label className="label" htmlFor="mt">Type de mouvement</label>
                  <select id="mt" className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as MovementType })}>{MOVEMENTS.map((m) => <option key={m.value} value={m.value}>{m.sign} {m.label}</option>)}</select></div>
                <div><label className="label" htmlFor="mq">{form.type === 'ajustement' ? 'Nouvelle quantité réelle' : 'Quantité'}</label>
                  <input id="mq" type="number" min={form.type === 'ajustement' ? 0 : 1} required className="input" value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} /></div>
                <div><label className="label" htmlFor="mn">Note (optionnel)</label><input id="mn" className="input" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Ex. prêté à Moussa jusqu'au 15" /></div>
                {error && <Alert>{error}</Alert>}
                <button className="btn-primary w-full">Enregistrer le mouvement</button>
              </form>
            ) : history.length === 0 ? <p className="py-6 text-center text-sm text-stone-500">Aucun mouvement enregistré.</p> : (
              <ul className="divide-y divide-stone-100">
                {history.map((h) => {
                  const m = movementInfo(h.movement_type)
                  return (
                    <li key={h.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                      <div><p className="font-medium">{m.label}</p><p className="text-xs text-stone-500">{formatDate(h.created_at)}{h.note ? ` · ${h.note}` : ''}</p></div>
                      <div className="text-right"><p className={`font-bold ${m.sign === '+' ? 'text-emerald-600' : m.sign === '-' ? 'text-red-600' : 'text-stone-700'}`}>{m.sign === '=' ? '=' : m.sign}{h.quantity}</p><p className="text-xs text-stone-500">→ {h.quantity_after}</p></div>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
