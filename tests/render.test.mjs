import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import {spawnSync} from 'node:child_process';
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import ffmpeg from 'ffmpeg-static';
import {drawScene,dimensions} from '../lib/scene.mjs';
import {projectSchema,visualStyles} from '../lib/model.ts';
const base={id:'8e8a2620-5855-41f6-8a89-39b269ca7b2a',name:'Render test',duration:1.25,visual:'Ghost',lyricStyle:'Ghost',ratio:'16:9',loop:8,lyrics:[],waveform:[],audioName:'test.wav',updatedAt:Date.now()};
test('rejects overlapping, negative and out-of-range lyric timestamps',()=>{
 for(const lyrics of [[{id:'1',start:0,end:2,text:'Out of range'}],[{id:'1',start:-1,end:1,text:'Negative'}],[{id:'1',start:0,end:1,text:'First'},{id:'2',start:.5,end:1.2,text:'Overlap'}]])assert.equal(projectSchema.safeParse({...base,lyrics}).success,false);
 assert.equal(projectSchema.safeParse({...base,lyrics:[{id:'1',start:0,end:1,text:'Valid'}]}).success,true);
});
test('all visual scenes return to the same frame at loop boundary',()=>{
 const c=createCanvas(320,180),ctx=c.getContext('2d');
 for(const visual of visualStyles){drawScene(ctx,320,180,{...base,visual},0,null);const start=Buffer.from(c.data());drawScene(ctx,320,180,{...base,visual},8,null);assert.deepEqual(Buffer.from(c.data()),start,visual)}
});
test('real FFmpeg exports have audio, correct dimensions and duration in all ratios',{timeout:120000},async()=>{
 const temp=await mkdtemp(path.join(os.tmpdir(),'ghost-render-test-'));
 try{for(const [ratio,exportQuality] of [['16:9','1080p'],['9:16','1080p'],['1:1','1080p'],['9:16','720p']]){const dir=path.join(temp,ratio.replace(':','-')+'-'+exportQuality);await (await import('node:fs/promises')).mkdir(dir);const p={...base,ratio,exportQuality,lyrics:[{id:'1',start:0,end:1.25,text:'A real lyric export'}]};await writeFile(path.join(dir,'project.json'),JSON.stringify(p));const generated=spawnSync(ffmpeg,['-y','-f','lavfi','-i','sine=frequency=220:duration=1.25','-f','wav',path.join(dir,'audio')]);assert.equal(generated.status,0);const art=createCanvas(100,100);art.getContext('2d').fillRect(0,0,100,100);await writeFile(path.join(dir,'artwork'),await art.encode('png'));const result=spawnSync(process.execPath,['server/render-worker.mjs',dir],{timeout:60000,encoding:'utf8'});assert.equal(result.status,0,result.stderr);const job=JSON.parse(await readFile(path.join(dir,'status.json'),'utf8'));assert.equal(job.status,'complete',job.error);const probe=spawnSync(ffmpeg,['-i',path.join(dir,'output.mp4'),'-f','null','-'],{encoding:'utf8'});assert.equal(probe.status,0,probe.stderr);assert.match(probe.stderr,new RegExp((exportQuality==='720p'?[720,1280]:dimensions(ratio)).join('x')));assert.match(probe.stderr,/Audio: aac/);assert.match(probe.stderr,/Video: h264/);assert.match(probe.stderr,/Duration: 00:00:01\.2[5-9]/)}}finally{await rm(temp,{recursive:true,force:true})}
});
