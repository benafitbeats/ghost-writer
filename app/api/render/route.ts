import {cookies} from 'next/headers';
import {currentUser} from '@/server/auth';
import {projectSchema} from '@/lib/model';
import {startJob} from '@/server/jobs';
export const runtime='nodejs';
let accepting=false;
export async function POST(request:Request){
 if(accepting)return Response.json({error:'Another upload is being processed.'},{status:429});
 accepting=true;
 try{const user=await currentUser((await cookies()).get('gw_session')?.value);if(!user)return Response.json({error:'Sign in required.'},{status:401});const fetchSite=request.headers.get('sec-fetch-site');if(fetchSite==='cross-site')return Response.json({error:'Cross-origin requests are not allowed.'},{status:403});if(Number(request.headers.get('content-length'))>220*1024*1024)throw new Error('Upload is too large. Maximum audio size is 200 MB.');const form=await request.formData();const project=projectSchema.parse(JSON.parse(String(form.get('project'))));const audio=form.get('audio'),artwork=form.get('artwork');if(!(audio instanceof File)||audio.size===0||audio.size>200*1024*1024)throw new Error('Upload an audio file under 200 MB.');if(artwork&&(!(artwork instanceof File)||artwork.size>15*1024*1024))throw new Error('Artwork must be under 15 MB.');return Response.json(await startJob(project,audio,artwork as File|null,user.id));}catch(e){return Response.json({error:e instanceof Error?e.message:'Unable to export.'},{status:400})}finally{accepting=false}
}
