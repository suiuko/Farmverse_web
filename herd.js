'use strict';
const byId = id => document.getElementById(id);
const query = new URLSearchParams(location.search);
const zh = (query.get('lang')||navigator.language).toLowerCase().startsWith('zh');
const lang = zh ? 'zh' : 'en';
const word = (en,cn)=>zh?cn:en;
if(zh){
  document.documentElement.lang='zh-CN';
  document.title='牛羊与草场 · FarmVerse';
  document.querySelectorAll('[data-zh]').forEach(el=>el.textContent=el.dataset.zh);
  byId('locale').textContent='EN';
  for(const [id,name] of Object.entries({time:'仿真时间',site:'选择农场',previous:'上一个农场',next:'下一个农场'})) byId(id).ariaLabel=name;
}
function error(){
  byId('error').hidden=false;
  byId('error').textContent=word('Unable to load the comparison. Please reload.','对照数据未能加载，请刷新重试。');
}
if(typeof encounters==='undefined') error();
else init(encounters);
function init(data){
  const keys=Object.keys(data.farms);
  const timeline=byId('time'), canvas=byId('field'), context=canvas.getContext('2d');
  let key=keys.includes(query.get('site'))?query.get('site'):'north_wyke';
  let mode=query.get('run')==='parked'?'parked':'approach';
  let selected=1, index=48, playing=false, start;
  const names=['C1','C2','C3','S1','S2','S3','S4','S5'];
  const labels={avoid:['Avoiding','避让'],stand:['Standing','站立'],sleep:['Resting','卧休'],rise:['Rising','起身'],lower:['Lying down','卧下'],walk:['Walking','行走'],graze:['Grazing','采食']};
  const tags=names.map((name,i)=>{
    const button=document.createElement('button');
    button.className='animal '+(i<3?'cow':'sheep');
    const badge=document.createElement('span');badge.textContent=name;
    button.append(badge,document.createElement('small'));
    button.onclick=()=>{selected=selected===i?-1:i;paint()};
    byId('animals').append(button);
    return button;
  });
  function paint(){
    const frames=data.farms[key][mode].frames, frame=frames[index];
    timeline.value=index;
    byId('clock').value=frame[0].toFixed(2)+' s';
    for(const [id,kind] of [['avoid','avoid'],['feed','graze'],['sleep','sleep']]) byId(id).textContent=frame[3].filter(x=>x===kind).length+' / 8';
    tags.forEach((b,i)=>{
      b.setAttribute('aria-pressed',selected===i);
      b.lastChild.textContent=word(...labels[frame[3][i]]);
    });
    const c=context, W=canvas.width,H=canvas.height;
    const scale=Math.min(W/28,H/23);
    const point=([x,y])=>[W/2+x*scale,H/2-y*scale];
    c.fillStyle='#204d3e';c.fillRect(0,0,W,H);
    c.lineWidth=1.5;c.strokeStyle='#386352';
    for(let i=-24;i<=24;i+=4){
      const [x,y]=point([i,i]);
      c.beginPath();c.moveTo(x,0);c.lineTo(x,H);c.moveTo(0,y);c.lineTo(W,y);c.stroke();
    }
    for(let i=0;i<9;i++){
      const colour=i===8?'#def26f':i<3?'#ffa87c':'#f2f5de';
      c.beginPath();
      for(let k=0;k<=index;k++) c.lineTo(...point(frames[k][1][i]));
      c.lineWidth=i===selected||i===8?7:3;c.strokeStyle=colour+(i===selected||i===8?'ff':'80');
      c.lineCap='round';c.stroke();
    }
    for(let i=0;i<9;i++){
      const [x,y]=point(frame[1][i]), v=i===8;
      const r=i<3?24:19;
      c.save();c.translate(x,y);c.rotate(-frame[2][i]);
      if(frame[3][i]==='avoid'||i===selected){
        c.beginPath();c.arc(0,0,r+12,0,2*Math.PI);c.lineWidth=3.5;
        c.strokeStyle=frame[3][i]==='avoid'?'#ffc256':'#c4dfb6';c.stroke();
      }
      c.fillStyle=v?'#def26f':i<3?'#ffa87c':'#f2f5de';c.strokeStyle='#16372c';c.lineWidth=2;
      if(v){
        c.beginPath();c.rect(-28,-15,56,30);c.fill();c.stroke();
        c.fillStyle='#14372d';for(const a of [-18,18]) for(const b of [-15,15]) c.fillRect(a-7,b-4,14,8);
        c.fillRect(10,-9,6,18);
      }else{
        c.beginPath();c.ellipse(0,0,1.14*r,.86*r,0,0,2*Math.PI);c.fill();c.stroke();
        c.beginPath();c.arc(r*1.14,0,r*.44,0,Math.PI*2);c.fill();
        c.rotate(frame[2][i]);c.font='bold 21px DM,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#17372c';c.fillText(names[i],0,1);
      }
      c.restore();
    }
  }
  function resize(){
    const box=canvas.getBoundingClientRect();
    canvas.width=1120;canvas.height=Math.round(1120*box.height/box.width);paint();
  }
  function toggle(on){
    playing=on;
    byId('play').textContent=on?'Ⅱ':'▶';
    byId('play').ariaLabel=on?word('Pause','暂停'):word('Play','播放');
    if(on){if(index===80) index=0;start=performance.now()-250*index;requestAnimationFrame(tick)}
  }
  function tick(now){
    if(!playing)return;
    const next=Math.min(80,Math.max(0,Math.floor((now-start)/250)));
    if(next!==index){index=next;paint()}
    if(index===80)toggle(false);else requestAnimationFrame(tick);
  }
  function update(){
    toggle(false);
    const farm=data.farms[key],run=farm[mode];
    byId('site').value=key;byId('name').textContent=farm.name;
    byId('counter').textContent=String(keys.indexOf(key)+1).padStart(2,'0')+' / '+keys.length;
    for(const id of ['parked','approach']) byId(id).setAttribute('aria-pressed',id===mode);
    const params=new URLSearchParams({lang,site:key,run:mode});
    byId('home').href='index.html?'+params;
    byId('patrol').href='patrol.html?'+params;
    byId('more').href='library.html?'+params;
    byId('locale').href='?lang='+word('zh','en')+'&site='+key+'&run='+mode;
    if(location.protocol.startsWith('http')) history.replaceState(null,'','?'+params+location.hash);
    for(const id of ['pressed','removed']){
      byId(id).onerror=error;
      byId(id).src='assets/herd/'+key+'-'+mode+'-'+id+'.png';
    }
    byId('flat').textContent=run.area[0].toFixed(2)+' m²';
    byId('cut').textContent=run.area[1].toFixed(2)+' m²';
    byId('zip').href=farm.url;
    if(typeof pastureAtlas!=='undefined'&&typeof prepareRange==='function'){
      if(byId("whole").dataset.key!==key){
        byId("whole").dataset.key=key;
        prepareRange(pastureAtlas,key,word,byId);
      }
    }else error();
    byId('hash').textContent='FarmVerse-Live-Herd.zip\n'+((typeof pastureAtlas!=='undefined')?pastureAtlas.sha256:'—')+'\n\nFarmVerse-'+key+'.zip\n'+farm.sha256;
    resize();
  }
  for (const k of keys) byId('site').add(new Option(data.farms[k].name,k));
  byId('site').onchange=()=>{key=byId('site').value;update()};
  byId('previous').onclick=()=>{key=keys[(keys.indexOf(key)+keys.length-1)%keys.length];update()};
  byId('next').onclick=()=>{key=keys[(keys.indexOf(key)+1)%keys.length];update()};
  for(const id of ['approach','parked']) byId(id).onclick=()=>{mode=id;update()};
  timeline.oninput=()=>{toggle(false);index=Number(timeline.value);paint()};
  byId('play').onclick=()=>toggle(!playing);
  window.addEventListener('resize',resize);
  update();
}
