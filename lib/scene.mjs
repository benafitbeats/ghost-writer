export const dimensions = ratio => ratio === '9:16' ? [1080,1920] : ratio === '1:1' ? [1080,1080] : [1920,1080];
const TAU=Math.PI*2;

function wrap(ctx,text,max){
 const words=text.split(/\s+/),rows=[];let line='';
 for(const word of words){const next=line?`${line} ${word}`:word;if(ctx.measureText(next).width>max&&line){rows.push(line);line=word}else line=next}
 if(line)rows.push(line);return rows;
}
function noise(i){return (Math.sin(i*127.1+311.7)*43758.5453)%1}
function cover(ctx,w,h,artwork,phase,s,energy,dark,visual){
 const cinema=visual==='Cinematic',pulse=visual==='Pulse';
 const zoom=cinema?1.07+.032*(1-Math.cos(phase)):pulse?1.04:1.075+.028*Math.sin(phase);
 const dx=pulse?0:Math.cos(phase)*w*(cinema?.022:.014),dy=pulse?0:Math.sin(cinema?phase:phase*1.08)*h*(cinema?.007:.012);
 ctx.save();ctx.translate(w/2+dx,h/2+dy);ctx.scale(zoom,zoom);ctx.translate(-w/2,-h/2);
 if(artwork){const ar=artwork.width/artwork.height,dw=Math.max(w,h*ar),dh=dw/ar;ctx.drawImage(artwork,(w-dw)/2,(h-dh)/2,dw,dh)}
 else{
  const sky=ctx.createLinearGradient(0,0,w,h);sky.addColorStop(0,dark?'#090718':'#06111d');sky.addColorStop(.45,dark?'#281b4d':'#153a4d');sky.addColorStop(1,'#020611');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
  const moon=ctx.createRadialGradient(w*.54,h*.33,0,w*.54,h*.33,s*.36);moon.addColorStop(0,'#f6fbff9a');moon.addColorStop(.22,'#9ee7ff42');moon.addColorStop(1,'#7dcfff00');ctx.fillStyle=moon;ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#e8fbff';ctx.shadowColor='#99e2ff';ctx.shadowBlur=s*.05;ctx.beginPath();ctx.arc(w*.54,h*.33,s*.095,0,TAU);ctx.fill();ctx.shadowBlur=0;
  for(let layer=0;layer<5;layer++){ctx.fillStyle=['#1c4152','#143246','#0f283c','#0a1d2f','#06121f'][layer];ctx.beginPath();ctx.moveTo(-w*.08,h);for(let x=-w*.08;x<w*1.1;x+=w/100){const y=h*(.51+layer*.07)+Math.sin(x/w*11+layer*1.7+phase*.1)*h*.055+Math.cos(x/w*21+layer)*h*.022;ctx.lineTo(x,y)}ctx.lineTo(w*1.1,h);ctx.fill()}
 }
 ctx.restore();
 const tint=ctx.createRadialGradient(w*.62,h*.38,0,w*.62,h*.38,s*.68);tint.addColorStop(0,`rgba(125,220,255,${.12+energy*.08})`);tint.addColorStop(.5,dark?'#6e59f21b':'#4ccaff10');tint.addColorStop(1,'#01040c88');ctx.fillStyle=tint;ctx.fillRect(0,0,w,h);
}
function particles(ctx,w,h,s,phase,count,color,alpha=.35){
 for(let i=0;i<count;i++){const seed=i+13,x=((i*137.508)%100)/100*w+Math.sin(phase*(.6+noise(seed)) + i)*s*.018,y=((i*71.37)%100)/100*h+Math.cos(phase*(.5+noise(seed+2))+i)*s*.018,r=s*(.0007+(i%4)*.00045);ctx.globalAlpha=alpha*(.25+.75*(.5+.5*Math.sin(phase+i)));ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill()}ctx.globalAlpha=1;
}
function fog(ctx,w,h,s,phase,dark){
 ctx.save();ctx.globalCompositeOperation='screen';
 for(let i=0;i<8;i++){const x=w*(.05+i*.14)+Math.sin(phase*.55+i)*w*.07,y=h*(.32+(i%4)*.13)+Math.cos(phase*.42+i)*h*.035;const radius=s*(.26+.04*(i%3));const g=ctx.createRadialGradient(x,y,0,x,y,radius);g.addColorStop(0,dark?'#8870ff22':'#a7eaff20');g.addColorStop(.55,dark?'#5a4cff0f':'#56ceff10');g.addColorStop(1,'#ffffff00');ctx.fillStyle=g;ctx.fillRect(x-radius,y-radius,radius*2,radius*2)}
 ctx.restore();
}
function scanlines(ctx,w,h,s,phase,vhs){
 if(vhs){ctx.fillStyle='#05081436';for(let y=0;y<h;y+=Math.max(4,s*.006))ctx.fillRect(0,y,w,1.4);ctx.fillStyle='#ffffff88';ctx.font=`${s*.023}px Arial`;ctx.fillText('PLAY  ▷',w*.055,h*.095);ctx.fillText('SP',w*.055,h*.13)}
 for(let i=0;i<7;i++){const y=h*((i*.157+phase/TAU*.035)%1);ctx.fillStyle=vhs?'#ffffff08':'#80dfff06';ctx.fillRect(0,y,w,h*.002)}
}
function lyricBlock(ctx,w,h,s,p,t,lyric,energy){
 const style=p.lyricStyle,impact=style==='Impact',cinema=style==='Cinema',captions=style==='Captions',ghost=style==='Ghost';
 const duration=lyric.end-lyric.start,elapsed=t-lyric.start;
 const words=lyric.text.trim().split(/\s+/);
 const wordPosition=elapsed/duration*words.length;
 const enter=impact?Math.min(1,(wordPosition%1)*4):Math.min(1,elapsed/Math.min(ghost?.85:.38,duration*.3));
 const exit=Math.min(1,(duration-elapsed)/Math.min(ghost?.85:.18,duration*.3));
 const ease=1-(1-enter)**3;
 const text=impact?words[Math.min(words.length-1,Math.floor(wordPosition))].toUpperCase():lyric.text;
 const highlight=style==='Highlight',typewriter=style==='Typewriter';
 const heat=style==='Heat Bloom';
 const font=p.lyricFont??(impact||heat?'Anton':cinema||typewriter||ghost?'CaveatBrush':captions?'SpaceMono':'Jost');
 const color=p.lyricColor??(ghost?'#77d9ff':cinema?'#fff1de':'#f7fbff');
 const maxWidth=w*(impact?.73:.8);
 let size=s*(impact?.15:cinema||ghost||typewriter?.103:.06),rows;
 ctx.save();
 do {
  ctx.font=`normal ${size}px ${font}`;
  rows=wrap(ctx,text,maxWidth);
  if(rows.length*size*1.18<=h*.31)break;
  size*=.9;
 } while(size>s*.008);
 const step=size*1.18, blockHeight=step*rows.length;
 const width=Math.min(maxWidth,Math.max(0,...rows.map(line=>ctx.measureText(line).width)));
 const y=h*(captions?.77:cinema?.74:.67);
 ctx.translate(w/2,y+(ghost?size*(.42*(1-ease)-.26*(1-exit)):0));
 if(impact){
  const hit=1+.12*Math.sin(Math.PI*enter)*(0.8+energy*.2);
  ctx.scale(hit,hit);
 }
 const opacity=ghost?enter*enter*(3-2*enter)*exit*exit*(3-2*exit):(impact?1:ease)*exit;
 ctx.globalAlpha=opacity;
 ctx.textAlign='center';
 ctx.textBaseline='middle';
 if(captions){
  const panelWidth=width+size*.95;
  ctx.fillStyle='#07101aef';
  roundRect(ctx,-panelWidth/2,-blockHeight/2-size*.25,panelWidth,blockHeight+size*.5,size*.17);
  ctx.fill();
  ctx.fillStyle='#80dfff';
  ctx.fillRect(-panelWidth/2+size*.22,blockHeight/2+size*.06,(panelWidth-size*.44)*elapsed/duration,Math.max(1,size*.045));
 }
 if(cinema){
  ctx.fillStyle='#e9bd85';
  ctx.fillRect(-size*1.2*ease,-blockHeight/2-size*.37,size*2.4*ease,Math.max(1,size*.04));
  ctx.beginPath();
  ctx.rect(-w/2,-blockHeight/2,w,blockHeight*ease);
  ctx.clip();
 }
 ctx.shadowColor=ghost?color:'#000';
 ctx.shadowBlur=size*(ghost?.32:.18);
 ctx.lineJoin='round';
 ctx.strokeStyle=impact?'#0b1324':'#07101b';
 ctx.lineWidth=size*(impact?.105:.055);
 let wordIndex=0,remaining=Math.ceil(Array.from(text).length*Math.min(1,elapsed/(duration*.72)));
 for(let i=0;i<rows.length;i++){
  const line=rows[i],lineY=(i-(rows.length-1)/2)*step;
  if(highlight){
   const lineWidth=ctx.measureText(line).width;
   const scale=lineWidth>maxWidth?maxWidth/lineWidth:1;
   let x=-lineWidth*scale/2;
   for(const word of line.split(' ')){
    const width=ctx.measureText(word).width*scale;
    const active=wordIndex++===Math.floor(wordPosition);
    ctx.fillStyle=active?color:'#d4dce5aa';
    ctx.strokeText(word,x+width/2,lineY,width);
    ctx.fillText(word,x+width/2,lineY,width);
    x+=width+ctx.measureText(' ').width*scale;
   }
   continue;
  }
  if(typewriter){
   const characters=Array.from(line);
   const cursorHere=remaining>=0&&remaining<=characters.length;
   const visible=characters.slice(0,Math.max(0,remaining)).join('');
   remaining-=characters.length+1;
   ctx.save();
   ctx.textAlign='left';
   const left=-Math.min(maxWidth,ctx.measureText(line).width)/2;
   ctx.fillStyle=color;
   ctx.strokeText(visible,left,lineY,maxWidth);
   ctx.fillText(visible,left,lineY,maxWidth);
   if(cursorHere&&(elapsed<duration*.72||Math.floor(elapsed*5)%2===0)){
    ctx.shadowColor=color;
    ctx.shadowBlur=size*.24;
    const caret=left+Math.min(maxWidth,ctx.measureText(visible).width)+size*.05;
    ctx.fillRect(caret,lineY-size*.34,Math.max(2,size*.055),size*.68);
   }
   ctx.restore();
   continue;
  }
  if(ghost){
   ctx.save();
   ctx.shadowBlur=size*.14;
   ctx.fillStyle=color;
   for(let trail=3;trail>=1;trail--){
    ctx.globalAlpha=opacity*(.22-trail*.045);
    ctx.fillText(line,-size*.085*trail,lineY+size*.055*trail,maxWidth);
   }
   ctx.restore();
  }
  if(!captions)ctx.strokeText(line,0,lineY,maxWidth);
  if(heat){
   ctx.save();
   ctx.shadowColor=p.lyricColor??'#ff471e';
   ctx.shadowBlur=size*(.48+.3*Math.sin(Math.PI*enter));
   ctx.fillStyle=p.lyricColor??'#ff9577';
   ctx.fillText(line,Math.sin(elapsed*8+i)*size*.06,lineY,maxWidth);
   ctx.restore();
  }
  ctx.fillStyle=color;
  ctx.fillText(line,0,lineY,maxWidth);
 }
 ctx.restore();
}
function roundRect(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}

/** Shared deterministic scene for browser preview and native MP4 rendering. */
export function drawScene(ctx,w,h,p,t,artwork){
 const phase=(t%p.loop)/p.loop*TAU,s=Math.min(w,h),visual=p.visual,ghost=visual==='Ghost',pulse=visual==='Pulse',glitch=visual==='Glitch',vhs=visual==='VHS',dark=visual==='Dark Matter',cinematic=visual==='Cinematic';
 const ix=p.waveform?.length?Math.min(p.waveform.length-1,Math.max(0,Math.floor(t/Math.max(.001,p.duration)*p.waveform.length))):0,energy=p.waveform?.[ix]??.38;
 ctx.save();ctx.fillStyle='#02050b';ctx.fillRect(0,0,w,h);
 const wave=p.waveform||[];
 const position=Math.max(0,Math.min(wave.length-1,t/p.duration*wave.length));
 const lo=Math.floor(position);
 const pulseEnergy=wave.length?(wave[lo]+((wave[lo+1]??wave[lo])-wave[lo])*(position-lo))**1.6:.24;
 cover(ctx,w,h,artwork,phase,s,pulse?pulseEnergy:cinematic?.12:energy,dark,visual);
 if(ghost||dark||cinematic)fog(ctx,w,h,s,phase,dark);
 particles(ctx,w,h,s,phase,dark?70:ghost?62:48,dark?'#c2b7ff':'#d6f6ff',dark ? .42 : .34);
 if(cinematic){
  const grade=ctx.createLinearGradient(0,0,w,h);
  grade.addColorStop(0,'#e6ad742b');
  grade.addColorStop(.45,'#00000000');
  grade.addColorStop(1,'#07192b73');
  ctx.fillStyle=grade;
  ctx.fillRect(0,0,w,h);
  ctx.save();
  ctx.globalCompositeOperation='screen';
  const sweep=w*(.5-.52*Math.cos(phase));
  const width=s*.31;
  const beam=ctx.createLinearGradient(sweep-width,h*.25,sweep+width,h*.55);
  beam.addColorStop(0,'#ffbc7700');
  beam.addColorStop(.38,'#ffc28d20');
  beam.addColorStop(.49,'#ffdbad77');
  beam.addColorStop(.54,'#ffe9cf35');
  beam.addColorStop(1,'#ffd7ab00');
  ctx.fillStyle=beam;
  ctx.fillRect(0,0,w,h);
  ctx.restore();
 }
 if(glitch){
  const separation=(1-Math.cos(phase))*.5;
  for(const side of [-1,1]){
   ctx.save();
   ctx.beginPath();
   ctx.moveTo(side<0?0:w,0);
   ctx.lineTo(w*(side<0?.22:.78),0);
   ctx.lineTo(w*(side<0?.38:.62),h);
   ctx.lineTo(side<0?0:w,h);
   ctx.closePath();
   ctx.clip();
   ctx.globalAlpha=.34*separation;
   ctx.translate(side*s*.033*separation,0);
   cover(ctx,w,h,artwork,phase,s,energy,false,visual);
   ctx.fillStyle=side<0?'#3cbcff55':'#db6aff55';
   ctx.fillRect(-w*.1,0,w*1.2,h);
   ctx.restore();
  }
 }
 if(vhs)scanlines(ctx,w,h,s,phase,true);else scanlines(ctx,w,h,s,phase,false);
 if(visual==='Halation'){
  ctx.save();
  ctx.globalCompositeOperation='screen';
  const x=w*(.5+.53*Math.cos(phase)),y=h*(.35+.24*Math.sin(phase));
  const leak=ctx.createRadialGradient(x,y,0,x,y,s*.62);
  leak.addColorStop(0,'#ffaf5baa');
  leak.addColorStop(.25,'#f7633a65');
  leak.addColorStop(.62,'#bd183829');
  leak.addColorStop(1,'#9d142300');
  ctx.fillStyle=leak;
  ctx.fillRect(0,0,w,h);
  ctx.restore();
 }
 if(visual==='Orbit'){
  ctx.save();
  ctx.translate(w/2,h*.43);
  ctx.rotate(-.28+.16*Math.sin(phase));
  ctx.strokeStyle='#a2cdff48';
  ctx.lineWidth=Math.max(1,s*.002);
  ctx.beginPath();
  ctx.ellipse(0,0,s*.39,s*.142,0,0,TAU);
  ctx.stroke();
  ctx.shadowColor='#80b9ff';
  ctx.shadowBlur=s*.035;
  for(let i=0;i<18;i++){
   ctx.strokeStyle=`rgba(176,216,255,${(i+1)/30})`;
   ctx.beginPath();
   ctx.ellipse(0,0,s*.39,s*.142,0,phase+i*.065,phase+(i+1)*.065);
   ctx.stroke();
  }
  ctx.restore();
 }
 const vignette=ctx.createRadialGradient(w*.5,h*.45,s*.12,w*.5,h*.45,s*.78);vignette.addColorStop(0,'#00000000');vignette.addColorStop(.68,'#02061032');vignette.addColorStop(1,'#00040cd8');ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h);
 const shade=ctx.createLinearGradient(0,0,0,h);shade.addColorStop(0,'#02061044');shade.addColorStop(.48,'#02061000');shade.addColorStop(1,'#020610c9');ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
 if(pulse){
  const count=33, spacing=w*.62/count;
  for(let i=0;i<count;i++){
   const offset=i-(count-1)/2;
   const sample=wave[Math.max(0,Math.min(wave.length-1,lo+offset))]??.28;
   const height=s*(.003+.062*sample*(1-Math.abs(offset)/count));
   ctx.fillStyle=offset===0?'#edfbff':offset<0?'#8ddcfbbb':'#8ddcfb55';
   ctx.fillRect(w/2+offset*spacing-spacing*.2,h*.92-height/2,spacing*.4,height);
  }
 }
 drawAtmosphere(ctx,w,h,s,phase,visual);
 if(visual==='Sepia Film')drawSepiaFilm(ctx,w,h,s,phase);
 if(visual==='Camcorder')drawCamcorder(ctx,w,h,s,t%p.loop,phase);
 const lyric=p.lyrics.find(l=>t>=l.start&&t<l.end);if(lyric)lyricBlock(ctx,w,h,s,p,t,lyric,energy);
 ctx.restore();
}

function drawAtmosphere(ctx,w,h,s,phase,visual){
 const palette={
  'Red Glyphs':['#ff433a','#750811'],
  'Silk Web':['#dbd9fe','#543b8a'],
  'Black Portal':['#c4dcff','#8f332d'],
  'Blue Nebula':['#71e7ff','#123b62'],
  'Gold Shards':['#ffd274','#a65313'],
  'Haunted Grid':['#dedee5','#303035']
 }[visual];
 if(!palette)return;
 const [light,dark]=palette;
 const centerX=w*(visual==='Gold Shards'?.9:.5),centerY=h*(visual==='Blue Nebula'?.12:.42);
 ctx.save();
 const glow=ctx.createRadialGradient(centerX,centerY,0,centerX,centerY,s*.72);
 glow.addColorStop(0,dark+'a8');
 glow.addColorStop(1,'#040509ba');
 ctx.fillStyle=glow;
 ctx.fillRect(0,0,w,h);
 ctx.strokeStyle=light;
 ctx.fillStyle=light;
 ctx.lineWidth=Math.max(1,s*.0013);
 if(visual==='Red Glyphs'||visual==='Haunted Grid'){
  const step=s*.105;
  ctx.globalAlpha=.19;
  ctx.beginPath();
  for(let x=0;x<w;x+=step){ctx.moveTo(x,0);ctx.lineTo(x,h)}
  for(let y=0;y<h;y+=step){ctx.moveTo(0,y);ctx.lineTo(w,y)}
  ctx.stroke();
  if(visual==='Red Glyphs'){
   ctx.font=`normal ${s*.072}px monospace`;
   ctx.textAlign='center';
   const marks=['<>','+','||','^','~','()'];
   for(let j=0;j<Math.ceil(h/step);j++){
    for(let i=0;i<Math.ceil(w/step);i++){
     ctx.globalAlpha=.14+.25*(1+Math.cos(phase+i-j))*.5;
     ctx.fillText(marks[(i*7+j*5)%marks.length],(i+.5)*step,(j+.73)*step);
    }
   }
  }
 }
 if(['Silk Web','Black Portal','Haunted Grid'].includes(visual)){
  const count=visual==='Haunted Grid'?4:visual==='Black Portal'?1:5;
  for(let i=0;i<count;i++){
   const x=visual==='Black Portal'?w/2:(i%2?w:0);
   const y=visual==='Black Portal'?h*.43:h*Math.floor(i/2)/(count===4?1:2);
   ctx.save();
   ctx.translate(x,y);
   ctx.rotate(.12*Math.sin(phase+i));
   for(let ring=1;ring<=8;ring++){
    const radius=s*ring*(visual==='Black Portal'?.066:.033);
    ctx.beginPath();
    for(let j=0;j<=48;j++){
     const angle=j/48*TAU,r=radius*(1+.16*Math.sin(angle*7+phase+ring));
     const px=Math.cos(angle)*r,py=Math.sin(angle)*r;
     if(j===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
    }
    ctx.globalAlpha=.16+.075*Math.cos(phase+ring);
    ctx.stroke();
   }
   ctx.restore();
  }
 }
 if(visual==='Blue Nebula'||visual==='Gold Shards'){
  for(let i=1;i<=130;i++){
   const x=w*Math.abs(noise(i*19))+s*.027*Math.sin(phase+i);
   const y=h*Math.abs(noise(i*41))+s*.029*Math.cos(phase+i);
   ctx.globalAlpha=.12+.34*(1+Math.sin(phase+i))*.5;
   const length=s*(i%11===0?.025:.003);
   ctx.beginPath();
   ctx.moveTo(x,y);
   ctx.lineTo(x+length,y+length*Math.sin(phase+i));
   ctx.stroke();
  }
 }
 ctx.restore();
}

function drawSepiaFilm(ctx,w,h,s,phase){
 ctx.save();
 ctx.globalCompositeOperation='multiply';
 ctx.fillStyle='#dfaa71';
 ctx.fillRect(0,0,w,h);
 ctx.globalCompositeOperation='screen';
 for(const [x,y,alpha] of [[w*.55,0,.56],[w*(.5+.19*Math.sin(phase)),h,.66]]){
  const leak=ctx.createRadialGradient(x,y,0,x,y,s*.53);
  leak.addColorStop(0,`rgba(255,187,70,${alpha+.12*Math.cos(phase)})`);
  leak.addColorStop(.55,'#dd63134d');
  leak.addColorStop(1,'#cd590000');
  ctx.fillStyle=leak;
  ctx.fillRect(0,0,w,h);
 }
 const frame=Math.floor(phase/TAU*90);
 for(let i=0;i<165;i++){
  const seed=frame*191+i;
  ctx.fillStyle=i%4?'#facc8849':'#ffe1a5bc';
  const size=s*(i%4?.001:.002);
  ctx.fillRect(w*Math.abs(noise(seed)),h*Math.abs(noise(seed+791)),size,size);
 }
 const scratchY=h*(.13+.74*Math.abs(noise(frame)));
 ctx.fillStyle='#ffe0a64f';
 if(frame%9<3)ctx.fillRect(w*.07,scratchY,w*.72,Math.max(1,s*.001));
 ctx.globalCompositeOperation='source-over';
 ctx.strokeStyle='#170e0ee8';
 ctx.lineWidth=s*.04;
 roundRect(ctx,s*.012,s*.012,w-s*.024,h-s*.024,s*.061);
 ctx.stroke();
 const pitch=s*.13;
 for(let y=-pitch+(phase/TAU)*pitch;y<h;y+=pitch){
  for(const x of [s*.026,w-s*.077]){
   roundRect(ctx,x,y,s*.051,s*.056,s*.009);
   ctx.fillStyle='#2a160ee8';
   ctx.fill();
  }
 }
 ctx.restore();
}

function drawCamcorder(ctx,w,h,s,t,phase){
 ctx.save();
 ctx.fillStyle='#08131b43';
 ctx.fillRect(0,0,w,h);
 ctx.fillStyle='#0007';
 for(let y=0;y<h;y+=Math.max(3,s*.006))ctx.fillRect(0,y,w,1);
 const tracking=h*(.49+.37*Math.sin(phase));
 for(let i=0;i<10;i++){
  const x=w*Math.abs(noise(i+Math.floor(phase*18)));
  ctx.fillStyle=i%2?'#d5eaff22':'#02050755';
  ctx.fillRect(x,tracking+i*s*.003,w*.25,s*.002);
 }
 const padding=s*.075,size=s*.027;
 const clock=[Math.floor(t/3600),Math.floor(t/60)%60,Math.floor(t)%60].map(value=>String(value).padStart(2,'0')).join(':');
 ctx.font=`normal ${size}px monospace`;
 ctx.textBaseline='top';
 ctx.fillStyle='#e2e9e7';
 ctx.shadowColor='#030509';
 ctx.shadowBlur=size*.28;
 ctx.fillText('CAMERA 1',padding,padding);
 ctx.fillText('PLAY  >',padding,padding+size*1.2);
 ctx.fillText(clock,padding,padding+size*2.4);
 ctx.textAlign='right';
 ctx.fillText('SOURCE',w-padding,padding);
 ctx.fillText('DIGITAL',w-padding,padding+size*1.2);
 ctx.textAlign='left';
 ctx.fillText('SP',padding,h-padding-size);
 ctx.restore();
}
