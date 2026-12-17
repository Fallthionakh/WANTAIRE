import { Eye, Phone } from 'lucide-react'
import { useState } from 'react'
import { formatPhone, waNumber } from '../lib/format'

function WhatsAppIcon({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.42.25-.7.25-1.29.17-1.42-.07-.12-.27-.2-.57-.35M12.05 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.9-9.88a9.83 9.83 0 0 1 9.88 9.89c0 5.45-4.44 9.88-9.89 9.88m8.41-18.3A11.81 11.81 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.94L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89a11.82 11.82 0 0 0-3.48-8.41" />
    </svg>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function isMobileDevice() {
  return typeof window !== 'undefined' && (window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 1024)
}

// eslint-disable-next-line react-refresh/only-export-components
export function contactLinks(phone: string, ownerName: string, itemTitle: string) {
  const text = encodeURIComponent(`Bonjour ${ownerName}, je vous contacte au sujet de votre annonce « ${itemTitle} » sur WANTAIRE : ${window.location.href}`)
  return { tel: `tel:${phone.replace(/[^\d+]/g, '')}`, wa: `https://wa.me/${waNumber(phone)}?text=${text}` }
}

export function CallButton({ href, className = '' }: { href: string; className?: string }) {
  return <a href={href} className={`btn-outline ${className}`}><Phone className="h-4 w-4" />Appeler</a>
}
export function WhatsAppButton({ href, className = '' }: { href: string; className?: string }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" className={`btn bg-[#25D366] text-white hover:bg-[#1ebe5b] ${className}`}><WhatsAppIcon className="h-4 w-4" />WhatsApp</a>
}

export default function ContactButtons({ phone, ownerName, itemTitle }: { phone: string | null | undefined; ownerName: string; itemTitle: string }) {
  const [shown, setShown] = useState(isMobileDevice)
  if (!phone) return <p className="rounded-xl bg-stone-50 px-3 py-2 text-center text-sm text-stone-500">{ownerName} n'a pas indiqué de numéro : utilisez « Envoyer un message ».</p>
  if (!shown) return (
    <button onClick={() => setShown(true)} className="btn-outline w-full py-3 text-base"><Eye className="h-5 w-5" />Voir le contact</button>
  )
  const links = contactLinks(phone, ownerName, itemTitle)
  return (
    <div className="space-y-2 rounded-2xl border border-stone-200 p-3">
      <p className="text-center text-xs text-stone-500">Contacter {ownerName} directement</p>
      <p className="text-center text-lg font-bold tracking-wide text-stone-900">{formatPhone(phone)}</p>
      <div className="grid grid-cols-2 gap-2">
        <CallButton href={links.tel} />
        <WhatsAppButton href={links.wa} />
      </div>
    </div>
  )
}
