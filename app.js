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
function describeSite() {
  const s = sites[siteIndex];
  $('#count').textContent = pad(siteIndex + 1) + ' / ' + sites.length;
  $('#site-name').textContent = s.name;
  $('#county').textContent = s.county + t(', England', ' · 英格兰');
  $('#dimensions').textContent = s.size.join(' × ') + ' m';
  $('#elevation').textContent = s.altitude.map(n => n.toFixed(1)).join(' – ') + ' m';
  $('#coordinates').textContent = s.location[0].toFixed(4) + '° N, ' + Math.abs(s.location[1]).toFixed(4) + '° W';
  picker.selectedIndex = siteIndex;
  for(const el of $$('.platform-link')) el.href='platform.html?lang='+(zh?'zh':'en')+'&site='+s.id;
}
function chooseSite(i) {
  siteIndex = (i + sites.length) % sites.length;
  describeSite();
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
$('#watch').onclick = $('#play-mission').onclick = () => watch(0);
function chapterMenu() {
  $('#chapter-list').replaceChildren();
  for (const [time, en, cn] of chapters) {
    const button = document.createElement('button');
    button.innerHTML = '<small>00:' + pad(Math.floor(time)) + '</small>' + t(en, cn) + icon('play');
    button.onclick = () => watch(time);
    $('#chapter-list').append(button);
  }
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
  $('.filters').append(button);
}
function renderGallery() {
  for (const button of $$('.filters button')) {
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
