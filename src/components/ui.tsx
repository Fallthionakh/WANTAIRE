import { Eye, EyeOff, ImageOff, Loader2 } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { destinyInfo, statusInfo } from '../lib/constants'
import { initials } from '../lib/format'
import { getPhoto } from '../lib/db'
import type { Destiny, ItemStatus } from '../lib/types'

export function DestinyBadge({ destiny, className = '' }: { destiny: Destiny; className?: string }) {
  const d = destinyInfo(destiny)
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${d.badge} ${className}`}>{d.verb}</span>
}

export function StatusBadge({ status }: { status: ItemStatus }) {
  const s = statusInfo(status)
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.cls}`}>{s.label}</span>
}

export function Avatar({ name, src, size = 40 }: { name?: string | null; src?: string | null; size?: number }) {
  const url = src
  return url ? (
    <img src={url} alt={name ?? ''} className="rounded-full object-cover" style={{ width: size, height: size }} />
  ) : (
    <div className="flex items-center justify-center rounded-full bg-brand-100 font-semibold text-brand-700" style={{ width: size, height: size, fontSize: size / 2.6 }}>
      {initials(name)}
    </div>
  )
}

export function Spinner({ label = 'Chargement…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-stone-500">
      <Loader2 className="h-5 w-5 animate-spin" /> {label}
    </div>
  )
}

export function Empty({ icon, title, children }: { icon?: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-14 text-center">
      {icon && <div className="text-stone-400">{icon}</div>}
      <p className="text-lg font-semibold text-stone-800">{title}</p>
      {children && <div className="text-sm text-stone-500">{children}</div>}
    </div>
  )
}

export function Alert({ kind = 'error', children }: { kind?: 'error' | 'success' | 'info'; children: ReactNode }) {
  const cls = kind === 'error' ? 'bg-red-50 text-red-800 border-red-200' : kind === 'success' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-sky-50 text-sky-800 border-sky-200'
  return <div className={`rounded-xl border px-4 py-3 text-sm ${cls}`}>{children}</div>
}

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="flex items-center gap-2">
      <img src="/favicon.svg" alt="" className="h-8 w-8" />
      <span className={`text-xl font-extrabold tracking-tight ${light ? 'text-white' : 'text-stone-900'}`}>
        WANT<span className="text-brand-600">AIRE</span>
      </span>
    </span>
  )
}

export function Photo({ id, alt = '', className = '', fallback }: { id?: string | null; alt?: string; className?: string; fallback?: string | null }) {
  const [src, setSrc] = useState<string | null>(fallback ?? null)
  useEffect(() => {
    let alive = true
    if (id) getPhoto(id).then((d) => { if (alive && d) setSrc(d) })
    return () => { alive = false }
  }, [id])
  if (!src) return <div className={`flex items-center justify-center bg-stone-100 text-stone-300 ${className}`}><ImageOff className="h-8 w-8" /></div>
  return <img src={src} alt={alt} className={className} />
}

export function PasswordInput({ id, value, onChange, autoComplete, minLength }: { id: string; value: string; onChange: (v: string) => void; autoComplete?: string; minLength?: number }) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <input id={id} type={show ? 'text' : 'password'} required minLength={minLength} autoComplete={autoComplete} className="input pr-11" value={value} onChange={(e) => onChange(e.target.value)} />
      <button type="button" onClick={() => setShow(!show)} className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-stone-500 hover:text-stone-800"
        aria-label={show ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} title={show ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}>
        {show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
      </button>
    </div>
  )
}
