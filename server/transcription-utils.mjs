export const MAX_LYRIC_CHARS=300;

export function splitLongSegment(segment){
  if(segment.text.length<=MAX_LYRIC_CHARS)return [segment];
  const words=segment.text.split(/\s+/).filter(Boolean);
  const chunks=[];
  let chunk='';
  for(const word of words){
    const next=chunk?`${chunk} ${word}`:word;
    if(next.length>MAX_LYRIC_CHARS&&chunk){chunks.push(chunk);chunk=word}
    else chunk=next;
  }
  if(chunk)chunks.push(chunk);
  const span=(segment.end-segment.start)/Math.max(chunks.length,1);
  return chunks.map((text,i)=>({text,start:segment.start+span*i,end:i===chunks.length-1?segment.end:segment.start+span*(i+1)}));
}

export function normalizeSegments(segments){
  return segments.flatMap(splitLongSegment);
}

export function wordsToLines(words,duration){
  const lines=[];
  let current=[];
  const flush=()=>{
    if(!current.length)return;
    const text=current.map(w=>w.punctuated_word||w.word||'').join(' ').replace(/\s+([,.!?;:])/g,'$1').trim();
    if(text)lines.push({start:current[0].start,end:current[current.length-1].end,text});
    current=[];
  };
  for(const word of words){
    const currentText=current.map(w=>w.punctuated_word||w.word||'').join(' ');
    const nextText=currentText?`${currentText} ${word.punctuated_word||word.word||''}`:word.punctuated_word||word.word||'';
    if(current.length&&((word.start-current[current.length-1].end)>.85||current.length>=8||nextText.length>MAX_LYRIC_CHARS||(current[current.length-1].punctuated_word||'').match(/[.!?]$/)))flush();
    current.push(word);
    if((word.punctuated_word||'').match(/[.!?]$/)||word.end-current[0].start>5.2)flush();
  }
  flush();
  return normalizeSegments(lines.filter(l=>l.start>=0&&l.end<=duration+.02));
}
