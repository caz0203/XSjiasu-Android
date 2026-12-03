/* 资源页 · 整合 z7786/wenxi 与 XSjiasu(IPA)
 *
 * wenxi 侧：结构 —— 热门推荐 / 分类切换 / 搜索历史 / 骨架屏
 *          接口 —— /api/v1/resources/recommendations、/api/v1/resources/catalog
 * IPA   侧：数据源 —— yunso（聚合索引，HTML 片段）、squark（夸克索引，JSON）、
 *                    GitHub 仓库搜索
 */
(function (root) {
'use strict';

var UA_IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
var UA_PC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

/* wenxi 的热门推荐词（对应 LHTrending 的分类） */
var HOT_WORDS = [
  { w: '电影', i: '🎬' }, { w: '4K 电影', i: '🎬' },
  { w: '剧集', i: '📺' }, { w: 'Python 教程', i: '📘' },
  { w: 'Kindle 电子书', i: '📚' }, { w: 'Office 2021', i: '💼' },
  { w: 'Adobe 全家桶', i: '🎨' }, { w: '音乐', i: '🎵' },
  { w: '软件', i: '💻' }, { w: '素材', i: '🖼' },
  { w: '游戏', i: '🎮' }, { w: '资料', i: '📁' }
];

var CATS = [
  { id: 'all',    label: '全部' },
  { id: 'video',  label: '影视' },
  { id: 'book',   label: '书籍' },
  { id: 'music',  label: '音乐' },
  { id: 'soft',   label: '软件' },
  { id: 'study',  label: '学习' }
];

/* ---------- 链接归一 ---------- */

function platOf(url) {
  var low = String(url || '').toLowerCase();
  var map = [
    ['pan.quark.cn', 'quark', '夸克网盘'],
    ['drive.uc.cn', 'uc', 'UC 网盘'],
    ['alipan.com', 'aliyun', '阿里云盘'],
    ['aliyundrive.com', 'aliyun', '阿里云盘'],
    ['pan.baidu.com', 'baidu', '百度网盘'],
    ['cloud.189.cn', 'tianyi', '天翼云盘'],
    ['pan.xunlei.com', 'xunlei', '迅雷云盘'],
    ['yun.139.com', 'c139', '移动云盘'],
    ['123pan.com', 'pan123', '123 云盘'],
    ['lanzou', 'lanzou', '蓝奏云']
  ];
  for (var i = 0; i < map.length; i++) {
    if (low.indexOf(map[i][0]) >= 0) return { id: map[i][1], name: map[i][2] };
  }
  return { id: 'other', name: '其他' };
}

function cleanLink(url) {
  try {
    var u = String(url).replace(/[)\]】》」,。；]+$/, '');
    return u;
  } catch (e) { return String(url || ''); }
}

/* ---------- yunso（HTML 片段解析） ---------- */

function parseYunsoHtml(fragment) {
  var out = [];
  if (!fragment) return out;

  // 条目一般形如 <a href="..." ...>标题</a> ... 提取码
  var re = /<a[^>]+href="([^"]+)"[^>]*>([\s\S]{0,200}?)<\/a>/gi;
  var m;
  while ((m = re.exec(fragment))) {
    var href = m[1];
    if (!/^https?:\/\//.test(href)) continue;
    var p = platOf(href);
    if (p.id === 'other') continue;

    var title = String(m[2])
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .trim();
    if (!title || title.length < 2) continue;

    out.push({
      title: title.slice(0, 120),
      url: cleanLink(href),
      password: '',
      plat: p.id,
      platName: p.name,
      detail: '综合索引',
      source: 'yunso'
    });
    if (out.length >= 30) break;
  }

  // 提取码兜底
  if (out.length && fragment.indexOf('提取码') >= 0) {
    var codes = [], rm = /提取码[：:\s]*([A-Za-z0-9]{4})/g, mm;
    while ((mm = rm.exec(fragment))) codes.push(mm[1]);
    for (var i = 0; i < out.length && i < codes.length; i++) out[i].password = codes[i];
  }

  return out;
}

async function searchYunso(net, kw) {
  var url = 'https://www.yunso.net/api/Core/search2?requestID=&mode=90002&scope_content=0' +
    '&stype=&wd=' + encodeURIComponent(kw) + '&uk=&page=1&limit=30&screen_filetype=';
  var h = {
    'Accept': 'application/json, text/plain, */*',
    'Accept-Language': 'zh-CN,zh;q=0.9',
    'Cookie': 'PHPSESSID=' + Math.random().toString(36).slice(2, 12),
    'Origin': 'https://www.yunso.net',
    'Referer': 'https://www.yunso.net/index/user/s?wd=' + encodeURIComponent(kw),
    'User-Agent': UA_IOS,
    'X-Requested-With': 'XMLHttpRequest'
  };
  var r = await net.post(url, h, '');
  var j = null;
  try { j = JSON.parse(r.body || ''); } catch (e) { j = null; }
  if (!j) return { ok: false, items: [], error: '索引无响应（HTTP ' + r.code + '）' };
  if (Number(j.code) !== 0 || typeof j.data !== 'string') {
    return { ok: false, items: [], error: j.msg || '索引暂时没有响应' };
  }
  return { ok: true, items: parseYunsoHtml(j.data) };
}

/* ---------- squark（夸克索引 JSON） ---------- */

async function searchQuark(net, kw) {
  var url = 'https://squark.cc.cd/api/search?kw=' + encodeURIComponent(kw);
  var r = await net.get(url, { 'Accept': 'application/json', 'User-Agent': UA_IOS });
  var j = null;
  try { j = JSON.parse(r.body || ''); } catch (e) { j = null; }
  if (!j) return { ok: false, items: [], error: '夸克索引无数据（HTTP ' + r.code + '）' };
  if (!Array.isArray(j.data)) return { ok: false, items: [], error: j.message || '夸克索引暂无响应' };

  var out = [];
  j.data.forEach(function (d) {
    (d.links || []).forEach(function (l) {
      var u = l.url;
      if (!u) return;
      var p = platOf(u);
      out.push({
        title: String(l.name || d.title || '未命名').slice(0, 120),
        url: cleanLink(u),
        password: String(l.password || d.password || ''),
        plat: p.id, platName: p.name,
        detail: d.datetime || '',
        source: 'squark'
      });
    });
  });
  return { ok: true, items: out };
}

/* ---------- 合并去重 ---------- */

function mergeResults(lists) {
  var seen = {}, out = [];
  lists.forEach(function (arr) {
    (arr || []).forEach(function (it) {
      var k = (it.plat || '') + '|' + (it.url || '').replace(/[?#].*$/, '');
      if (seen[k]) return;
      seen[k] = 1;
      out.push(it);
    });
  });
  return out;
}

/* ---------- 对外 ---------- */

async function searchAll(net, kw) {
  var results = await Promise.all([
    searchYunso(net, kw).catch(function (e) { return { ok: false, items: [], error: String(e) }; }),
    searchQuark(net, kw).catch(function (e) { return { ok: false, items: [], error: String(e) }; })
  ]);
  var items = mergeResults(results.map(function (r) { return r.items; }));
  // 按平台分组排序
  var order = { quark: 0, aliyun: 1, uc: 2, pan123: 3, baidu: 4, tianyi: 5, xunlei: 6, c139: 7, lanzou: 8, other: 9 };
  items.sort(function (a, b) { return (order[a.plat] || 9) - (order[b.plat] || 9); });
  return {
    ok: true,
    items: items,
    errors: results.filter(function (r) { return !r.ok; }).map(function (r) { return r.error; })
  };
}

root.XSRes = {
  HOT_WORDS: HOT_WORDS,
  CATS: CATS,
  platOf: platOf,
  searchAll: searchAll,
  searchYunso: searchYunso,
  searchQuark: searchQuark,
  mergeResults: mergeResults
};

})(window);
