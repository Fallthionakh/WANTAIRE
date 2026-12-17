import { ArrowRight, ArrowRightLeft, BookOpen, Car, Gift, HandCoins, HandHelping, Handshake, Home as HomeIcon, KeyRound, Package, Search, Shirt, Smartphone, Sofa, Wrench } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import ItemCard from '../components/ItemCard'
import { Spinner } from '../components/ui'
import { CATEGORIES, DESTINIES } from '../lib/constants'
import { listItems } from '../lib/db'
import type { Destiny, Item } from '../lib/types'

const destinyIcons: Record<Destiny, typeof Gift> = { vendre: HandCoins, echanger: ArrowRightLeft, offrir: Gift, preter: Handshake, louer: KeyRound }
const catIcons: Record<string, typeof Gift> = { Smartphone, Sofa, Shirt, Car, Home: HomeIcon, Wrench, BookOpen, HandHelping, Package }

export default function Home() {
  const [q, setQ] = useState('')
  const [items, setItems] = useState<Item[] | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    listItems(40).then((d) => setItems(d.slice(0, 8))).catch(() => setItems([]))
  }, [])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    navigate(`/annonces${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`)
  }

  return (
    <>
      <section className="relative overflow-hidden bg-brand-800 text-white">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(52,211,153,0.35),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(249,115,22,0.18),transparent_50%)]" />
        <div className="container-page relative pb-24 pt-12 sm:pb-32 sm:pt-20">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-brand-50 ring-1 ring-white/15 backdrop-blur">Vendre · Échanger · Offrir · Prêter · Louer</p>
          <h1 className="max-w-3xl text-[2rem] font-bold leading-[1.15] tracking-tight text-white sm:text-5xl sm:leading-[1.1]">
            Ce dont vous n'avez plus besoin est ce que quelqu'un <span className="text-accent-400">cherche</span>.
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-brand-50/85 sm:text-lg">Vendez, échangez, offrez, prêtez ou louez vos biens et services, simplement et près de chez vous.</p>
          <form onSubmit={submit} className="mt-8 flex max-w-2xl items-center gap-2 rounded-2xl bg-white p-1.5 shadow-lift">
            <div className="flex min-w-0 flex-1 items-center gap-2 pl-3">
              <Search className="h-5 w-5 shrink-0 text-stone-400" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Que recherchez-vous ?" className="w-full min-w-0 bg-transparent py-2.5 text-[15px] text-stone-800 outline-none placeholder:text-stone-400" aria-label="Rechercher" />
            </div>
            <button className="btn-accent shrink-0 px-5" aria-label="Rechercher"><Search className="h-4 w-4 sm:hidden" /><span className="hidden sm:inline">Rechercher</span></button>
          </form>
          <Link to="/espace/declarer" className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-white/90 underline-offset-4 hover:text-white hover:underline">Déclarer un bien ou un service <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>

      <section className="container-page relative -mt-14 sm:-mt-16">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4">
          {DESTINIES.map((d, i) => {
            const Icon = destinyIcons[d.value]
            return (
              <Link key={d.value} to={`/annonces?destinee=${d.value}`} className={`card group p-4 transition duration-200 hover:-translate-y-0.5 hover:shadow-lift sm:p-5 ${i === DESTINIES.length - 1 ? 'col-span-2 sm:col-span-1' : ''}`}>
                <span className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ring-1 ${d.soft}`}><Icon className="h-5 w-5" /></span>
                <p className="mt-3 font-semibold text-stone-900">{d.label}</p>
                <p className="mt-0.5 text-sm leading-snug text-stone-500">{d.desc}</p>
              </Link>
            )
          })}
        </div>
      </section>

      <section className="container-page mt-14">
        <div className="mb-5 flex items-end justify-between">
          <h2 className="text-xl font-bold sm:text-2xl">Dernières annonces</h2>
          <Link to="/annonces" className="text-sm font-semibold text-brand-700 hover:underline">Tout voir</Link>
        </div>
        {items === null ? <Spinner /> : items.length === 0 ? (
          <div className="card p-10 text-center text-stone-500">Aucune annonce pour le moment. <Link to="/espace/declarer" className="font-semibold text-brand-700">Soyez le premier à déclarer un bien !</Link></div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">{items.map((it) => <ItemCard key={it.id} item={it} />)}</div>
        )}
      </section>

      <section className="container-page mt-14">
        <h2 className="mb-5 text-xl font-bold sm:text-2xl">Catégories</h2>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-9">
          {CATEGORIES.map((c) => {
            const Icon = catIcons[c.icon] ?? Package
            return (
              <Link key={c.id} to={`/annonces?categorie=${c.id}`} className="card flex flex-col items-center gap-2 p-4 text-center text-sm font-medium text-stone-700 transition duration-200 hover:-translate-y-0.5 hover:text-brand-700 hover:shadow-lift">
                <Icon className="h-6 w-6 text-brand-600" />{c.name}
              </Link>
            )
          })}
        </div>
      </section>

      <section className="container-page mt-14">
        <div className="card grid gap-6 p-6 sm:grid-cols-3 sm:p-8">
          {[
            ['1. Créez votre profil', 'Inscription en une minute.'],
            ['2. Déclarez votre bien', 'Photos, description, prix et destinée : vendre, échanger, offrir, prêter ou louer.'],
            ['3. Échangez avec les intéressés', 'Recevez les messages et suivez votre stock depuis votre espace.'],
          ].map(([t, d]) => (
            <div key={t}><p className="font-semibold text-stone-900">{t}</p><p className="mt-1 text-sm text-stone-600">{d}</p></div>
          ))}
        </div>
      </section>
    </>
  )
}
