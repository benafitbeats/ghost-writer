import {z} from 'zod';
import {lyricSchema} from '@/lib/model';
import {normalizeSegments,wordsToLines} from '@/server/transcription-utils.mjs';

export const runtime='nodejs';

const segmentSchema=z.object({start:z.number(),end:z.number(),text:z.string()});
const providerSchema=z.object({segments:z.array(segmentSchema).max(500)});
const deepgramWordSchema=z.object({word:z.string().optional(),punctuated_word:z.string().optional(),start:z.number(),end:z.number()});
const deepgramUtteranceSchema=z.object({start:z.number(),end:z.number(),transcript:z.string().optional(),words:z.array(deepgramWordSchema).optional()});
const deepgramSchema=z.object({
  results:z.object({
    utterances:z.array(deepgramUtteranceSchema).optional(),
    channels:z.array(z.object({
      alternatives:z.array(z.object({
        transcript:z.string().optional(),
        words:z.array(deepgramWordSchema).optional()
      }))
    })).optional()
  })
});
const MAX_AUDIO_BYTES=200*1024*1024;
const MAX_REQUEST_BYTES=220*1024*1024;
const TRANSCRIPTION_TIMEOUT_MS=5*60*1000;

function validateSegments(segments:z.infer<typeof segmentSchema>[],duration:number,mode:string){
  let last=0;
  const lyrics=segments
    .filter(s=>s.text.trim()&&Number.isFinite(s.start)&&Number.isFinite(s.end)&&s.end>s.start)
    .sort((a,b)=>a.start-b.start)
    .map(s=>{
      const start=Math.max(0,last,s.start);
      const end=Math.min(duration,Math.max(start+.05,s.end));
      last=end;
      return lyricSchema.parse({...s,start,end,text:s.text.trim(),id:crypto.randomUUID()});
    })
    .filter(l=>l.end<=duration+.02)
    .slice(0,500);
  last=0;
  for(const l of lyrics){
    if(l.start<last||l.end>duration+.02)throw new Error(`${mode} returned overlapping or out-of-range timestamps.`);
    last=l.end;
  }
  if(!lyrics.length)throw new Error('No lyrics were detected. Try a clearer vocal mix or add lyrics manually.');
  return {lyrics,mode};
}

async function transcribeWithDeepgram(file:File,duration:number){
  const key=process.env.DEEPGRAM_API_KEY?.replace(/\s/g,'');
  if(!key)throw new Error('Deepgram is not connected. Add DEEPGRAM_API_KEY to .env.local.');
  const params=new URLSearchParams({model:process.env.DEEPGRAM_MODEL||'nova-3',smart_format:'true',punctuate:'true',utterances:'true'});
  const result=await fetch(`https://api.deepgram.com/v1/listen?${params}`,{
    method:'POST',
    headers:{Authorization:`Token ${key}`,'Content-Type':file.type||'application/octet-stream'},
    body:await file.arrayBuffer(),
    signal:AbortSignal.timeout(TRANSCRIPTION_TIMEOUT_MS)
  });
  if(!result.ok){
    let reason='';
    try{
      const body=await result.json() as {err_msg?:string;message?:string;error?:string};
      reason=body.err_msg||body.message||body.error||'';
    }catch{}
    throw new Error(`Deepgram rejected the transcription request (${result.status}${reason?`: ${reason}`:''}).`);
  }
  const parsed=deepgramSchema.parse(await result.json());
  const words=parsed.results.channels?.[0]?.alternatives?.[0]?.words||[];
  if(words.length)return validateSegments(wordsToLines(words,duration),duration,'Deepgram');
  const utterances=parsed.results.utterances?.flatMap(u=>u.words?.length?wordsToLines(u.words,duration):normalizeSegments([{start:u.start,end:u.end,text:u.transcript?.trim()||''}])).filter(u=>u.text);
  if(utterances?.length)return validateSegments(utterances,duration,'Deepgram');
  return validateSegments(wordsToLines(words,duration),duration,'Deepgram');
}

async function transcribeWithProvider(form:FormData,duration:number){
  if(!process.env.TRANSCRIPTION_URL)throw new Error('AI transcription is not connected. Add lyrics manually, load sample lyrics, or configure Deepgram in .env.local.');
  const result=await fetch(process.env.TRANSCRIPTION_URL,{method:'POST',headers:process.env.TRANSCRIPTION_API_KEY?{Authorization:`Bearer ${process.env.TRANSCRIPTION_API_KEY}`}:{},body:form,signal:AbortSignal.timeout(TRANSCRIPTION_TIMEOUT_MS)});
  if(!result.ok)throw new Error('The transcription provider could not process this song. Please try again.');
  const parsed=providerSchema.parse(await result.json());
  return validateSegments(normalizeSegments(parsed.segments),duration,'Provider');
}

export async function POST(request:Request){try{
  const fetchSite=request.headers.get('sec-fetch-site');if(fetchSite==='cross-site')return Response.json({error:'Cross-origin requests are not allowed.'},{status:403});
  if(Number(request.headers.get('content-length'))>MAX_REQUEST_BYTES)throw new Error('Transcription supports audio files up to 200 MB.');
  const form=await request.formData();
  const file=form.get('audio');
  const duration=Number(form.get('duration'));
  if(!(file instanceof File)||file.size>MAX_AUDIO_BYTES)throw new Error('Choose an audio file under 200 MB for transcription.');
  if(!Number.isFinite(duration)||duration<=0)throw new Error('Could not read the song duration.');
  const payload=process.env.DEEPGRAM_API_KEY?await transcribeWithDeepgram(file,duration):await transcribeWithProvider(form,duration);
  return Response.json(payload);
}catch(e){return Response.json({error:e instanceof Error?e.message:'Transcription failed.'},{status:400})}}
