import { ArrowLeft, CalendarDays, ChevronLeft, ChevronRight, Eye, ImageOff, MapPin, MessageSquare, Package, Pencil, Share2, Tag, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ContactButtons from '../components/ContactButtons'
import ContactForm from '../components/ContactForm'
import { Avatar, DestinyBadge, Empty, Photo, Spinner, StatusBadge } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { categoryName, conditionLabel } from '../lib/constants'
import { getItem, getProfile, incrementViews } from '../lib/db'
import { formatDate, priceLabel } from '../lib/format'
import type { Item, Profile } from '../lib/types'

export default function ItemDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [item, setItem] = useState<Item | null | undefined>(undefined)
  const [owner, setOwner] = useState<Profile | null>(null)
  const [idx, setIdx] = useState(0)
  const [contact, setContact] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!id) return
    getItem(id).then((it) => {
      setItem(it && it.status !== 'archive' ? it : it && it.owner_id === user?.uid ? it : null)
      if (it) getProfile(it.owner_id).then(setOwner).catch(() => undefined)
    }).catch(() => setItem(null))
    incrementViews(id)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  if (item === undefined) return <Spinner />
  if (item === null) return <div className="container-page py-16"><Empty title="Annonce introuvable"><Link to="/annonces" className="btn-primary mt-4">Voir les annonces</Link></Empty></div>

  const photos = item.photos
  const isOwner = user?.uid === item.owner_id
  const share = async () => {
    const url = window.location.href
    if (navigator.share) { try { await navigator.share({ title: item.title, url }) } catch { /* annulé */ } }
    else { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000) }
  }

  const details: [string, string][] = [
    ['Type', item.kind === 'bien' ? 'Bien' : 'Service'],
    ['Catégorie', categoryName(item.category_id)],
    ...(item.kind === 'bien' ? [['État', conditionLabel(item.condition)] as [string, string], ['Stock disponible', String(item.quantity)] as [string, string]] : []),
    ...(item.destiny === 'echanger' && item.exchange_wish ? [['Souhaité en échange', item.exchange_wish] as [string, string]] : []),
    ...(item.destiny === 'preter' && item.loan_max_days ? [['Durée max du prêt', `${item.loan_max_days} jours`] as [string, string]] : []),
  ]

  return (
    <div className="container-page py-6">
      <button onClick={() => navigate(-1)} className="btn-ghost -ml-3 mb-3"><ArrowLeft className="h-4 w-4" />Retour</button>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-8">
        <div className="order-1 min-w-0 lg:col-start-1 lg:row-start-1">
          <div className="card overflow-hidden">
            <div className="relative aspect-[4/3] bg-stone-100">
              {photos.length ? <Photo key={photos[idx]} id={photos[idx]} fallback={idx === 0 ? item.thumb : null} alt={item.title} className="h-full w-full object-contain" /> : <div className="flex h-full items-center justify-center text-stone-300"><ImageOff className="h-16 w-16" /></div>}
              {photos.length > 1 && (
                <>
                  <button aria-label="Photo précédente" onClick={() => setIdx((idx - 1 + photos.length) % photos.length)} className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 shadow"><ChevronLeft className="h-5 w-5" /></button>
                  <button aria-label="Photo suivante" onClick={() => setIdx((idx + 1) % photos.length)} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 shadow"><ChevronRight className="h-5 w-5" /></button>
                </>
              )}
            </div>
            {photos.length > 1 && (
              <div className="flex gap-2 overflow-x-auto p-3">
                {photos.map((p, i) => <button key={p} onClick={() => setIdx(i)} className={`h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 ${i === idx ? 'border-brand-500' : 'border-transparent'}`}><Photo id={p} className="h-full w-full object-cover" /></button>)}
              </div>
            )}
          </div>
        </div>
        <div className="order-3 min-w-0 space-y-6 lg:col-start-1 lg:row-start-2">
          <div className="card p-6">
            <h2 className="mb-3 text-lg font-bold">Description</h2>
            <p className="whitespace-pre-line text-stone-700">{item.description || 'Aucune description.'}</p>
          </div>
          <div className="card p-6">
            <h2 className="mb-3 text-lg font-bold">Détails</h2>
            <dl className="grid gap-3 sm:grid-cols-2">
              {details.map(([k, v]) => <div key={k} className="rounded-xl bg-stone-50 p-3"><dt className="text-xs text-stone-500">{k}</dt><dd className="font-medium">{v}</dd></div>)}
            </dl>
          </div>
        </div>

        <div className="order-2 space-y-4 lg:sticky lg:top-20 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:h-fit">
          <div className="card space-y-4 p-6">
            <div className="flex flex-wrap items-center gap-2"><DestinyBadge destiny={item.destiny} />{item.status !== 'disponible' && <StatusBadge status={item.status} />}</div>
            <h1 className="text-2xl font-bold text-stone-900">{item.title}</h1>
            <p className="text-3xl font-bold text-brand-700">{priceLabel(item)}</p>
            <div className="space-y-1.5 text-sm text-stone-600">
              <p className="flex items-center gap-2"><MapPin className="h-4 w-4" />{item.location || 'Lieu non précisé'}</p>
              <p className="flex items-center gap-2"><CalendarDays className="h-4 w-4" />Publiée le {formatDate(item.created_at)}</p>
              <p className="flex items-center gap-2"><Eye className="h-4 w-4" />{item.views} vue{item.views > 1 ? 's' : ''}</p>
              {item.kind === 'bien' && <p className="flex items-center gap-2"><Package className="h-4 w-4" />{item.quantity} disponible{item.quantity > 1 ? 's' : ''}</p>}
              <p className="flex items-center gap-2"><Tag className="h-4 w-4" />{categoryName(item.category_id)}</p>
            </div>
            {isOwner ? (
              <>
                <Link to={`/espace/annonces/${item.id}/modifier`} className="btn-outline w-full"><Pencil className="h-4 w-4" />Modifier mon annonce</Link>
                {owner && !owner.phone && <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">Ajoutez votre téléphone dans <Link to="/espace/profil" className="font-semibold underline">Mon profil</Link> pour que les visiteurs puissent vous appeler ou vous écrire sur WhatsApp.</p>}
              </>
            ) : (
              <>
                <button onClick={() => setContact(true)} className="btn-primary w-full py-3 text-base"><MessageSquare className="h-5 w-5" />Envoyer un message</button>
                <ContactButtons phone={owner?.phone} ownerName={owner?.full_name ?? 'Le dépositaire'} itemTitle={item.title} />
              </>
            )}
            <button onClick={share} className="btn-ghost w-full"><Share2 className="h-4 w-4" />{copied ? 'Lien copié !' : 'Partager'}</button>
          </div>
          {owner && (
            <Link to={`/membres/${owner.id}`} className="card flex items-center gap-3 p-5 transition hover:border-brand-300">
              <Avatar name={owner.full_name} src={owner.avatar} size={52} />
              <div>
                <p className="text-xs text-stone-500">Dépositaire</p>
                <p className="font-semibold">{owner.full_name}</p>
                <p className="text-xs text-stone-500">{owner.city ? `${owner.city} · ` : ''}Membre depuis {formatDate(owner.created_at)}</p>
              </div>
            </Link>
          )}
        </div>
      </div>

      {contact && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4" onClick={() => setContact(false)}>
          <div className="w-full max-w-lg rounded-t-2xl bg-white p-6 sm:rounded-2xl" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Contacter le dépositaire">
            <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-bold">Contacter le dépositaire</h2><button onClick={() => setContact(false)} className="btn-ghost p-2" aria-label="Fermer"><X className="h-5 w-5" /></button></div>
            <ContactForm item={item} ownerName={owner?.full_name ?? 'Dépositaire'} onClose={() => setContact(false)} />
          </div>
        </div>
      )}
    </div>
  )
}
