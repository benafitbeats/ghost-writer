import {createCanvas,loadImage,GlobalFonts} from '@napi-rs/canvas';
import ffmpegStatic from 'ffmpeg-static';
import {spawn} from 'node:child_process';
import {readFile,writeFile,rename} from 'node:fs/promises';
import path from 'node:path';
import {once} from 'node:events';
import {drawScene,dimensions} from '../lib/scene.mjs';
import {lyricFontGroups} from '../lib/model.ts';
const dir=process.argv[2],id=path.basename(dir);
async function status(value){const temp=path.join(dir,'status.tmp');await writeFile(temp,JSON.stringify({id,...value}));await rename(temp,path.join(dir,'status.json'))}
let child;
try {
 for(const [font] of Object.values(lyricFontGroups).flat()){
  if(!GlobalFonts.registerFromPath(path.join(process.cwd(),'public','fonts',font.toLowerCase()+'.ttf'),font))throw new Error('Could not load lyric font: '+font);
 }
 const p=JSON.parse(await readFile(path.join(dir,'project.json'),'utf8'));
 const artwork=await loadImage(path.join(dir,'artwork')).catch(()=>null);
 const fast=p.exportQuality==='720p';
 const [w,h]=dimensions(p.ratio).map(size=>fast?size*2/3:size);
 const canvas=createCanvas(w,h),ctx=canvas.getContext('2d'),fps=fast?24:30,total=Math.ceil(p.duration*fps);
 await status({status:'rendering',progress:1});
 child=spawn(process.env.FFMPEG_PATH||ffmpegStatic,['-y','-f','rawvideo','-pix_fmt','rgba','-s',`${w}x${h}`,'-r',String(fps),'-i','pipe:0','-i',path.join(dir,'audio'),'-map','0:v:0','-map','1:a:0','-c:v','libx264','-preset','ultrafast','-crf','21','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-t',String(p.duration),'-movflags','+faststart',path.join(dir,'output.mp4')],{windowsHide:true,stdio:['pipe','ignore','pipe']});
 let errors='',pipeError;child.stderr.on('data',d=>{errors=(errors+d).slice(-4000)});child.stdin.on('error',e=>{pipeError=e});
 const closed=new Promise((resolve,reject)=>{child.on('error',reject);child.on('close',code=>code===0?resolve():reject(new Error(errors||'FFmpeg failed')))});closed.catch(()=>{});
 for(let frame=0;frame<total;frame++){if(pipeError)throw pipeError;drawScene(ctx,w,h,p,frame/fps,artwork);const bytes=canvas.data();if(!child.stdin.write(bytes))await Promise.race([once(child.stdin,'drain'),closed.then(()=>{throw new Error('Encoder stopped early')})]);if(frame%30===0)await status({status:'rendering',progress:Math.min(96,Math.round(frame/total*96))})}
 child.stdin.end();await closed;await status({status:'complete',progress:100});
}catch(error){child?.kill();await status({status:'error',progress:0,error:`Export failed: ${error.message.slice(-600)}`})}
