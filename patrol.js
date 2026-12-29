'use strict';
const $ = id => document.getElementById(id);
const args = new URLSearchParams(location.search);
const zh = (args.get('lang') || navigator.language).toLowerCase().startsWith('zh');
const lang = zh ? 'zh' : 'en';
const t = (en,cn) => zh ? cn : en;
document.documentElement.lang = t('en','zh-CN');
if(zh) {
  document.title='牧场巡检 · FarmVerse';
  document.querySelectorAll('[data-zh]').forEach(el=>el.textContent=el.dataset.zh);
  for(const [key,label] of Object.entries({site:'农场',map:'巡检地图',scrub:'时间',next:'下一个农场',previous:'上一个农场',follow:'查看轨迹',plus:'放大',minus:'缩小',close:'关闭'})) $(key).ariaLabel=label;
}
function problem(){
  $('error').hidden=false;
  $('error').textContent=t('A scene could not be loaded. Refresh to try again.','部分场景资源加载失败，请刷新重试。');
}
if(typeof patrolSites==='undefined' || typeof zColors==='undefined') problem();
const keys=Object.keys(patrolSites);
const seasons={spring:t('Spring','春季'),summer:t('Summer','夏季'),autumn:t('Autumn','秋季'),winter:t('Winter','冬季')};
const activities={walk:['Walking','行走'],graze:['Grazing','采食'],stand:['Standing','站立'],alert:['Alert','警觉'],rest:['Resting','卧休'],lower:['Lying down','卧下'],rise:['Rising','起身']};
const breeds={hereford_cow:['Hereford','赫里福德牛'],black_angus_cow:['Black Angus','黑安格斯牛'],cow:['Cow','牛'],sheep:['Sheep','绵羊'],suffolk_sheep:['Suffolk','萨福克羊'],white_sheep:['White sheep','白羊']};
const folder='assets/meadow/';
const map=$('map'),ctx=map.getContext('2d');
let site, farm, terrain, center, zoom=1, tick=0, running=false, rate=1, last, focus=-1, frame=-1, season='summer';
const colors=['#f37d34','#e8d1ff','#6fd8fc','#ffffff'];
const id=i=>i<3?'C'+(i+1):'S'+(i-2);
const packSize=p=>Math.round(p.bytes/1e6)+' MB';
function remember(){
  const params=new URLSearchParams({lang,site,season});
  if(tick)params.set('t',String(tick/4));
  if(focus>=0)params.set('animal',id(focus));
  if(location.protocol!=='file:') history.replaceState(null,'','?'+params+location.hash);
  params.set('lang',t('zh','en'));
  $('locale').href='?'+params+location.hash;
  $('locale').textContent=t('中文','EN');
}
for(const k of keys){
  const entry=patrolSites[k],p=entry.package;
  $('site').add(new Option(entry.name,k));
  const row=document.createElement('div');
  const a=document.createElement('a'), code=document.createElement('code');
  a.href=p.url; a.textContent=entry.name+' · '+packSize(p)+' ↓';code.textContent=p.sha256;
  row.append(a,code);$('all').append(row);
}
function seasonal(k){
  season=k;
  for(const el of $('seasons').children) el.setAttribute('aria-pressed',el.dataset.season===k);
  $('crops').src='platform/images/'+site+'_'+k+'_Crops.jpg';
  $('grass').src='platform/images/'+site+'_'+k+'_Meadow.jpg';
  remember();
}
for(const [k,name] of Object.entries(seasons)){
  const btn=document.createElement('button');btn.textContent=name;btn.dataset.season=k;
  btn.onclick=()=>seasonal(k);$('seasons').append(btn);
}
function choose(k) {
  play(false);site=k;farm=patrolSites[k];frame=-1;focus=-1;
  $('site').value=k;
  $('name').textContent=farm.name.split(' · ')[0];
  $('counter').textContent=String(keys.indexOf(k)+1).padStart(2,'0')+' / 10';
  $('dims').textContent=farm.size.join(' × ')+' m';
  $('zip').href=$('second').href=farm.package.url;
  $('size').textContent='ZIP · '+packSize(farm.package);
  $('archive').textContent=farm.package.name+' · '+packSize(farm.package);
  for(const [el,link] of [['home','index'],['atlas','index'],['library','library']]) $(el).href=link+'.html?lang='+lang+'&site='+k+(el==='atlas'?'#atlas':'');
  $('encounters').href='herd.html?site='+k+'&lang='+lang;
  $('wyke').href='?site=north_wyke&lang='+lang;
  $('follow').replaceChildren(new Option(t('All trails','全部轨迹'),-1));
  farm.animals.forEach((a,i)=>$('follow').add(new Option(id(i)+' · '+t(...breeds[a.breed]),i)));
  terrain=new Image();
  terrain.onload=paint;terrain.onerror=problem;terrain.src=folder+site+'.png';
  resetMap(true);seasonal(season);seek(tick);
}
$('site').onchange=()=>choose($('site').value);
$('previous').onclick=()=>choose(keys[(keys.indexOf(site)+keys.length-1)%keys.length]);
$('next').onclick=()=>choose(keys[(keys.indexOf(site)+1)%keys.length]);
$('follow').onchange=()=>{focus=Number($('follow').value);resetMap(true);seek(tick);remember()};
function seek(i){
  tick=Math.max(0,Math.min(Math.round(i),260));
  $('scrub').value=tick;
  $('time').textContent=(tick/4).toFixed(2);
  $('activity').textContent=focus<0?'':t(...activities[farm.animals[focus].states[tick]]);
  const target=Math.floor(tick/10)*60;
  if(target!==frame){
    frame=target;
    for(const key of ['rgb','air','z']) $(key).src=folder+site+'_'+key+'_'+String(frame).padStart(4,'0')+(key==='z'?'.png':'.webp')+'?v=2';
    $('sample').textContent=t('Camera · ','相机 · ')+(frame/24).toFixed(1)+' s';
  }
  paint();
}
function animate(now){
  if(!running)return;
  const advance=Math.floor((now-last)*rate/250);
  if(advance>0){
    last+=advance*250/rate;
    seek(tick+advance);
  }
  if(tick>=260)play(false);
  else requestAnimationFrame(animate);
}
function play(value){
  if(value===running)return;
  running=value;last=performance.now();
  if(!running)remember();
  $('play').textContent=running?'Ⅱ':'▶';
  $('play').ariaLabel=running?t('Pause','暂停'):t('Play','播放');
  if(running){if(tick===260)seek(0);requestAnimationFrame(animate)}
}
$('play').onclick=()=>play(!running);
$('play').ariaLabel=t('Play','播放');
$('scrub').onchange=remember;
$('share').onclick=async()=>{
  play(false);remember();
  try{
    await navigator.clipboard.writeText(location.href);
    $('share').textContent=t('Copied','已复制');
  }catch{
    $('share').textContent=t('Copy address bar','复制地址栏');
  }
  setTimeout(()=>$('share').textContent=t('Copy link','复制链接'),2000);
};
$('speed').onclick=()=>{rate=rate===4?1:rate*2;last=performance.now();$('speed').textContent=rate+'×'};
$('scrub').oninput=()=>{play(false);seek(+$('scrub').value)};
document.addEventListener('visibilitychange',()=>{if(document.hidden)play(false)});
function resetMap(local){
  center=local?[...farm.center]:farm.size.map(n=>n/2);
  zoom=local?1:34/Math.max(...farm.size);
  $('plot').setAttribute('aria-pressed',local);$('full').setAttribute('aria-pressed',!local);
  paint();
}
$('full').onclick=()=>resetMap(false);
$('plot').onclick=()=>resetMap(true);
const dimensions=()=>[map.clientWidth,map.clientHeight];
function scale(){return Math.min(...dimensions())*zoom/34}
function screen(pt){
  return pt.map((v,i)=>dimensions()[i]/2+(v-center[i])*scale());
}
function coord(e){const b=map.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]}
function adjust(factor,at=dimensions().map(n=>n/2)){
  const old=scale();
  zoom=Math.max(34/Math.max(...farm.size),Math.min(4,zoom*factor));
  center=center.map((v,i)=>v+(at[i]-dimensions()[i]/2)*(1/old-1/scale()));
  constrain();
}
function constrain(){
  center=center.map((v,i)=>Math.max(0,Math.min(farm.size[i],v)));
  paint();
}
$('plus').onclick=()=>adjust(1.5);$('minus').onclick=()=>adjust(1/1.5);
map.addEventListener('wheel',e=>{e.preventDefault();adjust(Math.exp(Math.max(-.6,Math.min(.6,-e.deltaY*.002))),coord(e))},{passive:false});
const pointers=new Map();
let start=null;
function pinch(){const [a,b]=pointers.values();return Math.hypot(a[0]-b[0],a[1]-b[1])}
map.onpointerdown=e=>{
  map.setPointerCapture(e.pointerId);pointers.set(e.pointerId,coord(e));
  start=pointers.size===1?coord(e):null;
};
map.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return;
  const a=pointers.get(e.pointerId),b=coord(e),distance=pointers.size===2?pinch():0;
  pointers.set(e.pointerId,b);
  if(distance)adjust(pinch()/distance,b);
  else {center=center.map((v,i)=>v-(b[i]-a[i])/scale());constrain()}
};
map.onpointerup=e=>{
  const [x,y]=coord(e);
  pointers.delete(e.pointerId);
  if(!start || Math.hypot(x-start[0],y-start[1])>7)return;
  if(zoom<.25){resetMap(true);return}
  let closest=18,which=-1;
  farm.animals.forEach((a,i)=>{
    const [u,v]=screen(a.xy[tick]),d=Math.hypot(x-u,y-v);
    if(d<closest){closest=d;which=i}
  });
  focus=which===focus?-1:which;
  $('follow').value=String(focus);seek(tick);remember();
};
map.onlostpointercapture=map.onpointercancel=e=>pointers.delete(e.pointerId);
map.onkeydown=e=>{
  const moves={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
  if(moves[e.key]){center=center.map((v,i)=>v+moves[e.key][i]*30/scale());constrain()}
  else if(e.key==='Home')resetMap(true);
  else if(['+','=','-'].includes(e.key))adjust(e.key==='-'?.75:1.33);
  else return;
  e.preventDefault();
};
function paint(){
  if(!farm)return;
  const [w,h]=dimensions(),d=Math.min(2,window.devicePixelRatio||1);
  if(w===0||h===0)return;
  if(map.width!==Math.round(w*d)||map.height!==Math.round(h*d)){
    map.width=Math.round(w*d);map.height=Math.round(h*d);
  }
  ctx.setTransform(d,0,0,d,0,0);ctx.fillStyle='#dee6d1';ctx.fillRect(0,0,w,h);
  const z=scale();
  if(terrain.complete&&terrain.naturalWidth)ctx.drawImage(terrain,...screen([0,0]),farm.size[0]*z,farm.size[1]*z);
  const [x,y]=screen(farm.center);
  ctx.lineWidth=1;ctx.strokeStyle='#34513835';ctx.beginPath();
  if(zoom>.2){
    for(let i=-20;i<=20;i+=5){
      ctx.moveTo(x+i*z,y-20*z);ctx.lineTo(x+i*z,y+20*z);
      ctx.moveTo(x-20*z,y+i*z);ctx.lineTo(x+20*z,y+i*z);
    }
    ctx.stroke();
  }
  ctx.strokeStyle='#244939';ctx.strokeRect(x-20*z,y-20*z,40*z,40*z);
  ctx.font='bold 12px DM,sans-serif';ctx.lineCap='round';ctx.lineJoin='round';
  if(zoom<.25){
    ctx.beginPath();ctx.arc(x,y,12,0,Math.PI*2);ctx.fillStyle='#f37d34';ctx.fill();ctx.lineWidth=3;ctx.stroke();
  }else{
    // The faint dashed line is the remaining rover route.
    ctx.setLineDash([4,5]);ctx.lineWidth=2;ctx.strokeStyle='#7a47299c';
    ctx.beginPath();ctx.moveTo(...screen(farm.car[tick]));
    for(let i=tick+1;i<farm.car.length;i++)ctx.lineTo(...screen(farm.car[i]));
    ctx.stroke();ctx.setLineDash([]);
    function draw(line,c,label,important,dashed=false){
      const p=screen(line[tick]);
      ctx.globalAlpha=important?1:.35;
      ctx.beginPath();ctx.moveTo(...screen(line[0]));
      for(let i=1;i<=tick;i++)ctx.lineTo(...screen(line[i]));
      if(dashed)ctx.setLineDash([4,5]);
      ctx.lineWidth=important?4:2;ctx.strokeStyle='#0f271d99';ctx.stroke();
      ctx.lineWidth=important?2.4:1.5;ctx.strokeStyle=c;ctx.stroke();ctx.setLineDash([]);
      ctx.beginPath();ctx.arc(...p,important?7:5,0,Math.PI*2);
      ctx.fillStyle=c;ctx.fill();ctx.strokeStyle='#132c24';ctx.lineWidth=2;ctx.stroke();
      if(important && label){
        ctx.lineWidth=3;ctx.strokeText(label,p[0]+8,p[1]-7);
        ctx.fillStyle='white';ctx.fillText(label,p[0]+8,p[1]-7);
      }
      ctx.globalAlpha=1;
    }
    draw(farm.drone,colors[1],'',true,true);
    farm.animals.forEach((a,i)=>draw(a.xy,colors[i<3?2:3],id(i),focus===-1||focus===i));
    draw(farm.car,colors[0],'',true);
  }
  const m=[.5,1,2,5,10,20,50,100,200,500].filter(v=>v*z<85).at(-1)||.5;
  ctx.fillStyle='#183629ed';ctx.fillRect(12,h-42,Math.max(58,m*z+16),31);
  ctx.fillStyle='#fff';ctx.fillText(m+' m',20,h-25);ctx.fillRect(20,h-20,m*z,2);
}
new ResizeObserver(paint).observe(map);
const box=$('lightbox'),large=$('large'),probe=document.createElement('canvas');
probe.width=640;probe.height=480;
const reader=probe.getContext('2d',{willReadFrequently:true});
let depthMode=false;
const colorsToZ=new Map(zColors.map((v,i)=>[v.join(','),i]));
document.querySelectorAll('.feed').forEach(btn=>{
  const key=btn.dataset.feed;
  $(key).onerror=problem;
  btn.onclick=()=>{
    play(false);
    depthMode=key==='z';
    $('caption').textContent=btn.querySelector('span').textContent+' · '+(['crops','grass'].includes(key)?seasons[season]:frame/24+' s');
    $('distance').textContent=depthMode?t('Select a pixel','点按读数'):'';
    large.src=$(key).src;large.alt=$(key).alt;box.showModal();
  };
});
large.onload=()=>{if(depthMode)reader.drawImage(large,0,0)};
function measure(event){
  if(!depthMode)return;
  const r=large.getBoundingClientRect();
  const k=Math.min(r.width/640,r.height/480);
  const x=Math.floor((event.clientX-r.left-r.width/2)/k+320);
  const y=Math.floor((event.clientY-r.top-r.height/2)/k+240);
  if(x<0||x>639||y<0||y>479)return;
  try {
    const index=colorsToZ.get(reader.getImageData(x,y,1,1).data.slice(0,3).join(','));
    $('distance').textContent=index===undefined||index===255?'—':index===254?'≥ 25.4 m':'≈ '+(index/10).toFixed(1)+' m';
  }catch{$('distance').textContent=t('Open online for readings','请在线查看读数')}
}
large.onpointermove=large.onpointerdown=measure;
$('close').onclick=()=>box.close();
box.onclick=e=>{if(e.target===box)box.close()};
if(Object.hasOwn(seasons,args.get('season')))season=args.get('season');
const requestedTime=Number(args.get('t'));
if(Number.isFinite(requestedTime))tick=Math.min(260,Math.max(0,Math.round(requestedTime*4)));
choose(keys.includes(args.get('site'))?args.get('site'):'north_wyke');
const subject=farm.animals.findIndex((a,i)=>id(i)===args.get('animal'));
if(subject!==-1){
  focus=subject;
  $('follow').value=String(subject);
  seek(tick);remember();
}
