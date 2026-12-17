import { LayoutDashboard, LogOut, Menu, MessageSquare, Plus, X } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { DESTINIES } from '../lib/constants'
import { supabaseConfigured } from '../lib/supabase'
import { Avatar, Logo } from './ui'

export default function Layout() {
  const { user, profile, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const navCls = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-brand-50 text-brand-700' : 'text-stone-600 hover:bg-stone-100'}`

  return (
    <div className="flex min-h-screen flex-col">
      {!supabaseConfigured && (
        <div className="bg-amber-100 px-4 py-2 text-center text-sm text-amber-900">
          Configuration manquante : renseignez VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY dans le fichier .env.
        </div>
      )}
      <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/90 backdrop-blur">
        <div className="container-page flex h-16 items-center justify-between gap-4">
          <Link to="/" onClick={() => setOpen(false)}><Logo /></Link>
          <nav className="hidden items-center gap-1 md:flex">
            <NavLink to="/annonces" end className={navCls}>Toutes les annonces</NavLink>
            {DESTINIES.map((d) => (
              <Link key={d.value} to={`/annonces?destinee=${d.value}`} className="rounded-lg px-3 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100">{d.label}</Link>
            ))}
          </nav>
          <div className="hidden items-center gap-2 md:flex">
            {user ? (
              <>
                <Link to="/espace/declarer" className="btn-accent"><Plus className="h-4 w-4" />Déclarer</Link>
                <Link to="/espace/messages" className="btn-ghost p-2.5" title="Messages"><MessageSquare className="h-5 w-5" /></Link>
                <Link to="/espace" className="flex items-center gap-2 rounded-xl px-2 py-1 hover:bg-stone-100" title="Mon espace">
                  <Avatar name={profile?.full_name} path={profile?.avatar_url} size={34} />
                </Link>
              </>
            ) : (
              <>
                <Link to="/connexion" className="btn-ghost">Connexion</Link>
                <Link to="/inscription" className="btn-primary">Créer un compte</Link>
              </>
            )}
          </div>
          <button className="btn-ghost p-2 md:hidden" onClick={() => setOpen(!open)} aria-label="Menu">
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
        {open && (
          <div className="border-t border-stone-200 bg-white md:hidden">
            <div className="container-page flex flex-col gap-1 py-3" onClick={() => setOpen(false)}>
              <Link to="/annonces" className="rounded-lg px-3 py-2 font-medium hover:bg-stone-100">Toutes les annonces</Link>
              {DESTINIES.map((d) => (
                <Link key={d.value} to={`/annonces?destinee=${d.value}`} className="rounded-lg px-3 py-2 hover:bg-stone-100">{d.label}</Link>
              ))}
              <div className="my-2 border-t border-stone-100" />
              {user ? (
                <>
                  <Link to="/espace/declarer" className="btn-accent"><Plus className="h-4 w-4" />Déclarer un bien ou service</Link>
                  <Link to="/espace" className="flex items-center gap-2 rounded-lg px-3 py-2 hover:bg-stone-100"><LayoutDashboard className="h-4 w-4" />Mon espace</Link>
                  <Link to="/espace/messages" className="flex items-center gap-2 rounded-lg px-3 py-2 hover:bg-stone-100"><MessageSquare className="h-4 w-4" />Messages</Link>
                  <button onClick={async () => { await signOut(); navigate('/') }} className="flex items-center gap-2 rounded-lg px-3 py-2 text-left text-red-600 hover:bg-red-50"><LogOut className="h-4 w-4" />Déconnexion</button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link to="/connexion" className="btn-outline">Connexion</Link>
                  <Link to="/inscription" className="btn-primary">Créer un compte</Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>
      <main className="flex-1"><Outlet /></main>
      <footer className="mt-16 bg-stone-900 text-stone-400">
        <div className="container-page grid gap-8 py-12 sm:grid-cols-3">
          <div className="space-y-3">
            <Logo light />
            <p className="text-sm">La plateforme pour vendre, échanger, offrir, prêter et louer vos biens et services près de chez vous.</p>
          </div>
          <div>
            <p className="mb-3 font-semibold text-white">Explorer</p>
            <ul className="space-y-2 text-sm">
              {DESTINIES.map((d) => <li key={d.value}><Link className="hover:text-white" to={`/annonces?destinee=${d.value}`}>{d.verb}</Link></li>)}
            </ul>
          </div>
          <div>
            <p className="mb-3 font-semibold text-white">Membres</p>
            <ul className="space-y-2 text-sm">
              <li><Link className="hover:text-white" to="/inscription">Créer un compte</Link></li>
              <li><Link className="hover:text-white" to="/espace/declarer">Déclarer un bien</Link></li>
              <li><Link className="hover:text-white" to="/espace/stock">Gérer mon stock</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-stone-800 py-4 text-center text-xs">© {new Date().getFullYear()} WANTAIRE</div>
      </footer>
    </div>
  )
}
