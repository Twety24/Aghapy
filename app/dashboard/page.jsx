import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { getLang } from '@/lib/lang'
import { tFor } from '@/lib/i18n'
import HomeMenu from '@/components/HomeMenu'
import Toggles from '@/components/Toggles'
import AvatarImage from '@/components/AvatarImage'
import NotificationPermissionPrompt from '@/components/NotificationPermissionPrompt'
import FeatureIcon from '@/components/FeatureIcon'
import { currentUser } from '@/lib/currentUser'

export const dynamic = 'force-dynamic'

async function signOut() {
  'use server'
  await (await createClient()).auth.signOut()
  redirect('/login')
}

export default async function Dashboard() {
  const t = tFor(await getLang())
  const db = await createClient()
  const user=await currentUser(db)
  if (!user) redirect('/login')
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date())
  const [{ data: profile }, { data: notifications }, { data: notificationPreference }, { data: journal }, { count: unread }] = await Promise.all([
    createAdminClient().from('profiles').select('full_name,role,is_active,avatar_url,address').eq('id', user.id).single(),
    db.from('notifications').select('id,notification_type,title,body,href,created_at,read_at').eq('user_id', user.id).is('dismissed_at', null).order('created_at', { ascending: false }).limit(3),
    db.from('notification_preferences').select('device_notifications_enabled').eq('user_id', user.id).maybeSingle(),
    db.from('spiritual_journal_entries').select('bible_reading,attended_liturgy,prayed,agpeya_hours').eq('user_id', user.id).eq('entry_date', today).maybeSingle(),
    db.from('notifications').select('id', { count: 'exact', head: true }).eq('user_id', user.id).is('dismissed_at', null).is('read_at', null)
  ])
  if (!profile?.avatar_url) redirect('/profile?complete=photo')
  if (profile?.address == null || !profile.address.trim()) redirect('/profile?complete=address')
  if (profile && !profile.is_active) return <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center"><p className="alert-error">Account suspended. Contact the administrator.</p><form action={signOut}><button className="btn btn-navy">{t('common.logout')}</button></form></main>
  const lang = await getLang()
  const L = (ar, en) => (lang === 'en' ? en : ar)
  const first = (profile?.full_name || '').split(' ')[0]
  const hour = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'Africa/Cairo', hour: 'numeric', hourCycle: 'h23' }).format(new Date()))
  const greeting = hour < 12 ? L('صباح الخير', 'Good morning') : hour < 18 ? L('نهارك سعيد', 'Good afternoon') : L('مساء الخير', 'Good evening')
  const done = journal ? [journal.bible_reading, journal.attended_liturgy, journal.prayed, (journal.agpeya_hours || []).length > 0].filter(Boolean).length : 0
  const journalTitle = done === 0 ? L('ابدأ نوتتك الروحية النهارده', "Start today's spiritual journal") : done < 4 ? L('كمّل نوتتك الروحية', 'Continue your spiritual journal') : L('خلّصت نوتة النهارده، ربنا يبارك', "Today's journal is complete")
  const fmt = (iso) => {
    const d = new Date(iso)
    const day = (x) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(x)
    return day(d) === today ? new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit' }).format(d) : new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', day: '2-digit', month: '2-digit' }).format(d)
  }
  const icons = { announcement: 'notifications', meeting: 'meeting', photo: 'photos', group_message: 'chats' }
  const menu = [['/messages', 'nav.messages'], ['/meeting', 'nav.meeting'], ['/suggestions', 'nav.suggestions'], ...(profile?.role === 'admin' ? [['/admin', 'nav.admin']] : [])]
  const shortcuts = [['/messages', 'nav.messages', 'notifications'], ['/meeting', 'nav.meeting', 'meeting'], ['/chats', 'nav.chats', 'chats'], ['/suggestions', 'nav.suggestions', 'excuse']]

  return (
    <div className="min-h-dvh bg-ice">
      <main className="mx-auto max-w-md space-y-5 px-4 pb-6 pt-4">
        <header className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link href="/profile" aria-label={L('الملف الشخصي', 'Profile')}>
              <AvatarImage src={profile?.avatar_url} alt="" className="h-12 w-12 rounded-full border-2 border-white bg-white object-cover shadow-sm" />
            </Link>
            <div className="min-w-0">
              <p className="text-xs text-navy/60">{greeting}</p>
              <h1 className="truncate text-xl font-black">{first}</h1>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Link href="/notifications" aria-label={L('الإشعارات', 'Notifications')} className="relative grid h-11 w-11 place-items-center rounded-full bg-white text-navy shadow-sm">
              <FeatureIcon name="bell" className="h-5 w-5" />
              {unread > 0 && <span className="absolute -end-0.5 -top-0.5 grid min-h-5 min-w-5 place-items-center rounded-full bg-stage px-1 text-[10px] font-black text-white">{unread > 9 ? '9+' : unread}</span>}
            </Link>
            <Toggles className="text-navy" />
            <HomeMenu links={menu} signOut={signOut} />
          </div>
        </header>

        <Link href="/spiritual-journal" className="group relative block overflow-hidden rounded-[1.6rem] bg-gradient-to-br from-navy via-[#243f86] to-stage p-5 text-white shadow-lg transition active:scale-[.99]">
          <img src="/logo.jpg" alt="" className="pointer-events-none absolute -bottom-6 -end-6 h-32 w-32 rounded-full object-cover opacity-15" />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[11px] font-bold">
            <FeatureIcon name="spiritual" className="h-3.5 w-3.5" /> {L('نوتتك الروحية', 'Spiritual journal')}
          </span>
          <p className="mt-3 text-xl font-black leading-snug">{journalTitle}</p>
          <div className="mt-4 flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-navy transition group-hover:scale-105"><FeatureIcon name={done === 4 ? 'check' : 'arrow'} className="h-5 w-5" /></span>
            <div className="min-w-0 flex-1">
              <div className="h-1.5 overflow-hidden rounded-full bg-white/25"><div className="h-full rounded-full bg-white transition-all" style={{ width: `${(done / 4) * 100}%` }} /></div>
              <p className="mt-1.5 text-xs text-white/85">{L(`أنجزت ${done} من 4 النهارده`, `${done} of 4 done today`)}</p>
            </div>
          </div>
        </Link>

        <NotificationPermissionPrompt userId={user.id} initialChoice={notificationPreference ? notificationPreference.device_notifications_enabled : null} />

        <section aria-label={L('الإشعارات', 'Notifications')}>
          <div className="mb-2 flex items-center justify-between px-1">
            <Link href="/notifications" className="text-sm font-black tracking-wide text-navy underline-offset-4 hover:underline">{L('الإشعارات', 'Notifications')}</Link>
            <span className="text-xs text-navy/60">{unread > 0 ? L(`${unread} إشعار جديد`, `${unread} new`) : L('مفيش جديد', 'All caught up')}</span>
          </div>
          {(notifications || []).length === 0 ? (
            <Link href="/notifications" className="block rounded-2xl bg-white p-4 text-center text-sm text-navy/70 shadow-sm">{L('مفيش إشعارات دلوقتي، افتح صفحة الإشعارات', 'No notifications yet, open the notifications page')}</Link>
          ) : (
            <ul className="space-y-2">
              {notifications.map((n) => (
                <li key={n.id}>
                  <Link href="/notifications" className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm transition active:scale-[.99]">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-ice text-navy"><FeatureIcon name={icons[n.notification_type] || 'notifications'} className="h-5 w-5" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2"><span className="truncate text-sm font-bold">{n.title}</span><span className="shrink-0 text-xs text-navy/50">{fmt(n.created_at)}</span></span>
                      <span className="block truncate text-xs text-navy/65">{n.body}</span>
                    </span>
                    {!n.read_at && <span className="h-2 w-2 shrink-0 rounded-full bg-stage" aria-label={L('جديد', 'new')} />}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="grid grid-cols-2 gap-3" aria-label={L('اختصارات', 'Shortcuts')}>
          {shortcuts.map(([href, key, icon]) => (
            <Link key={href} href={href} className="flex items-center gap-3 rounded-2xl bg-white p-3 text-sm font-bold shadow-sm transition active:scale-[.98]">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-ice text-navy"><FeatureIcon name={icon} className="h-5 w-5" /></span>
              {t(key)}
            </Link>
          ))}
        </section>

        {profile?.role === 'admin' && <Link href="/admin" className="flex items-center justify-center gap-2 rounded-2xl bg-navy p-3.5 text-sm font-bold text-white shadow-sm"><FeatureIcon name="admin" className="h-5 w-5" />{t('nav.admin')}</Link>}
      </main>
    </div>
  )
}
