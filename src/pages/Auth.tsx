import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Alert, Logo } from '../components/ui'
import { supabase } from '../lib/supabase'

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

const translate = (msg: string) => {
  if (/invalid login/i.test(msg)) return 'Email ou mot de passe incorrect.'
  if (/already registered/i.test(msg)) return 'Un compte existe déjà avec cet email.'
  if (/email not confirmed/i.test(msg)) return 'Veuillez confirmer votre email (vérifiez votre boîte de réception).'
  if (/at least 6/i.test(msg)) return 'Le mot de passe doit contenir au moins 6 caractères.'
  return msg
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
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setBusy(false)
    if (error) return setError(translate(error.message))
    navigate(from, { replace: true })
  }
  return (
    <AuthCard title="Connexion" subtitle={<>Pas encore membre ? <Link to="/inscription" className="font-semibold text-brand-700">Créer un compte</Link></>}>
      <form onSubmit={submit} className="space-y-4">
        <div><label className="label" htmlFor="email">Email</label><input id="email" type="email" required autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div><label className="label" htmlFor="pw">Mot de passe</label><input id="pw" type="password" required autoComplete="current-password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        {error && <Alert>{error}</Alert>}
        <button disabled={busy} className="btn-primary w-full">{busy ? 'Connexion…' : 'Se connecter'}</button>
        <p className="text-center text-sm"><Link to="/mot-de-passe-oublie" className="text-brand-700 hover:underline">Mot de passe oublié ?</Link></p>
      </form>
    </AuthCard>
  )
}

export function Register() {
  const [f, setF] = useState({ full_name: '', email: '', phone: '', city: '', password: '' })
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setError('')
    const { data, error } = await supabase.auth.signUp({
      email: f.email, password: f.password,
      options: { data: { full_name: f.full_name, phone: f.phone, city: f.city }, emailRedirectTo: `${window.location.origin}/espace` },
    })
    setBusy(false)
    if (error) return setError(translate(error.message))
    if (data.session) navigate('/espace', { replace: true })
    else setDone(true)
  }
  if (done) return <AuthCard title="Vérifiez vos emails"><Alert kind="success">Un lien de confirmation a été envoyé à <b>{f.email}</b>. Cliquez dessus pour activer votre compte.</Alert></AuthCard>
  return (
    <AuthCard title="Créer un compte" subtitle={<>Déjà membre ? <Link to="/connexion" className="font-semibold text-brand-700">Se connecter</Link></>}>
      <form onSubmit={submit} className="space-y-4">
        <div><label className="label" htmlFor="fn">Nom complet *</label><input id="fn" required className="input" value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} /></div>
        <div><label className="label" htmlFor="em">Email *</label><input id="em" type="email" required autoComplete="email" className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="ph">Téléphone</label><input id="ph" type="tel" className="input" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
          <div><label className="label" htmlFor="ci">Ville / quartier</label><input id="ci" className="input" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} /></div>
        </div>
        <div><label className="label" htmlFor="pw2">Mot de passe * (6 caractères min.)</label><input id="pw2" type="password" minLength={6} required autoComplete="new-password" className="input" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></div>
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
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reinitialiser` })
    if (error) setError(translate(error.message)); else setSent(true)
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
    const { error } = await supabase.auth.updateUser({ password: pw })
    if (error) setError(translate(error.message)); else navigate('/espace')
  }
  return (
    <AuthCard title="Nouveau mot de passe">
      <form onSubmit={submit} className="space-y-4">
        <div><label className="label" htmlFor="np">Nouveau mot de passe</label><input id="np" type="password" minLength={6} required className="input" value={pw} onChange={(e) => setPw(e.target.value)} /></div>
        {error && <Alert>{error}</Alert>}
        <button className="btn-primary w-full">Enregistrer</button>
      </form>
    </AuthCard>
  )
}
