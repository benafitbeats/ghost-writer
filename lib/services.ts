'use client';
import {get,set,del,keys} from 'idb-keyval';
import type {Project,SavedProject,RenderJob,Lyric} from './model';
export interface ProjectRepository {save(value:SavedProject):Promise<void>;list():Promise<SavedProject[]>;remove(id:string):Promise<void>}
export const projectRepository:ProjectRepository = {
  async save(value){await set(`ghost:${value.project.id}`,value)},
  async list(){const ids=(await keys()).filter(k=>String(k).startsWith('ghost:'));return (await Promise.all(ids.map(k=>get<SavedProject>(k)))).filter((x):x is SavedProject=>!!x).sort((a,b)=>b.project.updatedAt-a.project.updatedAt)},
  async remove(id){await del(`ghost:${id}`)}
};
export interface TranscriptionProvider {transcribe(audio:Blob,duration:number):Promise<{lyrics:Lyric[];mode:string}>}
async function response<T>(r:Response):Promise<T>{
  const body=await r.json().catch(()=>null);
  if(!r.ok||body===null){
    if(r.status===413)throw new Error('The host rejected the upload as too large. Try an MP3 copy of the track.');
    if(r.status===504)throw new Error('The host timed out while processing the request. Try a smaller audio file.');
    throw new Error(body?.error||`The server returned an unexpected response (HTTP ${r.status}).`);
  }
  return body;
}
export const transcriptionProvider:TranscriptionProvider = {async transcribe(audio,duration){const form=new FormData();form.set('audio',audio,'song.wav');form.set('duration',String(duration));return response(await fetch('/api/transcribe',{method:'POST',body:form}))}};
export interface RenderProvider {start(project:Project,audio:Blob,artwork:Blob|null):Promise<RenderJob>;status(id:string):Promise<RenderJob>}
export const renderProvider:RenderProvider={async start(project,audio,artwork){const form=new FormData();form.set('project',JSON.stringify(project));form.set('audio',audio,'audio');if(artwork)form.set('artwork',artwork,'artwork');return response(await fetch('/api/render',{method:'POST',body:form}))},async status(id){return response(await fetch(`/api/render/${id}`))}};
export async function analyzeAudio(blob:Blob){const context=new AudioContext();try{const buffer=await context.decodeAudioData(await blob.arrayBuffer());const data=buffer.getChannelData(0);const waveform=Array.from({length:160},(_,i)=>{const start=Math.floor(i*data.length/160),end=Math.floor((i+1)*data.length/160);let peak=0;for(let j=start;j<end;j+=8)peak=Math.max(peak,Math.abs(data[j]));return peak});const max=Math.max(...waveform,.01);return {duration:buffer.duration,waveform:waveform.map(v=>v/max),sampleRate:buffer.sampleRate,channels:buffer.numberOfChannels}}finally{await context.close()}}
export function demoAudio():Blob {const rate=22050,duration=12,n=rate*duration,b=new ArrayBuffer(44+n*2),v=new DataView(b);const str=(p:number,s:string)=>{for(let i=0;i<s.length;i++)v.setUint8(p+i,s.charCodeAt(i))};str(0,'RIFF');v.setUint32(4,36+n*2,true);str(8,'WAVE');str(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,n*2,true);for(let i=0;i<n;i++){const t=i/rate,beat=t%.5,fade=Math.min(1,t, duration-t),kick=Math.sin(2*Math.PI*(55*beat+3*(1-Math.exp(-beat*25))))*Math.exp(-beat*15);const pad=[130.81,155.56,196].reduce((s,f)=>s+Math.sin(2*Math.PI*f*t),0)*.06;v.setInt16(44+i*2,(pad+kick*.3)*fade*32767,true)}return new Blob([b],{type:'audio/wav'})}
