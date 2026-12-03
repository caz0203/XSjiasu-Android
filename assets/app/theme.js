/* 主题与外观 · 移植自 z7786/wenxi（文析助手 AsterLink）
 *   lib/domain/appearance.dart  AppPalette / GlassStyle / AppearanceColors
 *   lib/ui/appearance_page.dart 主题与外观页
 */
(function (root) {
'use strict';

var PALETTES = [
  { id: 'blue',   label: '经典蓝', light: '#0066d0', dark: '#78b8ff' },
  { id: 'mint',   label: '薄荷绿', light: '#087859', dark: '#68dcb5' },
  { id: 'violet', label: '柔紫',   light: '#7055bf', dark: '#c0acff' },
  { id: 'rose',   label: '樱花粉', light: '#af3c6b', dark: '#ffadc9' },
  { id: 'amber',  label: '暖橙',   light: '#a6510b', dark: '#ffc17d' }
];

var GLASS = [
  { id: 'clear',   label: '液态玻璃' },
  { id: 'frosted', label: '磨砂' },
  { id: 'solid',   label: '实色' }
];

var MODES = [
  { id: 'light',  label: '浅色' },
  { id: 'dark',   label: '深色' },
  { id: 'system', label: '跟随系统' }
];

var state = {
  palette: 'blue',
  glass: 'clear',
  mode: 'system'
};

function load() {
  try {
    var o = JSON.parse(localStorage.getItem('xs.theme') || '{}');
    if (o.palette) state.palette = o.palette;
    if (o.glass) state.glass = o.glass;
    if (o.mode) state.mode = o.mode;
  } catch (e) {}
}
function save() {
  try { localStorage.setItem('xs.theme', JSON.stringify(state)); } catch (e) {}
}

function sysDark() {
  try { return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches; }
  catch (e) { return false; }
}

function resolvedMode() {
  if (state.mode === 'system') return sysDark() ? 'dark' : 'light';
  return state.mode;
}

function apply() {
  var html = document.documentElement;
  html.setAttribute('data-palette', state.palette);
  html.setAttribute('data-glass', state.glass);
  html.setAttribute('data-mode', resolvedMode());

  // 同步状态栏色调（Android 侧通过 meta 感知不了，交给原生主题即可）
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    var palette = PALETTES.filter(function (p) { return p.id === state.palette; })[0] || PALETTES[0];
    var dark = resolvedMode() === 'dark';
    meta.setAttribute('content', dark ? '#17171b' : '#fefeff');
  }
}

function setPalette(id) { state.palette = id; save(); apply(); }
function setGlass(id) { state.glass = id; save(); apply(); }
function setMode(id) { state.mode = id; save(); apply(); }

function init() {
  load();
  apply();
  try {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    if (mq && mq.addEventListener) {
      mq.addEventListener('change', function () {
        if (state.mode === 'system') apply();
      });
    }
  } catch (e) {}
}

/* ---- 设置页片段 ---- */

function paletteSwatches() {
  return PALETTES.map(function (p) {
    var on = state.palette === p.id ? ' on' : '';
    var dark = resolvedMode() === 'dark';
    var color = dark ? p.dark : p.light;
    return '<div class="swatch' + on + '" data-pal="' + p.id + '" ' +
      'style="background:' + color + '" title="' + p.label + '"></div>';
  }).join('');
}

function glassSeg() {
  return '<div class="seg" id="glassSeg">' + GLASS.map(function (g) {
    return '<button data-glass="' + g.id + '"' +
      (state.glass === g.id ? ' class="on"' : '') + '>' + g.label + '</button>';
  }).join('') + '</div>';
}

function modeSeg() {
  return '<div class="seg" id="modeSeg">' + MODES.map(function (m) {
    return '<button data-mode="' + m.id + '"' +
      (state.mode === m.id ? ' class="on"' : '') + '>' + m.label + '</button>';
  }).join('') + '</div>';
}

function bindSheet(container) {
  container.querySelectorAll('.swatch[data-pal]').forEach(function (el) {
    el.addEventListener('click', function () {
      setPalette(el.getAttribute('data-pal'));
      container.querySelectorAll('.swatch').forEach(function (x) { x.classList.remove('on'); });
      el.classList.add('on');
    });
  });
  var gs = container.querySelector('#glassSeg');
  if (gs) gs.querySelectorAll('button').forEach(function (b) {
    b.addEventListener('click', function () {
      setGlass(b.getAttribute('data-glass'));
      gs.querySelectorAll('button').forEach(function (x) { x.classList.remove('on'); });
      b.classList.add('on');
    });
  });
  var ms = container.querySelector('#modeSeg');
  if (ms) ms.querySelectorAll('button').forEach(function (b) {
    b.addEventListener('click', function () {
      setMode(b.getAttribute('data-mode'));
      ms.querySelectorAll('button').forEach(function (x) { x.classList.remove('on'); });
      b.classList.add('on');
    });
  });
}

root.XSTheme = {
  PALETTES: PALETTES,
  GLASS: GLASS,
  MODES: MODES,
  state: state,
  init: init,
  apply: apply,
  setPalette: setPalette,
  setGlass: setGlass,
  setMode: setMode,
  paletteSwatches: paletteSwatches,
  glassSeg: glassSeg,
  modeSeg: modeSeg,
  bindSheet: bindSheet
};

})(window);
