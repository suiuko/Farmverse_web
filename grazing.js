'use strict';
function prepareRange(catalog, key, word, byId) {
  const site = catalog.farms[key], canvas = byId('whole'), ctx = canvas.getContext('2d');
  const input = byId('sector'), pic = new Image(), [w,h] = site.size;
  let zoom=1, panX=0, panY=0, down=null, transform, scale;
  input.replaceChildren(...site.starts.map(([id])=>new Option('#'+String(id).padStart(2,'0'),id)));
  const chosen=()=>site.starts[input.selectedIndex];
  byId('range-label').textContent='N ↑　'+w+' × '+h+' m';
  byId('farm-size').textContent=word(
    (site.grass/10000).toFixed(2)+' ha of mapped grass. '+site.sectors+' groups, '+site.starts.length+' selectable starts.',
    '地图草地 '+(site.grass/10000).toFixed(2)+' 公顷，共 '+site.sectors+' 个分区，可从 '+site.starts.length+' 处整群出发。');
  function draw(){
    const {width:W,height:H}=canvas.getBoundingClientRect();
    if (!W||!H) return;
    const ratio=Math.min(window.devicePixelRatio||1,2);
    canvas.width=Math.round(ratio*W);canvas.height=Math.round(ratio*H);
    ctx.scale(ratio,ratio);
    scale=Math.min((W-20)/w,(H-18)/h)*zoom;
    panX=Math.max(-w*scale*.48,Math.min(w*scale*.48,panX));
    panY=Math.max(-h*scale*.48,Math.min(h*scale*.48,panY));
    transform=(x,y)=>[W/2+panX+x*scale,H/2+panY-y*scale];
    if(pic.naturalWidth)ctx.drawImage(pic,...transform(-w/2,h/2),w*scale,h*scale);
    const active=chosen();
    for(const row of [...site.starts,active]){
      const [id,x,y]=row, [u,v]=transform(x,y), sel=id===active[0];
      ctx.beginPath();ctx.arc(u,v,sel?8:Math.min(5,2.9+zoom*.65),0,Math.PI*2);
      ctx.fillStyle=sel?'#ff884f':'#faffdf';ctx.fill();
      ctx.strokeStyle=sel?'white':'#284930';ctx.lineWidth=sel?2:1.4;ctx.stroke();
      if(sel&&row===active){
        ctx.fillStyle='#153b30';ctx.fillRect(u-20,v-36,40,22);
        ctx.textAlign='center';ctx.fillStyle='#fff';ctx.font='bold 13px DM, sans-serif';
        ctx.fillText('#'+id,u,v-20);
      }
    }
  }
  function settings(){
    const [id,,,,retention]=chosen();
    const weather=byId('weather').value, season=byId('season').value, days=Number(byId('days').value);
    const rain=catalog.weather[weather], k=rain+catalog.seasons[season][1]+.28*(1-retention);
    const initial=.23+.26*retention+({rain:.31,clear:0,overcast:.09})[weather];
    const pct=Math.round(100*(rain/k+(initial-rain/k)*Math.exp(-days*k)));
    byId('water').style.width=pct+'%';
    byId('balance').textContent=word('Relative moisture','相对水分指数')+'　'+Math.round(initial*100)+'% → '+pct+'%';
    byId('command').textContent='~/isaacsim/python.sh kit_pasture.py "/path/to/FarmVerse-'+key+'" \\\n  --sector '+id+' --season '+season+' --weather '+weather+' \\\n  --days '+days+' --state ./grass --quality interactive';
    draw();
  }
  input.onchange=()=>{if(zoom>1){panX=-chosen()[1]*scale;panY=chosen()[2]*scale;}settings()};
  for(const id of ['season','days','weather'])byId(id).onchange=settings;
  const rescale=n=>{const next=Math.max(1,Math.min(5,zoom*n));panX*=next/zoom;panY*=next/zoom;zoom=next;draw()};
  byId('inward').onclick=()=>rescale(1.5);byId('outward').onclick=()=>rescale(1/1.5);
  byId('reset-map').onclick=()=>{panX=panY=0;zoom=1;draw()};
  canvas.onpointerdown=e=>{down=[e.clientX,e.clientY,panX,panY];canvas.setPointerCapture(e.pointerId)};
  canvas.onpointermove=e=>{if(!down)return;panX=down[2]+e.clientX-down[0];panY=down[3]+e.clientY-down[1];draw()};
  canvas.onpointercancel=()=>{down=null};
  canvas.onpointerup=e=>{
    if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<6){
      const rect=canvas.getBoundingClientRect();
      const dist=([,x,y])=>{const [u,v]=transform(x,y);return Math.hypot(e.clientX-rect.left-u,e.clientY-rect.top-v)};
      const row=site.starts.reduce((a,b)=>dist(a)<dist(b)?a:b);
      if(dist(row)<30){input.value=row[0];settings()}
    }
    down=null;
  };
  if(canvas.observer)canvas.observer.disconnect();
  canvas.observer=new ResizeObserver(draw);canvas.observer.observe(canvas);
  pic.onload=()=>{if(canvas.source===pic)draw()};
  pic.onerror=()=>{if(canvas.source===pic) byId('range-label').textContent=word('Reload the map','地图加载失败，请刷新')};
  canvas.source=pic;pic.src='assets/grazing/'+key+'.webp';
  settings();
}
