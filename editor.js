const el=id=>document.getElementById(id);
const line=el('line'), play=el('play'), exportButton=el('export'), save=el('save');
const gifButton=el('export-gif');
const selected=name=>document.querySelector('input[name="'+name+'"]:checked').value;
const voiceLabels={normal:'普通',peppy:'元气'};
let ctx=null, session=null, current=null, cached=null, change=0, imageVersion=0, loadingImage=false;
let locked=false, drag=null, stillEnd=null, activeCat=null;
let position=0, resumeOnRelease=false;
const timeline=el('timeline');
const controls=[line,el('image'),el('photo-fields'),el('open-gallery'),...document.querySelectorAll('input[type=radio]')];
const timeLabel=(t,total)=>t.toFixed(1)+' / '+total.toFixed(1)+' s';
function duration(track){return Math.max(track.pcm.length/track.rate,track.marks.at(-1)?.time||0)+0.6;}
function updateControls() {
  for(const control of controls)control.disabled=locked;
  play.disabled=locked||loadingImage||!current;
  timeline.disabled=play.disabled;
  save.disabled=locked||!current;
  exportButton.disabled=locked||loadingImage||!current;
  gifButton.disabled=exportButton.disabled;
}
function showTime(t,total) {
  position=Math.max(0,Math.min(t,total));
  // Range inputs snap to their step. Keep the final tick reachable for any audio length.
  timeline.max=Math.ceil(total*100)/100||1;
  timeline.value=total&&position===total?timeline.max:position;
  timeline.style.setProperty('--played', (total ? position/total*100 : 0)+'%');
  const label=timeLabel(position,total);
  timeline.setAttribute('aria-valuetext',label);
  el('time').textContent=label;
}
function showPlayState(playing) {
  play.dataset.playing=String(playing);
  play.title=playing?'暂停预览':'播放预览';
  play.setAttribute('aria-label',play.title);
}
function idle(status='准备预览',end=null) {
  stillEnd=end;scene.paint(end);showPlayState(false);el('progress').textContent=status;
  const total=current?duration(current):0;
  showTime(end===null?0:total,total);
}
function cancel() {
  change++;resumeOnRelease=false;
  if(session){session.finish();}
}
function requestTrack() {
  const text=line.value,mode=selected('voice');
  if(cached?.text===text&&cached.mode===mode)return cached.promise;
  const entry={text,mode};cached=entry;current=null;
  scene.setCaption(text);idle('准备配音');el('count').textContent=text.length+' / 160';
  el('message').textContent='';updateControls();
  entry.promise=(async()=>{
    try{
      if(!text.trim())throw Error('');
      const [track]=await Promise.all([animaleseVoice.render(text,mode),scene.ready]);
      if(cached!==entry)return null;
      current=track;idle();return track;
    }catch(e){
      if(cached===entry){idle('等待台词');el('message').textContent=e.message;}
      return null;
    }finally{if(cached===entry)updateControls();}
  })();
  return entry.promise;
}
function filename(suffix){return (line.value.trim().slice(0,32).replace(/[<>:"/\\|?*\x00-\x1f]/g,'')||'小岛表情')+'-'+voiceLabels[selected('voice')]+suffix;}
function download(blob,name) {
  const url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download=name;document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
}
function paintAt(track,t) {
  let end=0;
  for(const mark of track.marks){if(mark.time>t)break;end=mark.end;}
  stillEnd=end;
  scene.paint(end,t);
}
function showFrame(track,t,total) {
  paintAt(track,t);
  showTime(t,total);
}
function pauseAt(t) {
  cancel();
  if(!current)return;
  showPlayState(false);
  showFrame(current,t,duration(current));
  el('progress').textContent='已暂停';
}
async function preview(startAt=position) {
  cancel();const token=change;
  let source=null,frame=0;
  const run={finish(){
    cancelAnimationFrame(frame);
    if(source){source.onended=null;try{source.stop();}catch{}source.disconnect();}
    if(session===run){session=null;idle();}
  }};
  session=run;
  try{
    ctx??=new AudioContext();await ctx.resume();
    if(token!==change)return;
    const track=await requestTrack();if(token!==change)return;
    if(!track){run.finish();return;}
    const total=duration(track),audio=ctx.createBuffer(1,Math.ceil(total*track.rate),track.rate);
    audio.copyToChannel(track.pcm,0);source=ctx.createBufferSource();source.buffer=audio;source.connect(ctx.destination);
    el('message').textContent='';showPlayState(true);el('progress').textContent='正在播放';
    source.onended=()=>{run.finish();idle('播放完毕',line.value.length);};
    const offset=startAt>=total?0:Math.max(0,startAt);
    const at=ctx.currentTime+0.035;source.start(at,offset);
    function tick(){
      const t=Math.min(total,offset+Math.max(0,ctx.currentTime-at));
      showFrame(track,t,total);frame=requestAnimationFrame(tick);
    }
    tick();
  }catch(e){run.finish();el('message').textContent=e.message||'播放失败，请重试。';}
}
async function exportAnimation(format){
  if(locked||loadingImage||!current)return;
  cancel();locked=true;updateControls();el('message').textContent='';
  const label=format==='gif'?'GIF 动图':'视频';
  try{
    const track=current,total=duration(track);
    const draw=t=>showFrame(track,t,total);
    const progress=fraction=>{el('progress').textContent=label+'生成中 '+Math.round(fraction*100)+'%';};
    el('progress').textContent=label+'生成中';
    const result=format==='gif'
      ? await encodeGif(scene.canvas,total,draw,progress)
      : await encodeMovie(track,total,draw,progress);
    download(result.blob,filename('.'+result.ext));idle(label+'已生成',line.value.length);
  }catch(e){idle();el('message').textContent=e.message||'导出失败，请重试。';}
  finally{locked=false;updateControls();}
}
line.oninput=()=>{cancel();requestTrack();};
document.querySelector('.voices').onchange=()=>preview(0);
play.onclick=()=>session?pauseAt(position):preview();
timeline.oninput=()=>{
  if(!current||locked)return;
  const keepPlaying=!!session||resumeOnRelease;
  pauseAt(Number(timeline.value));
  resumeOnRelease=keepPlaying;
};
timeline.onchange=()=>{
  if(!resumeOnRelease)return;
  resumeOnRelease=false;
  if(position>=duration(current))idle('播放完毕',line.value.length);
  else preview(position);
};
timeline.onpointercancel=()=>{resumeOnRelease=false;};
exportButton.onclick=()=>exportAnimation('video');
gifButton.onclick=()=>exportAnimation('gif');
save.onclick=()=>{if(current)download(new Blob([current.bytes],{type:'audio/wav'}),filename('.wav'));};

async function setBackground(url, name, cat=null) {
  if(locked)return;
  cancel();const version=++imageVersion;loadingImage=true;updateControls();
  const pic=new Image();
  try{
    pic.src=url;await pic.decode();if(imageVersion!==version)return;
    // Freeze animated inputs and retain the whole image, including transparent edges.
    const still=document.createElement('canvas');
    const ratio=Math.min(1,1440/Math.max(pic.naturalWidth,pic.naturalHeight));
    still.width=Math.max(1,Math.round(pic.naturalWidth*ratio));still.height=Math.max(1,Math.round(pic.naturalHeight*ratio));
    still.getContext('2d').drawImage(pic,0,0,still.width,still.height);
    scene.setImage(still);activeCat=cat;
    el('file-name').textContent=name;el('file-name').title=name;
    const credit=el('cat-credit');credit.hidden=!cat;
    if(cat)credit.href=cat.url;else credit.removeAttribute('href');
    el('photo-fields').dispatchEvent(new Event('photochange'));
    el('message').textContent='';idle();
  }catch{if(imageVersion===version)el('message').textContent='这张图片没有成功打开，请试试 PNG、JPG 或 WebP。';}
  finally{if(imageVersion===version){loadingImage=false;updateControls();}}
}
el('image').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  e.target.value='';
  const url=URL.createObjectURL(file);
  try{await setBackground(url,file.name);}finally{URL.revokeObjectURL(url);}
};
function point(e){const box=scene.canvas.getBoundingClientRect();return{x:(e.clientX-box.left)*720/box.width,y:(e.clientY-box.top)*720/box.height};}
scene.canvas.onpointerdown=e=>{
  if(locked||session)return;
  const p=point(e);if(!scene.hit(p.x,p.y))return;
  const c=scene.getCenter();drag={id:e.pointerId,x:c.x-p.x,y:c.y-p.y};scene.canvas.setPointerCapture(e.pointerId);e.preventDefault();
};
scene.canvas.onpointermove=e=>{
  const p=point(e);
  if(!locked&&drag&&drag.id===e.pointerId){scene.move(p.x+drag.x,p.y+drag.y);scene.paint(stillEnd);}
  scene.canvas.style.cursor=!locked&&scene.hit(p.x,p.y)?(drag?'grabbing':'grab'):'default';
};
scene.canvas.onlostpointercapture=()=>{drag=null;};
requestTrack();

