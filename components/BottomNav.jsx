'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import FeatureIcon from '@/components/FeatureIcon'
import { useT } from '@/components/LangProvider'

const SHOW = ['/dashboard', '/photos', '/scan', '/excuse', '/profile', '/notifications', '/spiritual-journal', '/messages', '/meeting', '/chats', '/suggestions']

export default function BottomNav() {
  const path = usePathname() || ''
  const { lang } = useT()
  if (!SHOW.some((p) => path === p || path.startsWith(p + '/'))) return null
  const L = (ar, en) => (lang === 'en' ? en : ar)
  const left = [['/dashboard', 'home', L('الرئيسية', 'Home')], ['/photos', 'photos', L('الصور', 'Photos')]]
  const right = [['/excuse', 'excuse', L('عذر', 'Excuse')], ['/profile', 'profile', L('حسابي', 'Profile')]]
  const item = ([href, icon, label]) => {
    const active = path === href || path.startsWith(href + '/')
    return (
      <Link key={href} href={href} aria-current={active ? 'page' : undefined} className={`flex flex-1 flex-col items-center gap-1 py-2 text-[11px] font-bold transition ${active ? 'text-stage' : 'text-navy/55'}`}>
        <FeatureIcon name={icon} className="h-6 w-6" />{label}
      </Link>
    )
  }
  return (
    <>
      <div aria-hidden="true" className="h-24" />
      <nav aria-label={L('التنقل', 'Main')} className="fixed inset-x-0 bottom-0 z-40 border-t border-navy/10 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <div className="mx-auto flex max-w-md items-end px-2">
          {left.map(item)}
          <Link href="/scan" aria-label={L('مسح كود الحضور', 'Scan attendance QR')} className="-mt-6 mb-2 grid h-14 w-14 shrink-0 place-items-center rounded-full bg-navy text-white shadow-lg ring-4 ring-white transition active:scale-95">
            <FeatureIcon name="scan" className="h-7 w-7" />
          </Link>
          {right.map(item)}
        </div>
      </nav>
    </>
  )
}
