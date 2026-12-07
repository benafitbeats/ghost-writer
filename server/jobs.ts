import {mkdir,readFile,writeFile,readdir,stat,rm} from 'node:fs/promises';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import type {Project,RenderJob} from '../lib/model';
const root=path.join(process.cwd(),'.data','renders');
export function jobPath(id:string){if(!/^[a-f0-9-]{36}$/.test(id))throw new Error('Invalid export ID');return path.join(root,id)}
export async function readJob(id:string):Promise<RenderJob>{const job=JSON.parse(await readFile(path.join(jobPath(id),'status.json'),'utf8'));if(['queued','rendering'].includes(job.status)){const info=await stat(path.join(jobPath(id),'status.json'));if(Date.now()-info.mtimeMs>120000)return {...job,status:'error',error:'The renderer stopped responding. Please start a new export.'}}return job}
export async function readOwnedJob(id:string,userId:string){
 const owner=await readFile(path.join(jobPath(id),'owner'),'utf8');
 if(owner!==userId)throw new Error('Export not found.');
 return readJob(id);
}
export async function startJob(project:Project,audio:File,artwork:File|null,userId:string){await mkdir(root,{recursive:true});for(const id of await readdir(root)){if(!/^[a-f0-9-]{36}$/.test(id))continue;const info=await stat(jobPath(id));if(Date.now()-info.mtimeMs>86400000){await rm(jobPath(id),{recursive:true,force:true});continue}const job=await readJob(id).catch(()=>null);if(job&&['queued','rendering'].includes(job.status))throw new Error('An export is already running. Please wait for it to finish.')}
 const id=randomUUID(),dir=jobPath(id);await mkdir(dir);await writeFile(path.join(dir,'owner'),userId);await writeFile(path.join(dir,'project.json'),JSON.stringify(project));await writeFile(path.join(dir,'audio'),Buffer.from(await audio.arrayBuffer()));if(artwork)await writeFile(path.join(dir,'artwork'),Buffer.from(await artwork.arrayBuffer()));const job:RenderJob={id,status:'queued',progress:0};await writeFile(path.join(dir,'status.json'),JSON.stringify(job));const child=spawn(process.execPath,[path.join(process.cwd(),'server','render-worker.mjs'),dir],{windowsHide:true,detached:true,stdio:'ignore',env:process.env});child.on('error',async()=>{await writeFile(path.join(dir,'status.json'),JSON.stringify({...job,status:'error',error:'Could not start the local renderer.'}))});child.unref();return job;
}
