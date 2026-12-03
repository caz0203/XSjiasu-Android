(function (root) {
'use strict';

function esc(s){
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

var resTab = 'netdisk';
var history = [];

function loadHistory() {
  try { history = JSON.parse(localStorage.getItem('xs.res.history') || '[]'); } catch (e) { history = []; }
}
function pushHistory(kw) {
  kw = String(kw || '').trim();
  if (!kw) return;
  history = [kw].concat(history.filter(function (x) { return x !== kw; })).slice(0, 8);
  try { localStorage.setItem('xs.res.history', JSON.stringify(history)); } catch (e) {}
}
function clearHistory() {
  history = [];
  try { localStorage.removeItem('xs.res.history'); } catch (e) {}
}

/* 热门推荐卡（wenxi: 热门推荐 + 换一批） */
function renderHot(box) {
  if (!box || !window.XSRes) return;
  var words = XSRes.HOT_WORDS;
  var offset = renderHot._off || 0;
  var pick = [];
  for (var i = 0; i < 8; i++) pick.push(words[(offset + i) % words.length]);

  var cells = pick.map(function (w) {
    return '<button class="chip" data-hot="' + esc(w.w) + '">' +
      w.i + ' ' + esc(w.w) + '</button>';
  }).join('');

  box.innerHTML =
    '<div style="display:flex;align-items:center;justify-content:space-between;margin:16px 4px 10px">' +
      '<div style="font-size:13px;font-weight:700;color:var(--muted)">热门推荐</div>' +
      '<button class="text-btn" id="btnHotMore" style="font-size:12.5px">换一批</button>' +
    '</div>' +
    '<div class="quick" id="hotChips">' + cells + '</div>';

  var more = box.querySelector('#btnHotMore');
  if (more) more.addEventListener('click', function () {
    renderHot._off = (offset + 8) % words.length;
    renderHot(box);
    bindHot(box);
  });
  bindHot(box);
}

function bindHot(box) {
  box.querySelectorAll('[data-hot]').forEach(function (b) {
    b.addEventListener('click', function () {
      var kw = b.getAttribute('data-hot');
      var si = document.querySelector('#searchInput');
      if (si) si.value = kw;
      window.XSResUI.runSearch(kw);
    });
  });
}

/* 搜索历史 */
function renderHistory(box) {
  if (!box) return;
  if (!history.length) { box.innerHTML = ''; return; }
  box.innerHTML =
    '<div style="display:flex;align-items:center;justify-content:space-between;margin:16px 4px 10px">' +
      '<div style="font-size:13px;font-weight:700;color:var(--muted)">搜索历史</div>' +
      '<button class="text-btn" id="btnHistClear" style="font-size:12.5px">清空</button>' +
    '</div>' +
    '<div class="quick">' + history.map(function (h) {
      return '<button class="chip" data-hist="' + esc(h) + '">' + esc(h) + '</button>';
    }).join('') + '</div>';

  var c = box.querySelector('#btnHistClear');
  if (c) c.addEventListener('click', function () {
    clearHistory();
    renderHistory(box);
  });
  box.querySelectorAll('[data-hist]').forEach(function (b) {
    b.addEventListener('click', function () {
      var kw = b.getAttribute('data-hist');
      var si = document.querySelector('#searchInput');
      if (si) si.value = kw;
      window.XSResUI.runSearch(kw);
    });
  });
}

/* 结果渲染 */
function platIcon(id) {
  var map = {
    quark: 'quark.png', uc: 'uc.png', aliyun: 'ali.png', pan123: '123.webp',
    baidu: 'baidu.png', tianyi: 'tianyi.png', xunlei: 'xunlei.png',
    c139: 'yidong.png', lanzou: 'lanzous.png'
  };
  var f = map[id];
  if (!f) return '<div class="row-icon emoji">🔗</div>';
  return '<div class="row-icon"><img src="icons/' + f + '" alt=""></div>';
}

function renderResults(box, data) {
  if (!box) return;

  if (!data.items.length) {
    var extra = data.errors && data.errors.length
      ? data.errors.join('；')
      : '试试换个关键词';
    box.innerHTML =
      '<div class="list-card" style="margin-top:12px"><div class="empty-state">' +
      '<div class="empty-icon">🔍</div>' +
      '<div class="empty-text">没有找到资源</div>' +
      '<div class="empty-sub">' + esc(extra) + '</div>' +
      '</div></div>';
    return;
  }

  var rows = data.items.map(function (it, i) {
    var sub = it.platName + (it.password ? ' · 提取码 ' + it.password : '');
    if (it.detail) sub += ' · ' + it.detail;
    return '<div class="row" data-res="' + i + '">' +
      platIcon(it.plat) +
      '<div class="row-meta"><div class="row-title">' + esc(it.title) + '</div>' +
      '<div class="row-sub">' + esc(sub) + '</div></div>' +
      '<button class="row-action" data-open="' + i + '">打开</button></div>';
  }).join('');

  box.innerHTML =
    '<div class="section-title">找到 ' + data.items.length + ' 条</div>' +
    '<div class="list-card">' + rows + '</div>';

  box.querySelectorAll('[data-open]').forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      var it = data.items[Number(b.getAttribute('data-open'))];
      if (!it) return;
      openResource(it);
    });
  });
  box.querySelectorAll('.row[data-res]').forEach(function (el) {
    el.addEventListener('click', function () {
      var it = data.items[Number(el.getAttribute('data-res'))];
      if (!it) return;
      openResource(it);
    });
  });
}

function openResource(it) {
  var url = it.url;
  if (it.password && url.indexOf('pwd=') < 0) {
    url += (url.indexOf('?') >= 0 ? '&' : '?') + 'pwd=' + it.password;
  }
  var li = document.querySelector('#linkInput');
  if (li) {
    li.value = url + (it.password ? ' 提取码 ' + it.password : '');
    var bc = document.querySelector('#btnClear');
    if (bc) bc.hidden = false;
  }
  if (window.XSResUI && window.XSResUI.goParse) window.XSResUI.goParse();
}

/* 主搜索 */
async function runSearch(kw) {
  var box = document.querySelector('#searchResult');
  if (!box || !window.XSRes) return;

  kw = String(kw || '').trim();
  if (!kw) { toastSafe('输入关键词'); return; }

  // 粘贴的是链接：直接去解析
  var pu = /https?:\/\/[^\s]+/.exec(kw);
  if (pu) {
    var li = document.querySelector('#linkInput');
    if (li) li.value = kw;
    if (window.XSResUI && window.XSResUI.goParse) window.XSResUI.goParse();
    return;
  }

  pushHistory(kw);
  var hb = document.querySelector('#resHistory');
  renderHistory(hb);

  // 骨架
  var sk = '<div class="list-card">';
  for (var i = 0; i < 4; i++) {
    sk += '<div class="sk"><div class="a"></div><div class="b"><i></i><i></i></div></div>';
  }
  box.innerHTML = sk + '</div>';

  if (resTab === 'github') {
    if (window.XSResUI && window.XSResUI.githubSearch) {
      window.XSResUI.githubSearch(kw);
    }
    return;
  }

  try {
    var r = await XSRes.searchAll(netAdapter(), kw);
    renderResults(box, r);
  } catch (e) {
    box.innerHTML = '<div class="err-box">搜索失败：' + esc(String((e && e.message) || e)) + '</div>';
  }
}

/* 复用 app.js 的 request 通道 */
function netAdapter() {
  var req = window.__xsRequest;
  return {
    get: async function (url, headers, timeoutSec) {
      var r = await req('GET', url, headers, null, timeoutSec || 25);
      return { code: r.code, body: r.body || '', headers: r.headers || {} };
    },
    post: async function (url, headers, body, timeoutSec) {
      var r = await req('POST', url, headers || {}, body || '', timeoutSec || 25);
      return { code: r.code, body: r.body || '', headers: r.headers || {} };
    }
  };
}

function toastSafe(msg) {
  if (window.__xsToast) window.__xsToast(msg);
}

var __UI = {
  init: function () {
    loadHistory();
    var hb = document.querySelector('#resHistory');
    renderHistory(hb);
    var hot = document.querySelector('#resHot');
    renderHot(hot);

    document.querySelectorAll('[data-res-tab]').forEach(function (b) {
      b.addEventListener('click', function () {
        document.querySelectorAll('[data-res-tab]').forEach(function (x) { x.classList.remove('active'); });
        b.classList.add('active');
        resTab = b.getAttribute('data-res-tab');
        if (resTab === 'github') {
          if (window.XSResUI.navToGh) window.XSResUI.navToGh();
        }
      });
    });
  },
  runSearch: runSearch,
  openResource: openResource,
  getTab: function () { return resTab; }
};
root.XSResUI = __UI;

})(window);
