import { ArrowLeft, Inbox, Mail, Phone, Send } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Alert, Avatar, Empty, Spinner } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { markRead, sendMessage, watchConversations, watchMessages } from '../../lib/db'
import { errMsg, timeAgo } from '../../lib/format'
import type { Conversation, Message } from '../../lib/types'

export default function Messages() {
  const { convId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [convs, setConvs] = useState<Conversation[] | null>(null)
  const [tab, setTab] = useState<'recus' | 'envoyes'>('recus')

  useEffect(() => (user ? watchConversations(user.uid, setConvs) : undefined), [user])

  if (!convs || !user) return <Spinner />
  const current = convs.find((c) => c.id === convId)
  const list = convs.filter((c) => (tab === 'recus' ? c.owner_id === user.uid : c.member_id === user.uid))
  const unread = (c: Conversation) => (c.owner_id === user.uid ? c.unread_owner : c.unread_member)
  const otherName = (c: Conversation) => (c.owner_id === user.uid ? c.member_name ?? c.guest_name ?? 'Visiteur' : c.owner_name)
  const countTab = (t: 'recus' | 'envoyes') => convs.filter((c) => (t === 'recus' ? c.owner_id === user.uid : c.member_id === user.uid)).reduce((n, c) => n + unread(c), 0)

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Messages</h1>
      <div className="card grid min-h-[60vh] grid-cols-1 overflow-hidden md:grid-cols-[300px_minmax(0,1fr)]">
        <div className={`${convId ? 'hidden md:block' : ''} min-w-0 border-r border-stone-200`}>
          <div className="flex gap-1 border-b border-stone-200 p-2">
            {(['recus', 'envoyes'] as const).map((t) => (
              <button key={t} onClick={() => setTab(t)} className={`flex-1 rounded-lg py-1.5 text-sm font-medium ${tab === t ? 'bg-brand-50 text-brand-700' : 'text-stone-600'}`}>
                {t === 'recus' ? 'Reçus' : 'Mes demandes'}{countTab(t) ? ` (${countTab(t)})` : ''}
              </button>
            ))}
          </div>
          {list.length === 0 ? <p className="p-6 text-center text-sm text-stone-500">Aucune conversation.</p> : (
            <ul className="divide-y divide-stone-100">
              {list.map((c) => (
                <li key={c.id}>
                  <button onClick={() => navigate(`/espace/messages/${c.id}`)} className={`flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-stone-50 ${c.id === convId ? 'bg-brand-50' : ''}`}>
                    <Avatar name={otherName(c)} size={40} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2"><p className="truncate text-sm font-semibold">{otherName(c)}</p><span className="shrink-0 text-xs text-stone-400">{timeAgo(c.last_message_at)}</span></div>
                      <p className="truncate text-xs text-stone-500">{c.item_title}</p>
                      <p className="truncate text-xs text-stone-400">{c.last_message}</p>
                    </div>
                    {unread(c) ? <span className="rounded-full bg-accent-500 px-2 py-0.5 text-xs font-bold text-white">{unread(c)}</span> : null}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className={`${convId ? 'flex' : 'hidden md:flex'} flex-col`}>
          {current ? <Thread key={current.id} conv={current} userId={user.uid} name={otherName(current)} /> : (
            <div className="m-auto p-6"><Empty icon={<Inbox className="h-10 w-10" />} title={convId ? 'Conversation introuvable' : 'Sélectionnez une conversation'} /></div>
          )}
        </div>
      </div>
    </div>
  )
}

function Thread({ conv, userId, name }: { conv: Conversation; userId: string; name: string }) {
  const [msgs, setMsgs] = useState<Message[] | null>(null)
  const [body, setBody] = useState('')
  const [error, setError] = useState('')
  const endRef = useRef<HTMLDivElement>(null)
  const isGuest = !conv.member_id

  useEffect(() => watchMessages(conv.id, setMsgs), [conv.id])
  useEffect(() => { markRead(conv, userId).catch(() => undefined) }, [conv, userId, msgs?.length])
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs])

  const send = async (e: FormEvent) => {
    e.preventDefault()
    if (!body.trim()) return
    setError('')
    try { await sendMessage(conv, userId, body); setBody('') } catch (err) { setError(errMsg(err)) }
  }

  return (
    <>
      <div className="flex items-center gap-3 border-b border-stone-200 p-4">
        <Link to="/espace/messages" className="btn-ghost p-2 md:hidden" aria-label="Retour"><ArrowLeft className="h-5 w-5" /></Link>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{name}</p>
          <Link to={`/annonces/${conv.item_id}`} className="block truncate text-xs text-brand-700 hover:underline">{conv.item_title}</Link>
        </div>
      </div>
      {isGuest && (
        <div className="space-y-2 border-b border-stone-200 bg-sky-50 p-4 text-sm text-sky-900">
          <p>Ce visiteur n'a pas de compte : répondez-lui directement.</p>
          <div className="flex flex-wrap gap-2">
            {conv.guest_email && <a href={`mailto:${conv.guest_email}?subject=${encodeURIComponent(`WANTAIRE – ${conv.item_title}`)}`} className="btn-outline px-3 py-1.5"><Mail className="h-4 w-4" />{conv.guest_email}</a>}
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
