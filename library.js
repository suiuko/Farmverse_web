const {sites, models, images, files} = FarmLibrary;
const get = id => document.getElementById(id);
const query = new URLSearchParams(location.search);
const zh = (query.get('lang') || navigator.language).toLowerCase().startsWith('zh');
const lang = zh ? 'zh' : 'en';
const t = (en, cn) => zh ? cn : en;
const number = n => n.toLocaleString('en-US');
const size = bytes => bytes < 1000 ? bytes+' B' : bytes < 1e6 ?
  (bytes/1e3).toFixed(1)+' kB' : (bytes/1e6).toFixed(1)+' MB';
const text = (id, label) => { get(id).textContent = label; };
function save(values) {
  for (const [key, value] of Object.entries(values)) {
    if (value) query.set(key, value);
    else query.delete(key);
  }
  if (location.protocol !== 'file:') history.replaceState(null,'','?'+query.toString());
}
function options(id, names, selected) {
  const select = get(id);
  select.replaceChildren(...Object.entries(names).map(([key, label]) => new Option(label,key)));
  if (selected && Object.hasOwn(names,selected)) select.value = selected;
}
const names = Object.fromEntries(Object.entries(sites).map(([id,s])=>[id, s.name]));
const siteName = key => key==='sensors' ? 'RGB-D + IMU' : names[key];
let site = Object.hasOwn(sites,query.get('site')) ? query.get('site') : 'rothamsted';
const archiveLink=k=>"https://github.com/suiuko/Farmverse_web/releases/download/farms-v4/FarmVerse-"+k+".zip";
function updatePackage(){
  const key=get('farm').value||site;
  get('package').href=archiveLink(key);
  get('herd-link').href='herd.html?site='+key+'&lang='+lang;
  get('patrol-link').href='patrol.html?site='+key+'&lang='+lang;
}
function header() {
  updatePackage();
  get('back').href = 'index.html?lang='+lang+'&site='+site;
  get('atlas').href = 'platform.html?lang='+lang+'&site='+site;
}
document.documentElement.lang = t('en','zh-CN');
if (zh) {
  document.title = '资产图鉴 · FarmVerse';
  for (const el of document.querySelectorAll('[data-zh]')) el.textContent = el.dataset.zh;
  for (const el of document.querySelectorAll('[data-label]')) el.setAttribute('aria-label', el.dataset.label);
  get('query').placeholder = '搜索路径，如 go2 或 twin_winter';
  text('language','English');
}
get('language').onclick = () => {
  query.set('lang', zh ? 'en' : 'zh');
  location.search = query;
};

const labels = {
  cow:['Holstein cow','荷斯坦奶牛'], hereford_cow:['Hereford cow','赫里福德牛'],
  black_angus_cow:['Black Angus cow','黑安格斯牛'], sheep:['Blackface sheep','黑脸绵羊'],
  suffolk_sheep:['Suffolk sheep','萨福克羊'], white_sheep:['White sheep','白绵羊'],
  tractor:['Green tractor','绿色拖拉机'], red_farm_tractor:['Red tractor','红色拖拉机'],
  trailer:['Hay trailer','干草挂车'], shrub_02:['Shrub','灌木'], grass_medium_01:['Grass','草丛'],
  dandelion_01:['Dandelion','蒲公英'], nettle_plant:['Nettle','荨麻'], copse:['Tree','树木']
};
const groups = {
  all:t('All','全部'), livestock:t('Livestock','牛羊'),
  vegetation:t('Plants & trees','植被与树木'), machinery:t('Machinery','农机')
};
function modelName({id}) {
  if (labels[id]) return t(...labels[id]);
  const base = id.startsWith('copse') ? 'copse' : id.slice(0, -2);
  return t(...labels[base]) + ' · ' + String.fromCharCode(65 + Number(id.at(-1)));
}
function group({id}) {
  if (/cow|sheep/.test(id)) return 'livestock';
  if (/tractor|trailer/.test(id)) return 'machinery';
  return 'vegetation';
}
let viewer, selected = models.find(m => m.id===query.get('model')) || models.find(m=>m.id==='cow');
let subset = [], groupKey = 'all';
const displayOrder = Object.keys(labels);
const rank = m => displayOrder.findIndex(k => m.id.startsWith(k));
models.sort((a,b) => rank(a)-rank(b));
function selectModel(model) {
  selected = model;
  const index = subset.indexOf(model);
  text('object',modelName(model));
  text('sequence',groups[group(model)]+'　·　'+(index+1)+' / '+subset.length);
  text('path',model.path);
  text('extent',model.size.map(x=>x.toFixed(3)).join(' × ')+' m');
  text('triangles',number(model.faces));
  const bark = model.id.startsWith('copse');
  get('source').href = model.source;
  text('source',(bark?t('Bark · ','树皮 · '):'') + new URL(model.source).hostname.replace('www.','')+' ↗');
  get('fallback').alt = modelName(model);
  text('locations', t('Farm scenes · '+model.sites.length,'所在农场 · '+model.sites.length+' 处'));
  options('farm',Object.fromEntries(model.sites.map(s=>[s,names[s]])),site);
  updatePackage();
  for (const el of get('tiles').children) el.setAttribute('aria-pressed', el.dataset.model===model.id);
  save({model:model.id});
  viewer ??= createModelViewer(get('model'));
  viewer(model);
}
get('farm').onchange = () => {
  site = get('farm').value;
  save({site}); header();
};
function drawModels() {
  subset = models.filter(m=>groupKey==='all' || group(m)===groupKey);
  for (const el of get('groups').children) el.setAttribute('aria-pressed',el.dataset.group===groupKey);
  get('tiles').replaceChildren(...subset.map(m=>{
    const el = document.createElement('button');
    el.dataset.model = m.id;
    el.innerHTML = `<img loading="lazy" alt="" src="assets/models/${m.id}.webp"><span class="model-name">${modelName(m)}</span>`;
    el.onclick = () => {
      selectModel(m);
      get('model').scrollIntoView({block:'nearest'});
    };
    return el;
  }));
  selectModel(subset.includes(selected) ? selected : subset[0]);
}
for (const [key,name] of Object.entries(groups)) {
  const b = document.createElement('button');
  b.dataset.group = key;
  b.textContent = name+' · '+models.filter(m=>key==='all'||group(m)===key).length;
  b.onclick = () => { groupKey=key; drawModels(); };
  get('groups').append(b);
}
function cycle(step) {
  selectModel(subset[(subset.indexOf(selected)+step+subset.length)%subset.length]);
}
get('next').onclick = () => cycle(1);
get('prev').onclick = () => cycle(-1);

const robots = {rover:t('Rover','巡检车'),go2:'Go2',g1:'G1',drone:t('Quadrotor','无人机')};
const seasons = {spring:t('Spring','春季'),summer:t('Summer','夏季'),autumn:t('Autumn','秋季'),winter:t('Winter','冬季')};
const scenes = {
  Meadow:t('Meadow','牧草'),Crops:t('Crops','农作物'),Overview:t('Overview','全景'),
  Frontage:t('Façades','建筑立面'),Yard:t('Farmyard','院落'),Pasture:t('Pasture detail','牧场近景'),
  Camera:t('Onboard','车载视角'), hardware:t('Assembly','装配'),
  ground:t('Downward RGB','俯视 RGB'), ground_range:t('Downward range','俯视距离'),
  rgbd:t('Forward RGB','前向 RGB'), rgbd_range:t('Forward range','前向距离')
};
const captures = images.map(([site,dir,file])=>{
  const key = file.split('.')[0], prefix = key.split('_')[0], kind = key.slice(prefix.length+1);
  const rig = dir==='rigs';
  const label = (rig ? robots[prefix] : seasons[prefix])+' · '+scenes[kind];
  const url = 'platform/'+dir+'/'+site+'_'+file;
  const target = 'platform.html?lang='+lang+'&site='+site+
    (rig ? '&robot='+prefix+(kind.endsWith('_range')?'&depth=1':'')+'#devices' : '&view='+key+'#images');
  return {site,dir,kind,label,url,target,robot:rig?prefix:''};
});
const types = {
  all:t('All captures','全部画面'), Meadow:t('Seasonal pasture','四季草场'), Crops:t('Seasonal crops','四季作物'),
  buildings:t('Farm & route','院落与道路'), before:t('Version 2 reference','第二版对照'),
  hardware:t('Robot assembly','机器人装配'), rgb:t('RGB cameras','彩色相机'), depth:t('Distance maps','距离图')
};
options('where',{all:t('All sites','全部农场'),...names},query.get('where') || query.get('site'));
options('what',types,query.get('what'));
options('which',{all:t('All robots','全部机型'),...robots},query.get('robot'));
const perPage = 12;
let list = [], imagePage = 0, frame = 0, filePage = 0;
function pager(id,total,page,limit,go) {
  const max = Math.ceil(total/limit), p = get(id);
  p.hidden = max<=1;
  if (p.hidden) return;
  p.innerHTML = `<button ${page===0?'disabled':''}>← ${t('Previous','上一页')}</button><span>${page+1} / ${max}</span><button ${page+1>=max?'disabled':''}>${t('Next','下一页')} →</button>`;
  p.firstElementChild.onclick = () => go(page-1);
  p.lastElementChild.onclick = () => go(page+1);
}
function capturesForFilter() {
  const where=get('where').value, what=get('what').value, which=get('which').value;
  const rig = ['hardware','rgb','depth'].includes(what);
  get('which').hidden = !rig;
  list = captures.filter(v=>{
    if (where!=='all' && v.site!==where) return false;
    if (rig && which!=='all' && v.robot!==which) return false;
    if (what==='all') return true;
    if (what==='before' || v.dir==='before') return v.dir===what;
    if (what==='buildings') return v.dir==='images' && !['Meadow','Crops'].includes(v.kind);
    if (what==='rgb') return ['rgbd','ground'].includes(v.kind);
    if (what==='depth') return v.kind.endsWith('_range');
    return v.kind===what;
  });
  save({where,what,robot:rig?which:''});
  imagePage = 0;
  displayCaptures();
}
function displayCaptures() {
  text('hits',number(list.length)+t(' captures',' 张画面'));
  const from = imagePage*perPage;
  get('frames').replaceChildren(...list.slice(from,from+perPage).map((v,i)=>{
    const b=document.createElement('button');
    b.className='photo';
    b.innerHTML=`<span><img alt="" loading="lazy" src="${v.url}"></span><b>${v.label}</b><small>${names[v.site]} · ${v.dir==='before'?'V2':'V3'}</small>`;
    b.onclick=()=>{openFrame(from+i);get('frame').showModal();};
    return b;
  }));
  pager('image-pager',list.length,imagePage,perPage,i=>{
    imagePage=i;displayCaptures();get('images').scrollIntoView();
  });
}
function openFrame(i) {
  frame=(i+list.length)%list.length;
  const v=list[frame];
  text('frame-title',names[v.site]+' · '+v.label+(v.dir==='before'?' · V2':''));
  get('photo').alt=get('frame-title').textContent;
  get('photo').src=get('original').href=v.url;
  get('context').href=v.target;
  text('context',v.robot?t('Equipment ↗','设备参数 ↗'):t('Explore site ↗','查看场景 ↗'));
}
get('frame').querySelector('.close').onclick=()=>get('frame').close();
get('left').onclick=()=>openFrame(frame-1);
get('right').onclick=()=>openFrame(frame+1);
get('frame').onkeydown=e=>{
  if (e.key==='ArrowLeft') openFrame(frame-1);
  if (e.key==='ArrowRight') openFrame(frame+1);
};
for (const id of ['where','what','which']) get(id).onchange=capturesForFilter;

const suffix = path=>path.includes('.') ? path.split('.').pop().toLowerCase() : 'other';
const formats = [...new Set(files.map(v=>suffix(v[1])))].sort();
options('format',{all:t('All formats','全部格式'),...Object.fromEntries(formats.map(k=>[k,k.toUpperCase()]))},query.get('format'));
options('archive',{all:t('All packages','全部压缩包'),sensors:'RGB-D + IMU',...names},query.get('archive'));
get('query').value=query.get('q')||'';
function listFiles(page=0) {
  filePage=page;
  const archive=get('archive').value, format=get('format').value, q=get('query').value.trim().toLowerCase();
  const rows=files.filter(([key,path])=>(archive==='all'||archive===key)&&(format==='all'||suffix(path)===format)
      && (key+' '+path+' '+siteName(key)).toLowerCase().includes(q));
  const limit=20;
  text('file-count',number(rows.length)+t(' files',' 个文件'));
  const scene=Object.hasOwn(sites,archive);
  get('get-archive').href=scene?archiveLink(archive):'patrol.html?lang='+lang+'&site='+site+'#start';
  text('get-archive',scene?t('Download ZIP ↓','下载 ZIP ↓'):t('All farm ZIPs ↗','十个农场下载 ↗'));
  get('matches').replaceChildren(...rows.slice(filePage*limit,(filePage+1)*limit).map(([key,path,bytes])=>{
    const r=document.createElement('div');
    r.className='result';
    r.innerHTML='<strong></strong><code></code><small></small>';
    r.children[0].textContent=siteName(key);
    r.children[1].textContent=path;
    r.children[2].textContent=size(bytes);
    return r;
  }));
  if (!rows.length) get('matches').innerHTML='<p class="empty">'+t('No matching files. Try clearing the filters.','没有匹配的文件，请调整筛选条件。')+'</p>';
  pager('file-pager',rows.length,filePage,limit,i=>{listFiles(i);get('files').scrollIntoView();});
  save({archive,format,q});
}
for (const key of ['query','archive','format']) get(key).oninput=()=>listFiles();
get('clear').onclick=()=>{
  get('archive').value=get('format').value='all';get('query').value='';listFiles();
};

const sections = {models,images,files};
const tabs = document.querySelectorAll('[data-tab]');
function activate(tab) {
  for (const b of tabs) {
    const key=b.dataset.tab;
    get(key).hidden=key!==tab;
    b.setAttribute('aria-pressed',key===tab);
    b.querySelector('small').textContent=number(sections[key].length);
  }
  save({tab});
  if (tab==='models') drawModels();
  if (tab==='images') capturesForFilter();
  if (tab==='files') listFiles();
}
tabs.forEach(b=>b.onclick=()=>activate(b.dataset.tab));
header();
activate(Object.hasOwn(sections,query.get('tab'))?query.get('tab'):'models');
