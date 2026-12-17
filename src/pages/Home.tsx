import { ArrowRight, ArrowRightLeft, BookOpen, Car, Gift, HandCoins, HandHelping, Handshake, Home as HomeIcon, KeyRound, Package, Search, Shirt, Smartphone, Sofa, Wrench } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import ItemCard from '../components/ItemCard'
import { Spinner } from '../components/ui'
import { DESTINIES } from '../lib/constants'
import { supabase } from '../lib/supabase'
import type { Category, Destiny, Item } from '../lib/types'

const destinyIcons: Record<Destiny, typeof Gift> = { vendre: HandCoins, echanger: ArrowRightLeft, offrir: Gift, preter: Handshake, louer: KeyRound }
const catIcons: Record<string, typeof Gift> = { Smartphone, Sofa, Shirt, Car, Home: HomeIcon, Wrench, BookOpen, HandHelping, Package }

export default function Home() {
  const [q, setQ] = useState('')
  const [items, setItems] = useState<Item[] | null>(null)
  const [cats, setCats] = useState<Category[]>([])
  const navigate = useNavigate()

  useEffect(() => {
    supabase.from('items').select('*').neq('status', 'archive').order('created_at', { ascending: false }).limit(8)
      .then(({ data }) => setItems((data as Item[]) ?? []))
    supabase.from('categories').select('*').order('position').then(({ data }) => setCats((data as Category[]) ?? []))
  }, [])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    navigate(`/annonces${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`)
  }

  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-emerald-500 text-white">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-accent-400/30 blur-3xl" />
        <div className="container-page relative py-16 sm:py-24">
          <h1 className="max-w-3xl text-4xl font-extrabold leading-tight sm:text-5xl">
            Ce dont vous n'avez plus besoin est ce que quelqu'un <span className="text-accent-400">cherche</span>.
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-brand-50">Vendez, échangez, offrez, prêtez ou louez vos biens et services. Gratuit, simple et local.</p>
          <form onSubmit={submit} className="mt-8 flex max-w-2xl flex-col gap-2 rounded-2xl bg-white p-2 shadow-xl sm:flex-row">
            <div className="flex flex-1 items-center gap-2 px-3">
              <Search className="h-5 w-5 text-stone-400" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Que recherchez-vous ? (vélo, perceuse, cours de maths…)" className="w-full py-2.5 text-stone-800 outline-none" aria-label="Rechercher" />
            </div>
            <button className="btn-accent px-6">Rechercher</button>
          </form>
          <div className="mt-6 flex flex-wrap gap-3 text-sm">
            <Link to="/espace/declarer" className="inline-flex items-center gap-1 font-semibold text-white underline-offset-4 hover:underline">Déclarer un bien ou un service <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </div>
      </section>

      <section className="container-page -mt-10 relative">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {DESTINIES.map((d) => {
            const Icon = destinyIcons[d.value]
            return (
              <Link key={d.value} to={`/annonces?destinee=${d.value}`} className={`group rounded-2xl bg-gradient-to-br ${d.tile} p-5 text-white shadow-lg transition hover:-translate-y-1`}>
                <Icon className="h-8 w-8" />
                <p className="mt-3 text-lg font-bold">{d.label}</p>
                <p className="text-sm text-white/85">{d.desc}</p>
              </Link>
            )
          })}
        </div>
      </section>

      <section className="container-page mt-14">
        <div className="mb-5 flex items-end justify-between">
          <h2 className="text-2xl font-bold text-stone-900">Dernières annonces</h2>
          <Link to="/annonces" className="text-sm font-semibold text-brand-700 hover:underline">Tout voir</Link>
        </div>
        {items === null ? <Spinner /> : items.length === 0 ? (
          <div className="card p-10 text-center text-stone-500">Aucune annonce pour le moment. <Link to="/espace/declarer" className="font-semibold text-brand-700">Soyez le premier à déclarer un bien !</Link></div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">{items.map((it) => <ItemCard key={it.id} item={it} />)}</div>
        )}
      </section>

      <section className="container-page mt-14">
        <h2 className="mb-5 text-2xl font-bold text-stone-900">Catégories</h2>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-9">
          {cats.map((c) => {
            const Icon = catIcons[c.icon ?? 'Package'] ?? Package
            return (
              <Link key={c.id} to={`/annonces?categorie=${c.id}`} className="card flex flex-col items-center gap-2 p-4 text-center text-sm font-medium transition hover:border-brand-300 hover:text-brand-700">
                <Icon className="h-6 w-6 text-brand-600" />{c.name}
              </Link>
            )
          })}
        </div>
      </section>

      <section className="container-page mt-14">
        <div className="card grid gap-6 p-8 sm:grid-cols-3">
          {[
            ['1. Créez votre profil', 'Inscription gratuite en une minute.'],
            ['2. Déclarez votre bien', 'Photos, description, prix et destinée : vendre, échanger, offrir, prêter ou louer.'],
            ['3. Échangez avec les intéressés', 'Recevez les messages et suivez votre stock depuis votre espace.'],
          ].map(([t, d]) => (
            <div key={t}><p className="text-lg font-bold text-stone-900">{t}</p><p className="mt-1 text-sm text-stone-600">{d}</p></div>
          ))}
        </div>
      </section>
    </>
  )
}
