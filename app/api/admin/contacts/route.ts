import {listContacts} from '@/server/auth';

function csv(value:string|number){
  const raw=String(value);
  const text=/^\s*[=+@-]/.test(raw)?"'"+raw:raw;
  return /[",\n]/.test(text)?`"${text.replace(/"/g,'""')}"`:text;
}

export async function GET(request:Request){
  const token=process.env.ADMIN_CONTACTS_TOKEN;
  const auth=request.headers.get('authorization')?.replace(/^Bearer\s+/i,'');
  if(!token||auth!==token)return Response.json({error:'Not authorized.'},{status:401});
  const rows=await listContacts();
  const body=[
    ['email','source','created_at','last_signup_at'].join(','),
    ...rows.map(c=>[c.email,c.source,new Date(c.createdAt).toISOString(),new Date(c.lastSignupAt).toISOString()].map(csv).join(','))
  ].join('\n');
  return new Response(body,{headers:{'content-type':'text/csv; charset=utf-8','content-disposition':'attachment; filename="ghost-writer-contacts.csv"','cache-control':'no-store'}});
}
