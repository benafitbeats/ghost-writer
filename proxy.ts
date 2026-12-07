import {NextResponse,type NextRequest} from 'next/server';
import {currentUser} from './server/auth';

const PUBLIC_FILE=/\.(?:png|jpg|jpeg|gif|webp|svg|ico|mp4|webm|woff2?)$/i;

export async function proxy(request:NextRequest){
  const {pathname}=request.nextUrl;
  if(pathname.startsWith('/_next')||pathname==='/access'||pathname.startsWith('/api/auth')||PUBLIC_FILE.test(pathname))return NextResponse.next();
  if(pathname.startsWith('/api/admin'))return NextResponse.next();
  if(await currentUser(request.cookies.get('gw_session')?.value))return NextResponse.next();
  if(pathname.startsWith('/api/'))return NextResponse.json({error:'Sign up or log in to use Ghost Writer.'},{status:401});
  const url=request.nextUrl.clone();
  url.pathname='/access';
  url.searchParams.set('next',pathname);
  return NextResponse.redirect(url);
}

export const config={matcher:['/((?!.*\\..*|_next).*)','/api/:path*']};
