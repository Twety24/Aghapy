import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import AppPageShell from '@/components/AppPageShell'
import NotificationCenter from '@/components/NotificationCenter'
import { currentUser } from '@/lib/currentUser'

export const dynamic = 'force-dynamic'

export default async function NotificationsPage() {
  const db = await createClient()
  const user=await currentUser(db)
  if (!user) redirect('/login')
  const { data: items } = await db.from('notifications').select('id,notification_type,title,body,href,created_at,read_at').eq('user_id', user.id).is('dismissed_at', null).order('created_at', { ascending: false }).limit(50)
  return (
    <AppPageShell title="الإشعارات" eyebrow="AGHAPY" description="كل التنبيهات اللي وصلتلك من الفريق." icon="bell">
      {(items || []).length === 0 && <p className="rounded-2xl bg-white p-6 text-center text-sm text-navy/70 shadow-sm">مفيش إشعارات دلوقتي.</p>}
      <NotificationCenter items={items || []} userId={user.id} />
    </AppPageShell>
  )
}
