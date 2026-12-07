import {cookies} from 'next/headers';
import {currentUser} from '@/server/auth';
import {createReadStream} from 'node:fs';
import {stat} from 'node:fs/promises';
import {Readable} from 'node:stream';
import path from 'node:path';
import {jobPath,readOwnedJob} from '@/server/jobs';
export const runtime='nodejs';
export async function GET(_:Request,{params}:{params:Promise<{id:string}>}){try{const user=await currentUser((await cookies()).get('gw_session')?.value);if(!user)return Response.json({error:'Sign in required.'},{status:401});const {id}=await params;if((await readOwnedJob(id,user.id)).status!=='complete')return Response.json({error:'Your export is not ready yet.'},{status:409});const file=path.join(jobPath(id),'output.mp4'),info=await stat(file);return new Response(Readable.toWeb(createReadStream(file)) as ReadableStream,{headers:{'Content-Type':'video/mp4','Content-Length':String(info.size),'Content-Disposition':'attachment; filename="ghost-writer.mp4"','Cache-Control':'no-store'}})}catch{return Response.json({error:'Export not found.'},{status:404})}}
