import { Camera, ExternalLink } from 'lucide-react'
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Alert, Avatar } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { updateProfile } from '../../lib/db'
import { errMsg } from '../../lib/format'
import { compressImage } from '../../lib/images'

export default function ProfileEdit() {
  const { user, profile, refreshProfile } = useAuth()
  const [f, setF] = useState({ full_name: '', username: '', phone: '', city: '', bio: '', avatar: '' })
  const [msg, setMsg] = useState<{ kind: 'error' | 'success'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (profile) setF({ full_name: profile.full_name ?? '', username: profile.username ?? '', phone: profile.phone ?? '', city: profile.city ?? '', bio: profile.bio ?? '', avatar: profile.avatar ?? '' })
  }, [profile])

  const onAvatar = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !user) return
    e.target.value = ''
    try { const avatar = await compressImage(file, 240, 0.8, 150_000); setF((s) => ({ ...s, avatar })) }
    catch (err) { setMsg({ kind: 'error', text: errMsg(err) }) }
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!user) return
    setBusy(true); setMsg(null)
    try {
      await updateProfile(user.uid, {
        full_name: f.full_name.trim(), username: f.username.trim() || null, phone: f.phone.trim() || null,
        city: f.city.trim() || null, bio: f.bio.trim() || null, avatar: f.avatar || null,
      })
    } catch (err) { setBusy(false); return setMsg({ kind: 'error', text: errMsg(err) }) }
    setBusy(false)
    await refreshProfile()
    setMsg({ kind: 'success', text: 'Profil enregistré.' })
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Mon profil</h1>
        {user && <Link to={`/membres/${user.uid}`} className="btn-outline"><ExternalLink className="h-4 w-4" />Voir mon profil public</Link>}
      </div>
      <form onSubmit={submit} className="card space-y-5 p-6">
        <div className="flex items-center gap-4">
          <Avatar name={f.full_name} src={f.avatar} size={80} />
          <label className="btn-outline cursor-pointer"><Camera className="h-4 w-4" />Changer la photo<input type="file" accept="image/*" className="hidden" onChange={onAvatar} /></label>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="pn">Nom complet *</label><input id="pn" required className="input" value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} /></div>
          <div><label className="label" htmlFor="pu">Pseudo</label><input id="pu" className="input" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} /></div>
          <div><label className="label" htmlFor="pp">Téléphone (visible publiquement)</label><input id="pp" type="tel" className="input" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
          <div><label className="label" htmlFor="pc">Ville / quartier</label><input id="pc" className="input" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} /></div>
          <div className="sm:col-span-2"><label className="label" htmlFor="pb">Présentation</label><textarea id="pb" rows={4} className="input" value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} placeholder="Quelques mots sur vous…" /></div>
        </div>
        {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
        <button disabled={busy} className="btn-primary">{busy ? 'Enregistrement…' : 'Enregistrer'}</button>
      </form>
    </div>
  )
}
