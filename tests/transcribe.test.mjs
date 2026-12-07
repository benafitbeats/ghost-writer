import test from 'node:test';
import assert from 'node:assert/strict';
import {MAX_LYRIC_CHARS,normalizeSegments,wordsToLines} from '../server/transcription-utils.mjs';

test('long transcription segments are split into valid lyric rows',()=>{
  const longText=Array.from({length:90},(_,i)=>`word${i}`).join(' ');
  const lines=normalizeSegments([{start:0,end:23,text:longText}]);
  assert.ok(lines.length>1);
  assert.ok(lines.every(l=>l.text.length<=MAX_LYRIC_CHARS));
  assert.equal(lines[0].start,0);
  assert.equal(lines.at(-1).end,23);
});

test('Deepgram words are chunked into short lyric rows',()=>{
  const words=Array.from({length:90},(_,i)=>({word:`word${i}`,punctuated_word:`word${i}`,start:i*.25,end:i*.25+.16}));
  const lines=wordsToLines(words,30);
  assert.ok(lines.length>1);
  assert.ok(lines.every(l=>l.text.length<=MAX_LYRIC_CHARS));
  assert.ok(lines.every(l=>l.end>l.start));
});

test('word chunks stay inside the known song duration',()=>{
  const words=[
    {word:'first',punctuated_word:'first',start:0,end:1},
    {word:'line',punctuated_word:'line.',start:.8,end:1.4},
    {word:'late',punctuated_word:'late',start:9.7,end:10.3},
  ];
  const lines=wordsToLines(words,10);
  assert.ok(lines.every(l=>l.end<=10.02));
});
