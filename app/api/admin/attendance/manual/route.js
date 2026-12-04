import {NextResponse} from 'next/server'
import {getAdmin} from '@/lib/guard'
import {createAdminClient} from '@/lib/supabase/admin'

const fail=(message,status)=>NextResponse.json({message},{status})
async function getOpenSession(db,id){
 const{data:session}=await db.from('attendance_sessions').select('id,status,starts_at,ends_at').eq('id',id).maybeSingle()
 const now=new Date()
 if(!session)return{error:fail('الجلسة مش موجودة.',404)}
 if(session.status!=='open'||now<new Date(session.starts_at)||now>=new Date(session.ends_at))return{error:fail('الإضافة اليدوية متاحة أثناء الجلسة المفتوحة فقط.',410)}
 return{session}
}
export async function GET(req){
 if(!(await getAdmin()))return fail('مش مسموح.',403)
 const id=new URL(req.url).searchParams.get('sessionId')
 if(!id)return fail('حدد الجلسة.',400)
 const db=createAdminClient()
 const result=await getOpenSession(db,id)
 if(result.error)return result.error
 const{data,error}=await db.from('profiles').select('id,full_name').eq('is_active',true).order('full_name',{ascending:true})
 if(error)return fail('ماقدرناش نحمل قائمة الأعضاء.',500)
 return NextResponse.json({members:data||[]},{headers:{'Cache-Control':'no-store'}})
}
export async function POST(req){
 const admin=await getAdmin()
 if(!admin)return fail('مش مسموح.',403)
 const{sessionId,userId}=await req.json().catch(()=>({}))
 if(!sessionId||!userId)return fail('اختار العضو والجلسة.',400)
 const db=createAdminClient()
 const result=await getOpenSession(db,sessionId)
 if(result.error)return result.error
 const{data:profile,error:profileError}=await db.from('profiles').select('id,full_name,is_active').eq('id',userId).maybeSingle()
 if(profileError||!profile)return fail('العضو مش موجود.',404)
 if(!profile.is_active)return fail('الحساب غير نشط.',400)
 const now=new Date()
 const{error}=await db.from('attendance_records').insert({session_id:sessionId,user_id:userId,full_name:profile.full_name,status:'present',checked_in_at:now.toISOString()})
 if(error?.code==='23505')return NextResponse.json({message:'العضو ده حضوره متسجل بالفعل.'},{status:409})
 if(error)return fail('حصل خطأ أثناء تسجيل الحضور.',500)
 return NextResponse.json({message:'تم تسجيل الحضور بنجاح.'})
}
