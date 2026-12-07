import {cookies} from 'next/headers';
import {createAccount} from '@/server/auth';

export async function POST(request:Request){
  try{
    const body=await request.json();
    const {session,user}=await createAccount(String(body.email||''),String(body.password||''));
    (await cookies()).set('gw_session',session.id,{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',path:'/',maxAge:60*60*24*7});
    return Response.json({user});
  }catch(e){return Response.json({error:e instanceof Error?e.message:'Could not create account.'},{status:400})}
}
