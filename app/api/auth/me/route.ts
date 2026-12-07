import {cookies} from 'next/headers';
import {currentUser} from '@/server/auth';

export async function GET(){
  const user=await currentUser((await cookies()).get('gw_session')?.value);
  return user?Response.json({user}):Response.json({user:null},{status:401});
}
