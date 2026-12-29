const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const icon = id => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>';
const pad = n => String(n).padStart(2, '0');
const query = new URLSearchParams(location.search);
let zh = (query.get('lang') || navigator.language).toLowerCase().startsWith('zh');
const t = (en, cn) => zh ? cn : en;
const skyLabels = {
  sun: ['Clear skies', '晴天'], rain: ['Rain', '雨天'],
  fog: ['Morning fog', '晨雾'], dusk: ['Sunset', '黄昏']
};
const chapters = [
  [0, 'Follow the wheat rows', '沿麦垄行驶'],
  [9.7, 'Yield to a tractor', '停车让行拖拉机'],
  [35.1, 'Take the farm track', '驶入田间路'],
  [52.77, 'Enter the pasture', '穿过牧门巡检牛羊']
];
const categories = {
  all: ['All', '全部'], land: ['Fields', '田野'],
  herd: ['Livestock', '牛羊'], farm: ['Machinery', '农机']
};
const pictures = [
  ['wheatrow', 'land', 'A lane through ripe wheat', '成熟麦田的机耕道'],
  ['cow', 'herd', 'A grazing cow', '低头采食的奶牛'],
  ['chase', 'farm', 'The four-wheel rover', '四轮巡检机器人'],
  ['sheep', 'herd', 'Sheep in summer pasture', '夏季草场上的羊群'],
  ['barn', 'farm', 'Tractor in the farmyard', '农场院落与拖拉机'],
  ['spikes', 'land', 'Wheat ears at harvest', '成熟麦穗特写'],
  ['machine', 'farm', 'A tractor on the track', '田间路上的拖拉机'],
  ['wetlane', 'land', 'Rain on the farm track', '雨中的田间路'],
  ['onboard', 'herd', 'A herd in the rain', '雨中的牛羊群', 'Arborfield']
];
let sky = 'sun', category = 'all', pictureIndex = 0, siteIndex = 0;

function navOpen(open) {
  $('#header').classList.toggle('menu-open', open);
  $('#toggle-nav').setAttribute('aria-expanded', open);
  $('#toggle-nav use').setAttribute('href', open ? '#close' : '#menu');
}
function languageOpen(open) {
  $('#languages').hidden = !open;
  $('.lang-button').setAttribute('aria-expanded', open);
}
$('#toggle-nav').onclick = () => navOpen(!$('#header').classList.contains('menu-open'));
$('.lang-button').onclick = () => languageOpen($('#languages').hidden);
document.addEventListener('click', event => {
  if (!event.target.closest('.language')) languageOpen(false);
  if (!event.target.closest('#toggle-nav')) navOpen(false);
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  if (!$('#languages').hidden) {
    languageOpen(false);
    $('.lang-button').focus();
  }
  if ($('#header').classList.contains('menu-open')) {
    navOpen(false);
    $('#toggle-nav').focus();
  }
});
const anchors = $$('#nav a[href^="#"]');
function updateNav() {
  $('#header').classList.toggle('compact', window.scrollY > 48);
  const active = anchors.filter(a => $(a.hash).getBoundingClientRect().top <= 135).at(-1);
  for (const a of anchors) {
    if (a === active) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  }
}
window.addEventListener('scroll', updateNav, {passive:true});
window.addEventListener('resize', updateNav);

const cover = $('#cover');
const motion = $('#motion');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let wantsMotion = !reducedMotion.matches && !navigator.connection?.saveData;
let onScreen = false;
let skyRequest = sky;
function displayWeather() {
  $('#condition').textContent = t(...skyLabels[sky]);
  for (const button of $$('.switches [data-sky]')) {
    button.setAttribute('aria-pressed', button.dataset.sky === sky);
    button.title = t(...skyLabels[button.dataset.sky]);
    button.setAttribute('aria-label', button.title);
  }
  motion.title = wantsMotion ? t('Pause background', '暂停背景视频') : t('Play background', '播放背景视频');
  motion.setAttribute('aria-label', motion.title);
  motion.querySelector('use').setAttribute('href', wantsMotion ? '#pause' : '#play');
}

// Request only the selected replay, and keep the user's pause choice across
// changes of weather, tab visibility and overlays.
function syncCover() {
  if (!wantsMotion || !onScreen || document.hidden || $('dialog[open]')) {
    cover.pause();
    return;
  }
  if (!cover.hasAttribute('src')) cover.src = 'assets/scene/rothamsted-' + sky + '.mp4';
  cover.muted = true;
  cover.play().catch(error => {
    if (error.name === 'AbortError') return;
    wantsMotion = false;
    displayWeather();
  });
}
motion.onclick = () => {
  wantsMotion = !wantsMotion;
  displayWeather();
  syncCover();
};
reducedMotion.addEventListener('change', event => {
  wantsMotion = !event.matches && !navigator.connection?.saveData;
  displayWeather();
  syncCover();
});
new IntersectionObserver(([entry]) => {
  onScreen = entry.isIntersecting;
  syncCover();
}, {rootMargin: '-70px 0px 0px'}).observe(cover);
document.addEventListener('visibilitychange', syncCover);
const dialogObserver = new MutationObserver(syncCover);
for (const dialog of $$('dialog')) dialogObserver.observe(dialog, {attributeFilter:['open']});

for (const id of Object.keys(skyLabels)) {
  const button = document.createElement('button');
  button.dataset.sky = id;
  button.innerHTML = icon(id);
  button.onclick = async () => {
    skyRequest = id;
    if (sky === id) return;
    const still = new Image();
    still.src = 'assets/scene/rothamsted-' + id + '.webp';
    try { await still.decode(); }
    catch { return; }
    if (id !== skyRequest) return;
    sky = id;
    cover.poster = still.src;
    cover.removeAttribute('src');
    cover.load();
    displayWeather();
    syncCover();
  };
  motion.before(button);
}

// The terrain preview is kept out of the initial cover image request path.
const sites = FarmAtlas.sites;
siteIndex = Math.max(0, sites.findIndex(s => s.id === query.get("site")));
const picker = $('#site');
let showTerrain;
for (const site of sites) picker.add(new Option(site.name, site.id));
const seasonNames = {
  spring:['Spring','春'],summer:['Summer','夏'],autumn:['Autumn','秋'],winter:['Winter','冬']
};
const equipmentNames = {
  rover:['Rover','小车'], go2:['Go2','Go2'], g1:['G1','G1'], drone:['Drone','无人机']
};
const cameraNames = {hardware:['Assembly','装配'],rgbd:['RGB','彩色'],rgbd_range:['Range','距离图']};
let season = 'summer', crop = 'Crops', robot = 'go2', sensor = 'hardware', downward = false;
function switches(id, labels, value, set) {
  const group = $(id);
  if (!group.children.length) {
    for (const key of Object.keys(labels)) {
      const b=document.createElement('button');
      b.dataset.key=key;
      b.onclick=()=>{set(key);farmViews();};
      group.append(b);
    }
  }
  for (const button of group.children) {
    button.textContent=t(...labels[button.dataset.key]);
    button.setAttribute('aria-pressed',button.dataset.key===value);
  }
}
function farmViews() {
  const s = sites[siteIndex], lang = zh ? 'zh' : 'en';
  const view = season+'_'+crop;
  switches('#season-options',seasonNames,season,x=>season=x);
  switches('#robot-options',equipmentNames,robot,x=>robot=x);
  switches('#sensor-options',cameraNames,sensor,x=>sensor=x);
  $('#selected-farm').textContent=s.name+' · Isaac Sim';
  $('#swap-crop').textContent=crop==='Crops'?t('Show pasture','切到牧草'):t('Show crops','切到作物');
  const seasonImage=$('#season-still'), rigImage=$('#device-still');
  seasonImage.alt=[s.name,t(...seasonNames[season]),crop==='Crops'?t('Crops','作物'):t('Pasture','牧草')].join(' · ');
  seasonImage.src='platform/images/'+s.id+'_'+view+'.jpg';
  const assembled = sensor === 'hardware';
  const direction = $('#sensor-direction');
  direction.hidden = assembled;
  $('#range-scale').hidden = sensor !== 'rgbd_range';
  direction.textContent = downward ? t('Show front view','切到前视') : t('Show downward view','切到俯视');
  const camera = downward ? sensor.replace('rgbd','ground') : sensor;
  const angle = assembled ? '' : downward ? t('Downward','俯视') : t('Front','前视');
  rigImage.alt=[s.name,t(...equipmentNames[robot]),angle,t(...cameraNames[sensor])].filter(Boolean).join(' · ');
  rigImage.src='platform/rigs/'+s.id+'_'+robot+'_'+camera+(sensor.endsWith('range')?'.png':'.jpg');
  for(const el of $$('.platform-link')) {
    const {site,anchor,view:preferred} = el.dataset;
    const params = new URLSearchParams({lang,site:site||s.id});
    if(anchor==='images'||anchor==='calendar') params.set('view',preferred||view);
    if(anchor==='devices') {
      params.set('robot',robot);
      if(sensor==='rgbd_range') params.set('depth','1');
    }
    el.href='platform.html?'+params+(anchor?'#'+anchor:'');
  }
  for(const el of $$('.herd-link')) el.href='herd.html?'+new URLSearchParams({lang,site:s.id});
  for(const el of $$('.patrol-link')) {
    el.href='patrol.html?'+new URLSearchParams({lang,site:s.id,season})+(el.classList.contains('zip-button')?'#start':'');
  }
  for(const el of $$('.farm-download')) el.href="https://github.com/suiuko/Farmverse_web/releases/download/farms-v4/FarmVerse-"+s.id+".zip";
  for(const el of $$('.library-link')) {
    const params = new URLSearchParams(el.dataset.extra);
    params.set('lang',lang);
    params.set('site',s.id);
    el.href='library.html?'+params;
  }
}
$('#sensor-direction').onclick=()=>{downward=!downward;farmViews();};
$('#swap-crop').onclick=()=>{crop=crop==='Crops'?'Meadow':'Crops';farmViews();};

function describeSite() {
  const s = sites[siteIndex];
  $('#count').textContent = pad(siteIndex + 1) + ' / ' + sites.length;
  $('#site-name').textContent = s.name;
  $('#county').textContent = s.county + t(', England', ' · 英格兰');
  $('#dimensions').textContent = s.size.join(' × ') + ' m';
  $('#elevation').textContent = s.altitude.map(n => n.toFixed(1)).join(' – ') + ' m';
  $('#coordinates').textContent = s.location[0].toFixed(4) + '° N, ' + Math.abs(s.location[1]).toFixed(4) + '° W';
  picker.selectedIndex = siteIndex;
  $('#site-summary').textContent = s.counts ? t(
    s.counts.building+' building footprints · '+s.counts.road+' road segments · '+s.counts.opening+' mapped openings',
    s.counts.building+' 处建筑轮廓 · '+s.counts.road+' 段道路 · '+s.counts.opening+' 处已标注开口') : '';
  farmViews();
}
function chooseSite(i) {
  siteIndex = (i + sites.length) % sites.length;
  describeSite();
  if (location.protocol!=='file:') {
    const url = new URL(location.href);
    url.searchParams.set('site', sites[siteIndex].id);
    history.replaceState(null, '', url);
  }
  showTerrain?.(sites[siteIndex]);
}
const atlasObserver = new IntersectionObserver(entries => {
  if (entries.some(entry => entry.isIntersecting)) {
    atlasObserver.disconnect();
    showTerrain = createViewer($('#terrain'));
    showTerrain(sites[siteIndex]);
  }
}, {rootMargin: '250px'});
atlasObserver.observe($('#terrain'));
picker.onchange = () => chooseSite(picker.selectedIndex);
$('#prev-site').onclick = () => chooseSite(siteIndex - 1);
$('#next-site').onclick = () => chooseSite(siteIndex + 1);

// The three recordings share frame numbers and an identical playback rate.
const movie = $('#movie');
const film = $('#film');
function camera(view, time, play) {
  for (const button of $$('.cameras button')) {
    button.setAttribute('aria-pressed', button.dataset.camera === view);
  }
  movie.dataset.view = view;
  movie.src = 'assets/mission/patrol-' + view + '.mp4';
  movie.preload = 'auto';
  movie.currentTime = time;
  if (play) movie.play().catch(() => {});
}
function watch(time) {
  $('#herd-film').pause();
  film.showModal();
  camera('chase', time, true);
}
for (const button of $$('.cameras button')) {
  button.onclick = () => {
    if (button.dataset.camera !== movie.dataset.view) {
      camera(button.dataset.camera, movie.currentTime, !movie.paused);
    }
  };
}
film.onclose = () => {
  movie.pause();
  movie.removeAttribute('src');
  movie.load();
};
$('#watch').onclick = () => {
  $('#livestock').scrollIntoView({block:'center'});
  $('#herd-film').play().catch(()=>{});
};
$('#play-mission').onclick = () => watch(0);
function chapterMenu() {
  $('#chapter-list').replaceChildren();
  for (const [time, en, cn] of chapters) {
    const button = document.createElement('button');
    button.innerHTML = '<small>00:' + pad(Math.floor(time)) + '</small>' + t(en, cn) + icon('play');
    button.onclick = () => watch(time);
    $('#chapter-list').append(button);
  }
}

// One image sheet per patrol and camera mode. Each row is a synchronised
// sample. Each marker stores centre x/y and diameter in %, then median depth (m).
const moments = [
  {seconds:14.4, animal:['Sheep','羊'], spring:[[73.05,36.11,16.41,6.8],[37.63,80.79,7.03,27.2]], summer:[[72.27,36.11,16.93,6.8],[37.24,80.09,7.29,27.2]]},
  {seconds:32.0, animal:['Cow','牛'], spring:[[51.56,38.89,21.88,7.9],[49.35,51.62,9.64,25.6]], summer:[[45.57,33.8,23.44,7.3],[48.83,52.31,9.64,25.6]]},
  {seconds:67.2, animal:['Cow','牛'], spring:[[54.69,37.96,16.67,5.8],[93.88,12.5,9.38,22.5]], summer:[[53.26,37.5,15.62,6.3],[93.1,11.81,9.11,22.5]]},
  {seconds:92.8, animal:['Sheep','羊'], spring:[[81.12,47.45,17.97,5.6],[22.4,50.93,7.29,26.8]], summer:[[50.26,50.23,11.2,7.7],[21.88,50,6.77,26.8]]}
];
let patrol = 'spring', viewMode = 'rgb', momentIndex = 1;
for (const button of $$('#pair-weather button')) {
  button.onclick = () => { patrol = button.dataset.run; showPair(); };
}
for (const button of $$('#pair-mode button')) {
  button.onclick = () => { viewMode = button.dataset.mode; showPair(); };
}
moments.forEach((moment, i) => {
  const button = document.createElement('button');
  button.innerHTML = '<span>' + moment.seconds.toFixed(1) + ' s</span><small></small>';
  button.onclick = () => { momentIndex = i; showPair(); };
  $('#pair-times').append(button);
});
function showPair() {
  const moment = moments[momentIndex];
  for (const button of $$('#pair-weather button')) {
    button.setAttribute('aria-pressed', button.dataset.run === patrol);
  }
  for (const button of $$('#pair-mode button')) {
    button.setAttribute('aria-pressed', button.dataset.mode === viewMode);
  }
  $$('#pair-times button').forEach((button, i) => {
    button.setAttribute('aria-pressed', i === momentIndex);
    button.querySelector('small').textContent = t(...moments[i].animal);
  });
  const sheet = 'assets/patrol/' + patrol + '-' + viewMode + '.webp';
  $$('.pair-views figure').forEach((figure, i) => {
    const [x, y, width, depth] = moment[patrol][i];
    const image = figure.querySelector('img');
    if (image.getAttribute('src') !== sheet) image.src = sheet;
    image.style.transform = 'translate(' + (-50 * i) + '%, ' + (-25 * momentIndex) + '%)';
    image.alt = [t(...moment.animal), moment.seconds.toFixed(1) + ' s',
      $('#pair-weather [aria-pressed=true]').textContent, $('#pair-mode [aria-pressed=true]').textContent].join(' · ');
    const ring = figure.querySelector('.focus-ring');
    ring.style.left = x + '%';
    ring.style.top = y + '%';
    ring.style.width = width + '%';
    figure.querySelector('.reading').textContent = depth.toFixed(1) + ' m';
    figure.querySelector('.legend').hidden = viewMode !== 'depth';
  });
  $('#pair-site').href = 'platform.html?lang=' + t('en','zh') + '&site=vistaplot12_bng';
}

const lightbox = $('#lightbox');
const visiblePictures = () => pictures.filter(p => category === 'all' || p[1] === category);
function showPicture(i) {
  const list = visiblePictures();
  pictureIndex = (i + list.length) % list.length;
  const [id, , en, cn, farm = 'Rothamsted'] = list[pictureIndex];
  $('#image-title').textContent = $('#full-image').alt = t(en, cn);
  $('#full-image').src = 'assets/gallery/' + id + '.webp';
  $('#image-label').textContent = farm + '  ·  ' + pad(pictureIndex + 1) + ' / ' + pad(list.length);
}
$('#prev-image').onclick = () => showPicture(pictureIndex - 1);
$('#next-image').onclick = () => showPicture(pictureIndex + 1);
lightbox.onkeydown = e => {
  if (e.key === 'ArrowLeft') showPicture(pictureIndex - 1);
  if (e.key === 'ArrowRight') showPicture(pictureIndex + 1);
};
for (const key of Object.keys(categories)) {
  const button = document.createElement('button');
  button.dataset.key = key;
  button.onclick = () => { category = key; renderGallery(); };
  $('#gallery .filters').append(button);
}
function renderGallery() {
  for (const button of $$('#gallery .filters button')) {
    button.textContent = t(...categories[button.dataset.key]);
    button.setAttribute('aria-pressed', category === button.dataset.key);
  }
  $('#pictures').replaceChildren();
  visiblePictures().forEach(([id, , en, cn], i) => {
    const button = document.createElement('button');
    button.className = 'photo';
    button.innerHTML = '<span><img loading="lazy" alt="" src="assets/gallery/' + id +
      '-small.webp">' + icon('expand') + '</span><b>' + t(en, cn) + '</b>';
    button.onclick = () => { showPicture(i); lightbox.showModal(); };
    $('#pictures').append(button);
  });
}
for (const button of $$('[data-open]')) {
  button.onclick = () => document.getElementById(button.dataset.open).showModal();
}
for (const dialog of $$('dialog')) {
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.addEventListener('click', e => {
    const r = dialog.getBoundingClientRect();
    if (e.target === dialog && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) dialog.close();
  });
}

function translate() {
  document.documentElement.lang = t('en','zh-CN');
  document.title = t('FarmVerse — Agricultural Robotics Simulation','FarmVerse — 农业机器人仿真平台');
  for (const el of $$('[data-zh]')) {
    el.dataset.en ??= el.textContent;
    el.textContent = t(el.dataset.en, el.dataset.zh);
  }
  for (const el of $$('[data-label]')) {
    el.dataset.originalLabel ??= el.getAttribute('aria-label');
    el.setAttribute('aria-label', t(el.dataset.originalLabel, el.dataset.label));
    if (el.tagName === 'BUTTON') el.title = el.getAttribute('aria-label');
  }
  $('#current-lang').textContent = t('EN', '中文');
  for (const button of $$('[data-lang]')) {
    button.setAttribute('aria-pressed', button.dataset.lang === t('en','zh'));
  }
  displayWeather();
  describeSite();
  chapterMenu();
  showPair();
  renderGallery();
  updateNav();
}
for (const button of $$('[data-lang]')) {
  button.onclick = () => {
    zh = button.dataset.lang === 'zh';
    translate();
    languageOpen(false);
    $('.lang-button').focus({preventScroll:true});
    const url = new URL(location.href);
    url.searchParams.set('lang',button.dataset.lang);
    if (url.protocol !== 'file:') history.replaceState(null, '', url);
  };
}
translate();
