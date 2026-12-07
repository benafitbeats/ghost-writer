import {cookies} from 'next/headers';
import {currentUser} from '@/server/auth';
import {readOwnedJob} from '@/server/jobs';
export const runtime='nodejs';
export async function GET(_:Request,{params}:{params:Promise<{id:string}>}){try{const user=await currentUser((await cookies()).get('gw_session')?.value);if(!user)return Response.json({error:'Sign in required.'},{status:401});return Response.json(await readOwnedJob((await params).id,user.id))}catch{return Response.json({error:'Export not found.'},{status:404})}}
