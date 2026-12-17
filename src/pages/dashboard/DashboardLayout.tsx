import { Boxes, LayoutDashboard, List, LogOut, MessageSquare, Plus, UserRound } from 'lucide-react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Avatar } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'

const links = [
  { to: '/espace', label: "Vue d'ensemble", icon: LayoutDashboard, end: true },
  { to: '/espace/declarer', label: 'Déclarer', icon: Plus },
  { to: '/espace/annonces', label: 'Mes annonces', icon: List },
  { to: '/espace/stock', label: 'Gestion de stock', icon: Boxes },
  { to: '/espace/messages', label: 'Messages', icon: MessageSquare },
  { to: '/espace/profil', label: 'Mon profil', icon: UserRound },
]

export default function DashboardLayout() {
  const { profile, user, signOut } = useAuth()
  const navigate = useNavigate()
  return (
    <div className="container-page py-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="min-w-0 space-y-3">
          <div className="card hidden items-center gap-3 p-4 lg:flex">
            <Avatar name={profile?.full_name} src={profile?.avatar} size={44} />
            <div className="min-w-0"><p className="truncate font-semibold">{profile?.full_name ?? 'Membre'}</p><p className="truncate text-xs text-stone-500">{user?.email}</p></div>
          </div>
          <nav className="card flex gap-1 overflow-x-auto p-2 lg:flex-col">
            {links.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className={({ isActive }) => `flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium ${isActive ? 'bg-brand-50 text-brand-700' : 'text-stone-600 hover:bg-stone-100'}`}>
                <Icon className="h-4 w-4" />{label}
              </NavLink>
            ))}
            <button onClick={async () => { await signOut(); navigate('/') }} className="flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50"><LogOut className="h-4 w-4" />Déconnexion</button>
          </nav>
        </aside>
        <section className="min-w-0"><Outlet /></section>
      </div>
    </div>
  )
}
