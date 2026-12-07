import {cookies} from 'next/headers';
import {logout} from '@/server/auth';

export async function POST(){
  const jar=await cookies();
  await logout(jar.get('gw_session')?.value);
  jar.delete('gw_session');
  return Response.json({ok:true});
}
