import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Alert, Logo, PasswordInput } from '../components/ui'
import { confirmPasswordReset, createUserWithEmailAndPassword, sendPasswordResetEmail, signInWithEmailAndPassword, updateProfile as updateAuthProfile } from 'firebase/auth'
import { createProfile } from '../lib/db'
import { auth } from '../lib/firebase'
import { errMsg } from '../lib/format'

function AuthCard({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children: ReactNode }) {
  return (
    <div className="container-page flex justify-center py-12">
      <div className="card w-full max-w-md p-8">
        <div className="mb-6 flex justify-center"><Logo /></div>
        <h1 className="text-center text-2xl font-bold">{title}</h1>
        {subtitle && <p className="mt-1 text-center text-sm text-stone-500">{subtitle}</p>}
        <div className="mt-6">{children}</div>
      </div>
    </div>
  )
}

// Réessaie une fois après une coupure réseau passagère
async function withRetry<T>(fn: () => Promise<T>): Promise<T> {
  try { return await fn() } catch (err) {
    if ((err as { code?: string }).code !== 'auth/network-request-failed') throw err
    await new Promise((r) => setTimeout(r, 1500))
    return fn()
  }
}

export function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/espace'

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setError('')
    try {
      await withRetry(() => signInWithEmailAndPassword(auth, email.trim(), password))
      navigate(from, { replace: true })
    } catch (err) { setError(errMsg(err)) } finally { setBusy(false) }
  }
  return (
    <AuthCard title="Connexion" subtitle={<>Pas encore membre ? <Link to="/inscription" className="font-semibold text-brand-700">Créer un compte</Link></>}>
      <form onSubmit={submit} className="space-y-4">
        <div><label className="label" htmlFor="email">Email</label><input id="email" type="email" required autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div><label className="label" htmlFor="pw">Mot de passe</label><PasswordInput id="pw" autoComplete="current-password" value={password} onChange={setPassword} /></div>
        {error && <Alert>{error}</Alert>}
        <button disabled={busy} className="btn-primary w-full">{busy ? 'Connexion…' : 'Se connecter'}</button>
        <p className="text-center text-sm"><Link to="/mot-de-passe-oublie" className="text-brand-700 hover:underline">Mot de passe oublié ?</Link></p>
      </form>
    </AuthCard>
  )
}

export function Register() {
  const { refreshProfile } = useAuth()
  const [f, setF] = useState({ full_name: '', email: '', phone: '', city: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setError('')
    try {
      const cred = await withRetry(() => createUserWithEmailAndPassword(auth, f.email.trim(), f.password))
      await updateAuthProfile(cred.user, { displayName: f.full_name.trim() })
      await withRetry(() => createProfile(cred.user.uid, { full_name: f.full_name.trim(), phone: f.phone.trim() || null, city: f.city.trim() || null }))
      await refreshProfile()
      navigate('/espace', { replace: true })
    } catch (err) { setError(errMsg(err)) } finally { setBusy(false) }
  }
  return (
    <AuthCard title="Créer un compte" subtitle={<>Déjà membre ? <Link to="/connexion" className="font-semibold text-brand-700">Se connecter</Link></>}>
      <form onSubmit={submit} className="space-y-4">
        <div><label className="label" htmlFor="fn">Nom complet *</label><input id="fn" required className="input" value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} /></div>
        <div><label className="label" htmlFor="em">Email *</label><input id="em" type="email" required autoComplete="email" className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="ph">Téléphone</label><input id="ph" type="tel" className="input" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
          <div><label className="label" htmlFor="ci">Ville / quartier</label><input id="ci" className="input" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} /></div>
        </div>
        <div><label className="label" htmlFor="pw2">Mot de passe * (6 caractères min.)</label><PasswordInput id="pw2" minLength={6} autoComplete="new-password" value={f.password} onChange={(v) => setF({ ...f, password: v })} /></div>
        {error && <Alert>{error}</Alert>}
        <button disabled={busy} className="btn-primary w-full">{busy ? 'Création…' : 'Créer mon compte'}</button>
      </form>
    </AuthCard>
  )
}

export function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setError('')
    try {
      await sendPasswordResetEmail(auth, email.trim(), { url: `${window.location.origin}/connexion` })
      setSent(true)
    } catch (err) { setError(errMsg(err)) }
  }
  return (
    <AuthCard title="Mot de passe oublié" subtitle="Recevez un lien pour choisir un nouveau mot de passe.">
      {sent ? <Alert kind="success">Si un compte existe pour {email}, un email vient de lui être envoyé.</Alert> : (
        <form onSubmit={submit} className="space-y-4">
          <div><label className="label" htmlFor="fe">Email</label><input id="fe" type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          {error && <Alert>{error}</Alert>}
          <button className="btn-primary w-full">Envoyer le lien</button>
        </form>
      )}
    </AuthCard>
  )
}

export function ResetPassword() {
  const [pw, setPw] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setError('')
    const code = new URLSearchParams(window.location.search).get('oobCode')
    if (!code) return setError('Lien invalide ou expiré.')
    try {
      await confirmPasswordReset(auth, code, pw)
      navigate('/connexion')
    } catch (err) { setError(errMsg(err)) }
  }
  return (
    <AuthCard title="Nouveau mot de passe">
      <form onSubmit={submit} className="space-y-4">
        <div><label className="label" htmlFor="np">Nouveau mot de passe</label><PasswordInput id="np" minLength={6} autoComplete="new-password" value={pw} onChange={setPw} /></div>
        {error && <Alert>{error}</Alert>}
        <button className="btn-primary w-full">Enregistrer</button>
      </form>
    </AuthCard>
  )
}
