'use client'
import {useState} from 'react'
import {createClient} from '@/lib/supabase/client'

function decodeVapidKey(value){
 const padding='='.repeat((4-value.length%4)%4)
 const base64=(value+padding).replace(/-/g,'+').replace(/_/g,'/')
 const raw=window.atob(base64)
 return Uint8Array.from(raw,char=>char.charCodeAt(0))
}

export default function NotificationPermissionPrompt({userId,initialChoice}){
 const[choice,setChoice]=useState(initialChoice)
 const[busy,setBusy]=useState(false)
 const[message,setMessage]=useState('')
 async function savePreference(db,enabled){
  const{error}=await db.from('notification_preferences').upsert({user_id:userId,device_notifications_enabled:enabled,choice_made_at:new Date().toISOString(),updated_at:new Date().toISOString()},{onConflict:'user_id'})
  if(error)throw error
 }
 async function saveChoice(enabled){
  if(busy)return
  setBusy(true)
  setMessage('')
  const db=createClient()
  try{
   if(!enabled){
    await savePreference(db,false)
    setChoice(false)
    return
   }
   if(!('Notification'in window)||!('serviceWorker'in navigator)||!('PushManager'in window)){
    await savePreference(db,false)
    setChoice(false)
    setMessage('المتصفح ده مش بيدعم إشعارات الجهاز. هتفضل الإشعارات جوه التطبيق.')
    return
   }
   if(Notification.permission==='denied'){
    await savePreference(db,false)
    setChoice(false)
    setMessage('إشعارات الموقع مقفولة من إعدادات المتصفح. هتفضل الإشعارات جوه التطبيق.')
    return
   }
   const permission=Notification.permission==='granted'?'granted':await Notification.requestPermission()
   if(permission!=='granted'){
    await savePreference(db,false)
    setChoice(false)
    setMessage('تم رفض إذن الإشعارات. هتفضل توصلك داخل التطبيق فقط.')
    return
   }
   const publicKey=process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
   if(!publicKey)throw new Error('VAPID public key is missing')
   const registration=await navigator.serviceWorker.register('/sw.js')
   const ready=await navigator.serviceWorker.ready
   const activeRegistration=ready||registration
   let subscription=await activeRegistration.pushManager.getSubscription()
   if(!subscription){
    subscription=await activeRegistration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:decodeVapidKey(publicKey)})
   }
   const{data:{session}}=await db.auth.getSession()
   if(!session?.access_token)throw new Error('User session is missing')
   const{error}=await db.functions.invoke('aghapy-push',{body:{action:'subscribe',subscription:subscription.toJSON()}})
   if(error)throw error
   await savePreference(db,true)
   setChoice(true)
   setMessage('تم تفعيل إشعارات الجهاز.')
  }catch(error){
   try{await savePreference(db,false)}catch{}
   setChoice(false)
   setMessage('مقدرناش نفعّل إشعارات الجهاز دلوقتي. هتفضل الإشعارات داخل التطبيق شغالة.')
   console.error('Push subscription setup failed',error)
  }finally{
   setBusy(false)
  }
 }
 if(choice!==null)return null
 return <div className="fixed inset-0 z-[100] grid place-items-center bg-navy/55 p-5 backdrop-blur-sm"><section role="dialog" aria-modal="true" aria-labelledby="notification-permission-title" className="w-full max-w-sm rounded-3xl bg-white p-6 text-center text-navy shadow-2xl"><div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-ice text-2xl">♧</div><h2 id="notification-permission-title" className="text-xl font-bold">تحب توصلك إشعارات Aghapy على الموبايل؟</h2><p className="mt-3 text-sm leading-7 text-navy/70">لو وافقت، هنطلب إذن المتصفح عشان توصلك التنبيهات على الجهاز. لو رفضت، هتفضل تشوف كل الإشعارات جوه التطبيق عادي.</p>{message&&<p className="mt-3 rounded-xl bg-ice p-3 text-xs leading-6">{message}</p>}<div className="mt-5 grid grid-cols-2 gap-3"><button disabled={busy} onClick={()=>saveChoice(false)} className="rounded-xl border border-navy/15 px-4 py-3 text-sm font-bold transition hover:bg-ice disabled:opacity-50">مش دلوقتي</button><button disabled={busy} onClick={()=>saveChoice(true)} className="rounded-xl bg-stage px-4 py-3 text-sm font-bold text-white transition hover:brightness-95 disabled:opacity-50">{busy?'لحظة...':'السماح'}</button></div></section></div>
}
