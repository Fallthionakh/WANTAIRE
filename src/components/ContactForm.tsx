import { CheckCircle2, Send } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { contactOwner } from '../lib/db'
import { errMsg } from '../lib/format'
import type { Item } from '../lib/types'
import { Alert } from './ui'

export default function ContactForm({ item, ownerName, onClose }: { item: Item; ownerName: string; onClose?: () => void }) {
  const { user, profile } = useAuth()
  const itemTitle = item.title
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: `Bonjour, votre annonce « ${itemTitle} » m'intéresse. Est-elle toujours disponible ?` })
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [convId, setConvId] = useState<string | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setSending(true); setError('')
    try {
      const id = await contactOwner(item, ownerName, form.message, user
        ? { uid: user.uid, name: profile?.full_name ?? user.email ?? 'Membre' }
        : { guest_name: form.name, guest_email: form.email, guest_phone: form.phone || null })
      setConvId(id)
    } catch (err) {
      setError(errMsg(err))
    } finally {
      setSending(false)
    }
  }

  if (convId) return (
    <div className="space-y-3 text-center">
      <CheckCircle2 className="mx-auto h-12 w-12 text-brand-600" />
      <p className="font-semibold">Message envoyé au dépositaire !</p>
      {user ? (
        <Link to={`/espace/messages/${convId}`} className="btn-primary">Suivre la conversation</Link>
      ) : (
        <p className="text-sm text-stone-600">Il vous répondra par email ou téléphone. <Link to="/inscription" className="font-semibold text-brand-700">Créez un compte</Link> pour suivre vos échanges.</p>
      )}
      {onClose && <button onClick={onClose} className="btn-ghost w-full">Fermer</button>}
    </div>
  )

  return (
    <form onSubmit={submit} className="space-y-3">
      {!user && (
        <>
          <div><label className="label" htmlFor="c-name">Votre nom *</label><input id="c-name" required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="label" htmlFor="c-email">Email *</label><input id="c-email" required type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div><label className="label" htmlFor="c-phone">Téléphone</label><input id="c-phone" type="tel" className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          </div>
        </>
      )}
      <div><label className="label" htmlFor="c-msg">Message *</label><textarea id="c-msg" required rows={4} maxLength={4000} className="input" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></div>
      {error && <Alert>{error}</Alert>}
      <button disabled={sending} className="btn-primary w-full"><Send className="h-4 w-4" />{sending ? 'Envoi…' : 'Envoyer le message'}</button>
    </form>
  )
}
