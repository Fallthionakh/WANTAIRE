import { ArrowLeft, Inbox, Mail, Phone, Send } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Alert, Avatar, Empty, Spinner } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { timeAgo } from '../../lib/format'
import { supabase } from '../../lib/supabase'
import type { Conversation, Message } from '../../lib/types'

const CONV_SELECT = '*, items(id, title, photos), owner:profiles!conversations_owner_id_fkey(id, full_name, avatar_url), member:profiles!conversations_member_id_fkey(id, full_name, avatar_url)'

export default function Messages() {
  const { convId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [convs, setConvs] = useState<Conversation[] | null>(null)
  const [unreadBy, setUnreadBy] = useState<Record<string, number>>({})
  const [tab, setTab] = useState<'recus' | 'envoyes'>('recus')

  const loadConvs = useCallback(async () => {
    if (!user) return
    const { data } = await supabase.from('conversations').select(CONV_SELECT).order('last_message_at', { ascending: false })
    setConvs((data as Conversation[]) ?? [])
    const { data: un } = await supabase.from('messages').select('conversation_id').is('read_at', null).or(`sender_id.is.null,sender_id.neq.${user.id}`)
    const map: Record<string, number> = {}
    ;(un ?? []).forEach((m: { conversation_id: string }) => { map[m.conversation_id] = (map[m.conversation_id] ?? 0) + 1 })
    setUnreadBy(map)
  }, [user])
  useEffect(() => { loadConvs() }, [loadConvs, convId])

  if (!convs || !user) return <Spinner />
  const current = convs.find((c) => c.id === convId)
  const list = convs.filter((c) => (tab === 'recus' ? c.owner_id === user.id : c.member_id === user.id))

  const otherName = (c: Conversation) => (c.owner_id === user.id ? c.member?.full_name ?? c.guest_name ?? 'Visiteur' : c.owner?.full_name ?? 'Dépositaire')
  const otherAvatar = (c: Conversation) => (c.owner_id === user.id ? c.member?.avatar_url : c.owner?.avatar_url)

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Messages</h1>
      <div className="card grid min-h-[60vh] overflow-hidden md:grid-cols-[300px_1fr]">
        <div className={`${convId ? 'hidden md:block' : ''} border-r border-stone-200`}>
          <div className="flex gap-1 border-b border-stone-200 p-2">
            <button onClick={() => setTab('recus')} className={`flex-1 rounded-lg py-1.5 text-sm font-medium ${tab === 'recus' ? 'bg-brand-50 text-brand-700' : 'text-stone-600'}`}>Reçus</button>
            <button onClick={() => setTab('envoyes')} className={`flex-1 rounded-lg py-1.5 text-sm font-medium ${tab === 'envoyes' ? 'bg-brand-50 text-brand-700' : 'text-stone-600'}`}>Mes demandes</button>
          </div>
          {list.length === 0 ? <p className="p-6 text-center text-sm text-stone-500">Aucune conversation.</p> : (
            <ul className="divide-y divide-stone-100">
              {list.map((c) => (
                <li key={c.id}>
                  <button onClick={() => navigate(`/espace/messages/${c.id}`)} className={`flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-stone-50 ${c.id === convId ? 'bg-brand-50' : ''}`}>
                    <Avatar name={otherName(c)} path={otherAvatar(c)} size={40} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2"><p className="truncate text-sm font-semibold">{otherName(c)}</p><span className="shrink-0 text-xs text-stone-400">{timeAgo(c.last_message_at)}</span></div>
                      <p className="truncate text-xs text-stone-500">{c.items?.title ?? 'Annonce supprimée'}</p>
                    </div>
                    {unreadBy[c.id] ? <span className="rounded-full bg-accent-500 px-2 py-0.5 text-xs font-bold text-white">{unreadBy[c.id]}</span> : null}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className={`${convId ? '' : 'hidden md:flex'} flex flex-col`}>
          {current ? <Thread conv={current} userId={user.id} name={otherName(current)} onRead={loadConvs} /> : (
            <div className="m-auto p-6"><Empty icon={<Inbox className="h-10 w-10" />} title="Sélectionnez une conversation" /></div>
          )}
        </div>
      </div>
    </div>
  )
}

function Thread({ conv, userId, name, onRead }: { conv: Conversation; userId: string; name: string; onRead: () => void }) {
  const [msgs, setMsgs] = useState<Message[] | null>(null)
  const [body, setBody] = useState('')
  const [error, setError] = useState('')
  const endRef = useRef<HTMLDivElement>(null)
  const isGuest = !conv.member_id

  const load = useCallback(async () => {
    const { data } = await supabase.from('messages').select('*').eq('conversation_id', conv.id).order('created_at')
    setMsgs((data as Message[]) ?? [])
    const unread = (data as Message[] | null)?.filter((m) => !m.read_at && m.sender_id !== userId).map((m) => m.id) ?? []
    if (unread.length) { await supabase.from('messages').update({ read_at: new Date().toISOString() }).in('id', unread); onRead() }
  }, [conv.id, userId, onRead])

  useEffect(() => {
    load()
    const ch = supabase.channel(`conv-${conv.id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${conv.id}` }, () => load())
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [conv.id, load])
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs])

  const send = async (e: FormEvent) => {
    e.preventDefault()
    if (!body.trim()) return
    setError('')
    const { error } = await supabase.from('messages').insert({ conversation_id: conv.id, sender_id: userId, body: body.trim() })
    if (error) return setError(error.message)
    setBody(''); load()
  }

  return (
    <>
      <div className="flex items-center gap-3 border-b border-stone-200 p-4">
        <Link to="/espace/messages" className="btn-ghost p-2 md:hidden" aria-label="Retour"><ArrowLeft className="h-5 w-5" /></Link>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{name}</p>
          {conv.items && <Link to={`/annonces/${conv.items.id}`} className="block truncate text-xs text-brand-700 hover:underline">{conv.items.title}</Link>}
        </div>
      </div>
      {isGuest && (
        <div className="space-y-2 border-b border-stone-200 bg-sky-50 p-4 text-sm text-sky-900">
          <p>Ce visiteur n'a pas de compte : répondez-lui directement.</p>
          <div className="flex flex-wrap gap-2">
            {conv.guest_email && <a href={`mailto:${conv.guest_email}?subject=${encodeURIComponent(`WANTAIRE – ${conv.items?.title ?? 'votre demande'}`)}`} className="btn-outline px-3 py-1.5"><Mail className="h-4 w-4" />{conv.guest_email}</a>}
            {conv.guest_phone && <a href={`tel:${conv.guest_phone}`} className="btn-outline px-3 py-1.5"><Phone className="h-4 w-4" />{conv.guest_phone}</a>}
          </div>
        </div>
      )}
      <div className="flex-1 space-y-3 overflow-y-auto bg-stone-50 p-4" style={{ maxHeight: '55vh' }}>
        {!msgs ? <Spinner /> : msgs.map((m) => {
          const mine = m.sender_id === userId
          return (
            <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${mine ? 'bg-brand-600 text-white' : 'border border-stone-200 bg-white'}`}>
                <p className="whitespace-pre-line">{m.body}</p>
                <p className={`mt-1 text-[10px] ${mine ? 'text-brand-100' : 'text-stone-400'}`}>{timeAgo(m.created_at)}</p>
              </div>
            </div>
          )
        })}
        <div ref={endRef} />
      </div>
      {!isGuest && (
        <form onSubmit={send} className="flex gap-2 border-t border-stone-200 p-3">
          <input className="input" placeholder="Votre message…" value={body} onChange={(e) => setBody(e.target.value)} maxLength={4000} />
          <button className="btn-primary" aria-label="Envoyer"><Send className="h-4 w-4" /></button>
        </form>
      )}
      {error && <div className="p-3"><Alert>{error}</Alert></div>}
    </>
  )
}
