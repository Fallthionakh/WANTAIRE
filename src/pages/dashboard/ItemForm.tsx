import { ArrowLeft, ArrowRight, Check, ImagePlus, Loader2, Package, Wrench, X } from 'lucide-react'
import { useEffect, useState, type ChangeEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Alert, DestinyBadge, Spinner } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { CONDITIONS, DESTINIES, RENT_UNITS } from '../../lib/constants'
import { priceLabel } from '../../lib/format'
import { publicUrl, supabase } from '../../lib/supabase'
import type { Category, Condition, Destiny, Item, ItemKind, RentUnit } from '../../lib/types'

interface FormState {
  kind: ItemKind; destiny: Destiny; title: string; description: string; category_id: string
  price: string; rent_unit: RentUnit; exchange_wish: string; loan_max_days: string
  condition: Condition | ''; location: string; quantity: string; low_stock_threshold: string; photos: string[]
}
const empty: FormState = { kind: 'bien', destiny: 'vendre', title: '', description: '', category_id: '', price: '', rent_unit: 'jour', exchange_wish: '', loan_max_days: '', condition: 'bon', location: '', quantity: '1', low_stock_threshold: '1', photos: [] }
const STEPS = ['Destinée', 'Description', 'Photos & validation']

export default function ItemForm() {
  const { id } = useParams()
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const [f, setF] = useState<FormState>({ ...empty })
  const [cats, setCats] = useState<Category[]>([])
  const [step, setStep] = useState(0)
  const [loading, setLoading] = useState(Boolean(id))
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const up = (patch: Partial<FormState>) => setF((s) => ({ ...s, ...patch }))

  useEffect(() => { supabase.from('categories').select('*').order('position').then(({ data }) => setCats((data as Category[]) ?? [])) }, [])
  useEffect(() => { if (!id && profile?.city) up({ location: profile.city }) }, [id, profile?.city])
  useEffect(() => {
    if (!id) { setF((s) => ({ ...empty, location: s.location })); setStep(0); return }
    supabase.from('items').select('*').eq('id', id).maybeSingle().then(({ data }) => {
      const it = data as Item | null
      if (!it || it.owner_id !== user?.id) { navigate('/espace/annonces'); return }
      setF({
        kind: it.kind, destiny: it.destiny, title: it.title, description: it.description, category_id: it.category_id ? String(it.category_id) : '',
        price: it.price != null ? String(it.price) : '', rent_unit: it.rent_unit ?? 'jour', exchange_wish: it.exchange_wish ?? '',
        loan_max_days: it.loan_max_days ? String(it.loan_max_days) : '', condition: it.condition ?? '', location: it.location ?? '',
        quantity: String(it.quantity), low_stock_threshold: String(it.low_stock_threshold), photos: it.photos,
      })
      setLoading(false)
    })
  }, [id, user?.id, navigate])

  const needsPrice = f.destiny === 'vendre' || f.destiny === 'louer'

  const validate = (s: number): string => {
    if (s >= 1) {
      if (f.title.trim().length < 3) return 'Le titre doit contenir au moins 3 caractères.'
      if (!f.category_id) return 'Choisissez une catégorie.'
      if (needsPrice && (f.price === '' || Number(f.price) < 0)) return f.destiny === 'louer' ? 'Indiquez le prix de location.' : 'Indiquez le prix de vente.'
      if (f.kind === 'bien' && !id && (f.quantity === '' || Number(f.quantity) < 0)) return 'Indiquez la quantité disponible.'
    }
    return ''
  }
  const next = () => { const e = validate(step); setError(e); if (!e) setStep(step + 1) }

  const onFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, 6 - f.photos.length)
    e.target.value = ''
    if (!files.length || !user) return
    setUploading(true); setError('')
    const paths: string[] = []
    for (const file of files) {
      if (file.size > 5 * 1024 * 1024) { setError(`${file.name} dépasse 5 Mo.`); continue }
      const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
      const path = `${user.id}/${crypto.randomUUID()}.${ext}`
      const { error } = await supabase.storage.from('media').upload(path, file, { contentType: file.type })
      if (error) setError(error.message); else paths.push(path)
    }
    setF((s) => ({ ...s, photos: [...s.photos, ...paths] }))
    setUploading(false)
  }
  const removePhoto = async (p: string) => {
    up({ photos: f.photos.filter((x) => x !== p) })
    if (!id) await supabase.storage.from('media').remove([p])
  }

  const save = async () => {
    const e = validate(2); if (e) return setError(e)
    if (!user) return
    setSaving(true); setError('')
    const payload = {
      kind: f.kind, destiny: f.destiny, title: f.title.trim(), description: f.description.trim(),
      category_id: Number(f.category_id), price: needsPrice ? Number(f.price) : null,
      rent_unit: f.destiny === 'louer' ? f.rent_unit : null, exchange_wish: f.destiny === 'echanger' ? f.exchange_wish.trim() || null : null,
      loan_max_days: f.destiny === 'preter' && f.loan_max_days ? Number(f.loan_max_days) : null,
      condition: f.kind === 'bien' && f.condition ? f.condition : null, location: f.location.trim() || null,
      low_stock_threshold: Number(f.low_stock_threshold || 0), photos: f.photos,
    }
    if (id) {
      const { error } = await supabase.from('items').update(payload).eq('id', id)
      setSaving(false)
      if (error) return setError(error.message)
      return navigate(`/annonces/${id}`)
    }
    const qty = f.kind === 'bien' ? Number(f.quantity) : 1
    const { data, error } = await supabase.from('items').insert({ ...payload, owner_id: user.id, quantity: f.kind === 'bien' ? 0 : 1, status: 'disponible' }).select('id').single()
    if (error || !data) { setSaving(false); return setError(error?.message ?? 'Erreur') }
    if (f.kind === 'bien' && qty > 0) {
      await supabase.from('stock_movements').insert({ item_id: data.id, owner_id: user.id, movement_type: 'entree', quantity: qty, note: 'Stock initial' })
    }
    setSaving(false)
    navigate(`/annonces/${data.id}`)
  }

  if (loading) return <Spinner />

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{id ? "Modifier l'annonce" : 'Déclarer un bien ou un service'}</h1>
      <ol className="flex gap-2">
        {STEPS.map((s, i) => (
          <li key={s} className={`flex flex-1 items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold sm:text-sm ${i === step ? 'bg-brand-600 text-white' : i < step ? 'bg-brand-100 text-brand-800' : 'bg-stone-100 text-stone-500'}`}>
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/30">{i < step ? <Check className="h-4 w-4" /> : i + 1}</span><span className="truncate">{s}</span>
          </li>
        ))}
      </ol>

      <div className="card space-y-6 p-6">
        {step === 0 && (
          <>
            <div>
              <p className="label">Que déclarez-vous ?</p>
              <div className="grid grid-cols-2 gap-3">
                {([['bien', 'Un bien', 'Objet, véhicule, logement…', Package], ['service', 'Un service', 'Cours, réparation, transport…', Wrench]] as const).map(([v, l, d, Icon]) => (
                  <button type="button" key={v} onClick={() => up({ kind: v })} className={`rounded-2xl border-2 p-4 text-left transition ${f.kind === v ? 'border-brand-500 bg-brand-50' : 'border-stone-200 hover:border-stone-300'}`}>
                    <Icon className="h-6 w-6 text-brand-600" /><p className="mt-2 font-semibold">{l}</p><p className="text-xs text-stone-500">{d}</p>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="label">Quelle est sa destinée ?</p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                {DESTINIES.map((d) => (
                  <button type="button" key={d.value} onClick={() => up({ destiny: d.value })} className={`rounded-2xl border-2 p-4 text-center transition ${f.destiny === d.value ? 'border-brand-500 bg-brand-50' : 'border-stone-200 hover:border-stone-300'}`}>
                    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${d.badge}`}>{d.label}</span>
                    <p className="mt-2 text-xs text-stone-500">{d.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {step === 1 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><label className="label" htmlFor="t">Titre *</label><input id="t" className="input" maxLength={120} value={f.title} onChange={(e) => up({ title: e.target.value })} placeholder="Ex. Vélo VTT 26 pouces" /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="d">Description</label><textarea id="d" rows={5} className="input" value={f.description} onChange={(e) => up({ description: e.target.value })} placeholder="Décrivez votre bien ou service : caractéristiques, conditions, disponibilités…" /></div>
            <div><label className="label" htmlFor="c">Catégorie *</label>
              <select id="c" className="input" value={f.category_id} onChange={(e) => up({ category_id: e.target.value })}><option value="">Choisir…</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            <div><label className="label" htmlFor="l">Localisation</label><input id="l" className="input" value={f.location} onChange={(e) => up({ location: e.target.value })} placeholder="Ville, quartier" /></div>
            {needsPrice && (
              <div><label className="label" htmlFor="p">{f.destiny === 'louer' ? 'Prix de location (FCFA) *' : 'Prix de vente (FCFA) *'}</label><input id="p" type="number" min={0} className="input" value={f.price} onChange={(e) => up({ price: e.target.value })} /></div>
            )}
            {f.destiny === 'louer' && (
              <div><label className="label" htmlFor="u">Par</label><select id="u" className="input" value={f.rent_unit} onChange={(e) => up({ rent_unit: e.target.value as RentUnit })}>{RENT_UNITS.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}</select></div>
            )}
            {f.destiny === 'echanger' && (
              <div className="sm:col-span-2"><label className="label" htmlFor="x">Ce que je souhaite en échange</label><input id="x" className="input" value={f.exchange_wish} onChange={(e) => up({ exchange_wish: e.target.value })} placeholder="Ex. une tablette, des livres…" /></div>
            )}
            {f.destiny === 'preter' && (
              <div><label className="label" htmlFor="m">Durée maximale du prêt (jours)</label><input id="m" type="number" min={1} className="input" value={f.loan_max_days} onChange={(e) => up({ loan_max_days: e.target.value })} /></div>
            )}
            {f.kind === 'bien' && (
              <>
                <div><label className="label" htmlFor="e">État</label><select id="e" className="input" value={f.condition} onChange={(e) => up({ condition: e.target.value as Condition })}>{CONDITIONS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</select></div>
                {!id && <div><label className="label" htmlFor="q">Quantité en stock *</label><input id="q" type="number" min={0} className="input" value={f.quantity} onChange={(e) => up({ quantity: e.target.value })} /></div>}
                <div><label className="label" htmlFor="s">Seuil d'alerte de stock faible</label><input id="s" type="number" min={0} className="input" value={f.low_stock_threshold} onChange={(e) => up({ low_stock_threshold: e.target.value })} /></div>
                {id && <p className="text-sm text-stone-500 sm:col-span-2">La quantité ({f.quantity}) se modifie depuis la page Gestion de stock.</p>}
              </>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <div>
              <p className="label">Photos ({f.photos.length}/6)</p>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
                {f.photos.map((p, i) => (
                  <div key={p} className="relative aspect-square overflow-hidden rounded-xl bg-stone-100">
                    <img src={publicUrl(p)!} alt="" className="h-full w-full object-cover" />
                    {i === 0 && <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1.5 text-[10px] text-white">Principale</span>}
                    <button type="button" onClick={() => removePhoto(p)} className="absolute right-1 top-1 rounded-full bg-white/90 p-1" aria-label="Retirer"><X className="h-3.5 w-3.5" /></button>
                  </div>
                ))}
                {f.photos.length < 6 && (
                  <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-stone-300 text-xs text-stone-500 hover:border-brand-400 hover:text-brand-700">
                    {uploading ? <Loader2 className="h-6 w-6 animate-spin" /> : <ImagePlus className="h-6 w-6" />}Ajouter
                    <input type="file" accept="image/*" multiple className="hidden" onChange={onFiles} disabled={uploading} />
                  </label>
                )}
              </div>
            </div>
            <div className="rounded-2xl bg-stone-50 p-5">
              <p className="mb-2 text-sm font-semibold text-stone-500">Récapitulatif</p>
              <div className="flex flex-wrap items-center gap-2"><DestinyBadge destiny={f.destiny} /><span className="text-sm text-stone-600">{f.kind === 'bien' ? 'Bien' : 'Service'} · {cats.find((c) => String(c.id) === f.category_id)?.name}</span></div>
              <p className="mt-2 text-lg font-bold">{f.title}</p>
              <p className="font-semibold text-brand-700">{priceLabel({ destiny: f.destiny, price: f.price === '' ? null : Number(f.price), currency: 'FCFA', rent_unit: f.rent_unit, loan_max_days: f.loan_max_days ? Number(f.loan_max_days) : null })}</p>
              {f.kind === 'bien' && <p className="text-sm text-stone-600">Quantité : {f.quantity}</p>}
            </div>
          </div>
        )}

        {error && <Alert>{error}</Alert>}
        <div className="flex justify-between gap-3">
          {step > 0 ? <button type="button" className="btn-outline" onClick={() => { setError(''); setStep(step - 1) }}><ArrowLeft className="h-4 w-4" />Précédent</button> : <span />}
          {step < 2 ? <button type="button" className="btn-primary" onClick={next}>Suivant<ArrowRight className="h-4 w-4" /></button>
            : <button type="button" className="btn-accent" disabled={saving || uploading} onClick={save}>{saving ? 'Enregistrement…' : id ? 'Enregistrer les modifications' : 'Publier mon annonce'}</button>}
        </div>
      </div>
    </div>
  )
}
