/* app.js */
/* 文件下载助手 · Android
 * 界面与交互对齐 z7786/wenxi（文析助手 AsterLink）
 * 作者：小帅 · 57844458@qq.com
 */
(function () {
'use strict';

/* ===================== 常量 ===================== */

var UA_PC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
var UA_MB = 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36';
var UA_IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';

var MAX_PAGES = 100;
var MAX_ITEMS = 20000;

var PLATFORMS = [
  { id:'quark',  name:'夸克网盘', icon:'quark.png',  hosts:['quark.cn'], share:true },
  { id:'uc',     name:'UC 网盘',  icon:'uc.png',     hosts:['drive.uc.cn','pan.uc.cn','m.uc.cn'], share:true },
  { id:'aliyun', name:'阿里云盘', icon:'ali.png',    hosts:['alipan.com','aliyundrive.com'], share:true },
  { id:'pan123', name:'123 云盘', icon:'123.webp',   hosts:['123pan.com','123684.com','123865.com','123912.com','123592.com','123pan.cn'], share:true },
  { id:'baidu',  name:'百度网盘', icon:'baidu.png',  hosts:['pan.baidu.com','yun.baidu.com'], share:true },
  { id:'tianyi', name:'天翼云盘', icon:'tianyi.png', hosts:['cloud.189.cn'], share:true },
  { id:'xunlei', name:'迅雷云盘', icon:'xunlei.png', hosts:['pan.xunlei.com'], share:true },
  { id:'c139',   name:'移动云盘', icon:'yidong.png', hosts:['yun.139.com','caiyun.139.com'], share:true },
  { id:'github', name:'GitHub',   icon:'github.png', hosts:['github.com','gist.github.com'], share:false },
  { id:'short',  name:'短视频',   icon:'pikpak.png', hosts:['douyin.com','iesdouyin.com','kuaishou.com','chenzhongtech.com','xiaohongshu.com','xhslink.com','bilibili.com','b23.tv','weibo.com','weibo.cn','ixigua.com','pearvideo.com'], share:false },
  { id:'magnet', name:'磁力 / BT', icon:'feijipan.png', hosts:[], share:false },
  { id:'direct', name:'直链',     icon:'guangya.png', hosts:[], share:false }
];

/* ===================== 工具 ===================== */

function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}
function enc(s) { return encodeURIComponent(String(s == null ? '' : s)); }

function human(n) {
  n = Number(n) || 0;
  if (n <= 0) return '';
  var u = ['B','KB','MB','GB','TB'], i = 0;
  while (n >= 1024 && i < u.length - 1) { n /= 1024; i++; }
  return (i === 0 ? n : n.toFixed(n >= 100 ? 0 : 1)) + ' ' + u[i];
}
function mmdd(ts) {
  var v = Number(ts) || 0;
  if (!v) return '';
  if (v > 1e12) v /= 1000;
  var d = new Date(v * 1000);
  if (isNaN(d.getTime())) return '';
  var p = function (x) { return x < 10 ? '0' + x : '' + x; };
  return p(d.getMonth()+1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
}
function firstMatch(re, s, g) {
  try { var m = new RegExp(re).exec(String(s || '')); return m ? (m[g||1] || '') : ''; } catch (e) { return ''; }
}
function qs(url, key) {
  try { var m = new RegExp('[?&#]' + key + '=([^&#]*)').exec(url); return m ? decodeURIComponent(m[1]) : ''; }
  catch (e) { return ''; }
}
function platById(id) {
  for (var i=0;i<PLATFORMS.length;i++) if (PLATFORMS[i].id===id) return PLATFORMS[i];
  return null;
}

/* ===================== Toast ===================== */

var toastEl = null, toastTimer = null;
function toast(msg) {
  if (!toastEl) toastEl = $('#toast');
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function(){ toastEl.classList.remove('on'); }, 1900);
}

/* ===================== Native 桥 ===================== */

var XS = null;
try { XS = window.XS || null; } catch (e) { XS = null; }
var hasNative = !!(XS && XS.net);

var netSeq = 0;
var netPending = {};

window.XS_NET = function (id, res) {
  var cb = netPending[id];
  if (!cb) return;
  delete netPending[id];
  try { cb(res || {}); } catch (e) {}
};

function nativeNet(method, url, headers, body, timeoutSec) {
  return new Promise(function (resolve) {
    if (!hasNative) { resolve({ code:-1, error:'no bridge' }); return; }
    var id = 'n' + (++netSeq) + '_' + Date.now().toString(36);
    var done = false;
    var finish = function (v) { if (done) return; done = true; delete netPending[id]; resolve(v); };
    netPending[id] = finish;
    try {
      XS.net(id, method || 'GET', url, JSON.stringify(headers || {}),
        body == null ? '' : String(body), timeoutSec || 25);
    } catch (e) { finish({ code:-1, error:String(e) }); return; }
    setTimeout(function(){ finish({ code:-1, error:'timeout' }); }, ((timeoutSec||25)+10)*1000);
  });
}

async function fetchNet(method, url, headers, body, timeoutSec) {
  var ctl = new AbortController();
  var t = setTimeout(function(){ ctl.abort(); }, (timeoutSec||25)*1000);
  try {
    var opt = { method: method||'GET', headers: headers||{}, signal: ctl.signal };
    if (body != null && String(body).length) opt.body = body;
    var r = await fetch(url, opt);
    var text = await r.text();
    var h = {};
    r.headers.forEach(function(v,k){ h[k]=v; });
    return { code:r.status, body:text, headers:h, url:r.url };
  } catch (e) {
    return { code:-1, error:String(e) };
  } finally { clearTimeout(t); }
}

function request(method, url, headers, body, timeoutSec) {
  return hasNative ? nativeNet(method, url, headers, body, timeoutSec)
                   : fetchNet(method, url, headers, body, timeoutSec);
}
function jsonOf(r) {
  if (!r || !r.body) return null;
  try { return JSON.parse(r.body); } catch (e) { return null; }
}
async function GET(url, headers) {
  var r = await request('GET', url, headers, null, 25);
  return { raw:r, json:jsonOf(r) };
}
async function POST(url, headers, body) {
  var r = await request('POST', url, headers, JSON.stringify(body||{}), 25);
  return { raw:r, json:jsonOf(r) };
}
function H(extra) {
  var h = { 'User-Agent':UA_PC, 'Accept':'application/json, text/plain, */*' };
  if (extra) for (var k in extra) h[k] = extra[k];
  return h;
}

/* ===================== 链接识别 ===================== */

function detectPlatform(input) {
  var low = String(input||'').toLowerCase();
  if (low.indexOf('magnet:') === 0 || low.indexOf('ed2k://') === 0) return 'magnet';
  if (/\.torrent(\?|$)/.test(low)) return 'magnet';
  for (var i=0;i<PLATFORMS.length;i++) {
    var p = PLATFORMS[i];
    for (var j=0;j<p.hosts.length;j++) if (low.indexOf(p.hosts[j]) >= 0) return p.id;
  }
  return 'direct';
}
function pickPasscode(text) {
  var v = qs(text,'pwd') || qs(text,'password') || qs(text,'passcode') || qs(text,'code');
  if (!v) v = firstMatch('[#&](?:pwd|password|passcode)=([A-Za-z0-9]+)', text);
  if (!v) v = firstMatch('(?:提取码|访问码|密码|口令)\\s*(?:为|是)?\\s*[:：=]?\\s*[【\\[(（]?\\s*([A-Za-z0-9]{1,12})', text);
  if (!v) v = firstMatch('[（(]\\s*([A-Za-z0-9]{4})\\s*[)）]\\s*$', text);
  return v || '';
}
function pickUrl(text) {
  var s = String(text||'');
  var m = s.match(/https?:\/\/[^\s<>"'，。；！、【】《》「」“”‘’]+/i);
  if (m) return m[0].replace(/[)\]】》」,，。；;]+$/, '');
  m = s.match(/magnet:\?xt=urn:btih:[A-Za-z0-9]+[^\s<>]*/i);
  if (m) return m[0];
  m = s.match(/ed2k:\/\/[^\s<>]+/i);
  if (m) return m[0];
  m = s.match(/(?:^|\s)((?:pan\.quark\.cn|pan\.baidu\.com|www\.alipan\.com|alipan\.com|pan\.xunlei\.com|cloud\.189\.cn|yun\.139\.com|www\.123pan\.com|123pan\.com|drive\.uc\.cn)\/\S+)/i);
  if (m) return 'https://' + m[1];
  return '';
}

/* ===================== 夸克 / UC ===================== */

function quarkCfg(isUC) {
  return isUC
    ? { host:'https://pc-api.uc.cn', ref:'https://drive.uc.cn/', origin:'https://drive.uc.cn', q:'?pr=UCBrowser&fr=pc&uc_param_str=' }
    : { host:'https://drive-pc.quark.cn', ref:'https://pan.quark.cn/', origin:'https://pan.quark.cn', q:'?pr=ucpro&fr=pc&uc_param_str=' };
}
async function quarkOpen(url, passcode, isUC) {
  var cfg = quarkCfg(isUC);
  var pwdId = firstMatch('\\/s\\/([A-Za-z0-9_-]+)', url);
  if (!pwdId) return { ok:false, error:'未识别到分享 ID' };
  var head = H({ Referer:cfg.ref, Origin:cfg.origin, 'Content-Type':'application/json' });
  var r1 = await POST(cfg.host + '/1/clouddrive/share/sharepage/token' + cfg.q, head,
    { pwd_id:pwdId, passcode:passcode||'' });
  var j1 = r1.json;
  if (!j1) return { ok:false, error:'分享信息获取失败（HTTP ' + r1.raw.code + '）' };
  if (Number(j1.code) !== 0) {
    var msg = j1.message || ('错误码 ' + j1.code);
    if (/passcode/i.test(String(msg)) || Number(j1.code) === 41008) msg = '提取码错误';
    return { ok:false, error:msg };
  }
  var d = j1.data || {};
  if (!d.stoken) return { ok:false, error:'未取得 stoken' };
  return { ok:true, session:{
    kind: isUC ? 'uc' : 'quark',
    platform: isUC ? 'UC 网盘' : '夸克网盘',
    title: d.title || (isUC ? 'UC 网盘分享' : '夸克网盘分享'),
    pwdId:pwdId, stoken:d.stoken, passcode:passcode||'',
    rootId:'0', stack:[{ id:'0', name:'根目录' }]
  }};
}
async function quarkList(sess, folderId) {
  var isUC = sess.kind === 'uc';
  var cfg = quarkCfg(isUC);
  var head = H({ Referer:cfg.ref, Origin:cfg.origin });
  var out = [], page = 1, fid = folderId || '0', guard = 0;
  while (guard++ < MAX_PAGES && out.length < MAX_ITEMS) {
    var url = cfg.host + '/1/clouddrive/share/sharepage/detail' + cfg.q +
      '&pwd_id=' + enc(sess.pwdId) + '&stoken=' + enc(sess.stoken) +
      '&pdir_fid=' + enc(fid) + '&force=0&_page=' + page + '&_size=100' +
      '&_fetch_banner=0&_fetch_share=0&_fetch_total=1' +
      '&_sort=file_type:asc,file_name:asc';
    var r = await GET(url, head);
    var j = r.json;
    if (!j) return { ok:false, error:'目录请求失败（HTTP ' + r.raw.code + '）' };
    if (Number(j.code) !== 0) return { ok:false, error:j.message || ('错误码 ' + j.code) };
    var d = j.data || {}, list = d.list || [];
    for (var i=0;i<list.length;i++) {
      var f = list[i];
      out.push({ id:String(f.fid||''), name:String(f.file_name||''),
        folder:!!Number(f.dir), size:Number(f.size)||0, time:mmdd(f.updated_at),
        token:f.share_fid_token || f.fid_token || '', raw:f });
    }
    var total = Number((d.metadata||{})._total) || 0;
    if (!list.length) break;
    if (total > 0 ? out.length >= total : list.length < 100) break;
    page++;
  }
  return { ok:true, items:out };
}
async function quarkDownload(sess, item) {
  var isUC = sess.kind === 'uc';
  var cfg = quarkCfg(isUC);
  var head = H({ Referer:cfg.ref, Origin:cfg.origin, 'Content-Type':'application/json' });
  var r = await POST(cfg.host + '/1/clouddrive/share/sharepage/download' + cfg.q, head,
    { fids:[item.id], fids_token:[item.token], pwd_id:sess.pwdId, stoken:sess.stoken });
  var arr = r.json && r.json.data;
  if (Array.isArray(arr) && arr.length && arr[0].download_url) {
    return { ok:true, url:arr[0].download_url, headers:{ Referer:cfg.ref, 'User-Agent':UA_PC } };
  }
  return { ok:false, error:((r.json && r.json.message) || '匿名直链不可用') +
    '｜该平台已关闭免登录直链，请复制分享到客户端下载。' };
}

/* ===================== 阿里云盘 ===================== */

function aliHead(sess) {
  var h = H({ Referer:'https://www.alipan.com/', Origin:'https://www.alipan.com',
    'Content-Type':'application/json',
    'x-canary':'client=Android,app=adrive,version=v6.0.0' });
  if (sess && sess.shareToken) h['x-share-token'] = sess.shareToken;
  return h;
}
async function aliyunOpen(url) {
  var sid = firstMatch('/s/([0-9a-zA-Z]+)', url);
  if (!sid) return { ok:false, error:'未识别到阿里云盘分享 ID' };
  var sub = firstMatch('/folder/([0-9a-zA-Z]+)', url);
  var r = await POST('https://api.alipan.com/adrive/v3/share_link/get_share_by_anonymous', aliHead(null), { share_id:sid });
  var j = r.json;
  if (!j) return { ok:false, error:'阿里云盘接口失败（HTTP ' + r.raw.code + '）' };
  if (j.code) return { ok:false, error:j.message || j.code };
  var token = j.share_token || '', fileId = j.file_id || '', isFile = !!j.is_file;
  if (!token) return { ok:false, error:'分享已失效或需要提取码' };
  var root = isFile ? fileId : (sub || fileId || 'root');
  return { ok:true, session:{
    kind:'aliyun', platform:'阿里云盘',
    title:j.share_name || j.file_name || '阿里云盘分享',
    shareId:sid, shareToken:token, singleFile:isFile, singleFileId:fileId,
    rootId:root, stack:[{ id:root, name:'根目录' }]
  }};
}
async function aliyunList(sess, folderId) {
  var out = [], marker = '', guard = 0;
  var fid = folderId || sess.rootId || 'root';
  while (guard++ < MAX_PAGES && out.length < MAX_ITEMS) {
    var body = { share_id:sess.shareId, parent_file_id:fid, limit:200,
      order_by:'name', order_direction:'ASC',
      image_thumbnail_process:'image/resize,w_320/format,jpeg',
      video_thumbnail_process:'video/snapshot,t_1000,f_jpg,ar_auto,w_320' };
    if (marker) body.marker = marker;
    var r = await POST('https://api.alipan.com/adrive/v2/file/list', aliHead(sess), body);
    var j = r.json;
    if (!j) return { ok:false, error:'目录请求失败（HTTP ' + r.raw.code + '）' };
    if (j.code) {
      var m = j.message || j.code;
      if (/ShareLink|expired/i.test(String(m))) m = '分享已过期，请重新获取链接';
      return { ok:false, error:m };
    }
    var items = j.items || [];
    for (var i=0;i<items.length;i++) {
      var f = items[i];
      out.push({ id:String(f.file_id||''), name:String(f.name||''),
        folder:String(f.type)==='folder', size:Number(f.size)||0,
        time:mmdd(f.updated_at), raw:f });
    }
    marker = j.next_marker || '';
    if (!marker || !items.length) break;
  }
  return { ok:true, items:out };
}
async function aliyunDownload(sess, item) {
  var r = await POST('https://api.alipan.com/adrive/v2/file/get_download_url', aliHead(sess),
    { share_id:sess.shareId, file_id:item.id, expire_sec:14400 });
  var j = r.json;
  if (!j) return { ok:false, error:'取直链失败（HTTP ' + r.raw.code + '）' };
  if (j.code) return { ok:false, error:j.message || '取直链失败' };
  if (!j.url) return { ok:false, error:'直链为空，分享方可能限制下载' };
  return { ok:true, url:j.url, headers:{ Referer:'https://www.alipan.com/', 'User-Agent':UA_PC } };
}

/* ===================== 123 云盘 ===================== */

var TBL123 = 'adefghlmyijnopkqrstubcvwsz';
function strToBytes(s) {
  var out = [];
  for (var i=0;i<s.length;i++) {
    var c = s.charCodeAt(i);
    if (c < 0x80) out.push(c);
    else if (c < 0x800) { out.push(0xC0|(c>>6), 0x80|(c&63)); }
    else { out.push(0xE0|(c>>12), 0x80|((c>>6)&63), 0x80|(c&63)); }
  }
  return out;
}
function crc32(bytes) {
  var t = crc32._t;
  if (!t) {
    t = [];
    for (var i=0;i<256;i++) {
      var c = i;
      for (var k=0;k<8;k++) c = (c & 1) ? (0xEDB88320 ^ (c>>>1)) : (c>>>1);
      t[i] = c >>> 0;
    }
    crc32._t = t;
  }
  var crc = 0xFFFFFFFF;
  for (var n=0;n<bytes.length;n++) crc = (t[(crc ^ bytes[n]) & 0xFF] ^ (crc>>>8)) >>> 0;
  return (crc ^ 0xFFFFFFFF) >>> 0;
}
function sign123(path) {
  var now = new Date(Date.now() + 8*3600*1000);
  var p = function(x){ return x<10?'0'+x:''+x; };
  var stamp = '' + now.getUTCFullYear() + p(now.getUTCMonth()+1) + p(now.getUTCDate()) + p(now.getUTCHours()) + p(now.getUTCMinutes());
  var mapped = [];
  for (var i=0;i<stamp.length;i++) {
    var d = Math.max(0, Math.min(25, stamp.charCodeAt(i)-48));
    mapped.push(TBL123.charCodeAt(d) & 0xFF);
  }
  var timeSign = crc32(mapped);
  var ts = Math.floor(Date.now()/1000);
  var rand = Math.floor(1000000 + Math.random()*9000000);
  var dataSign = crc32(strToBytes(ts + '|' + rand + '|' + path + '|web|3|' + timeSign));
  return timeSign + '=' + ts + '-' + rand + '-' + dataSign;
}
function head123() {
  return { platform:'web', 'app-version':'3',
    origin:'https://yun.123pan.com', referer:'https://yun.123pan.com/',
    'User-Agent':UA_PC, Accept:'application/json, text/plain, */*' };
}
async function pan123Open(url, passcode) {
  var key = firstMatch('/s/([A-Za-z0-9_-]+)', url) || firstMatch('/share/([A-Za-z0-9_-]+)', url);
  if (!key) return { ok:false, error:'未识别到 123 云盘分享 ID' };
  var sess = { kind:'pan123', platform:'123 云盘', title:'123 云盘分享',
    shareKey:key, passcode:passcode||'', rootId:'0', stack:[{ id:'0', name:'根目录' }] };
  var probe = await pan123List(sess, '0');
  if (!probe.ok) return { ok:false, error:probe.error };
  return { ok:true, session:sess };
}
async function pan123List(sess, folderId) {
  var out = [], page = 1, fid = folderId || '0', guard = 0;
  while (guard++ < MAX_PAGES && out.length < MAX_ITEMS) {
    var url = 'https://yun.123pan.com/b/api/share/get?limit=100&next=0' +
      '&orderBy=file_id&orderDirection=desc&parentFileId=' + enc(fid) +
      '&Page=' + page + '&shareKey=' + enc(sess.shareKey) +
      '&SharePwd=' + enc(sess.passcode) + '&' + sign123('/b/api/share/get');
    var r = await GET(url, head123());
    var j = r.json;
    if (!j) return { ok:false, error:'目录请求失败（HTTP ' + r.raw.code + '）' };
    var code = Number(j.code);
    if (code !== 0 && code !== 200) {
      return { ok:false, error:j.message || (code === 401 ? '分享密码错误或已失效' : ('错误 ' + code)) };
    }
    var d = j.data || {}, list = d.InfoList || [];
    for (var i=0;i<list.length;i++) {
      var f = list[i];
      out.push({ id:String(f.FileId), name:String(f.FileName||''),
        folder:Number(f.Type)===1, size:Number(f.Size)||0,
        time:mmdd(f.UpdateAt), raw:f });
    }
    var next = Number(d.Next) || 0;
    if (!(next > page) || !list.length) break;
    page = next;
  }
  return { ok:true, items:out };
}
async function pan123Download(sess, item) {
  var r = await POST('https://yun.123pan.com/b/api/share/download/info?' + sign123('/b/api/share/download/info'),
    head123(), { shareKey:sess.shareKey, SharePwd:sess.passcode,
      etag:String(item.raw.Etag||''), fileId:Number(item.id),
      s3keyFlag:String(item.raw.S3KeyFlag||''), size:item.size });
  var j = r.json;
  if (!j) return { ok:false, error:'取直链失败（HTTP ' + r.raw.code + '）' };
  var code = Number(j.code);
  if (code !== 0 && code !== 200) return { ok:false, error:j.message || '取直链失败' };
  var dl = (j.data||{}).DownloadURL || '';
  if (!dl) return { ok:false, error:'直链为空' };
  var params = qs(dl, 'params');
  if (params) { try { var dec = atob(params); if (dec && dec.slice(0,4)==='http') dl = dec; } catch(e){} }
  return { ok:true, url:dl, headers:{ Referer:'https://yun.123pan.com/', 'User-Agent':UA_PC } };
}

/* ===================== 百度网盘 ===================== */

async function baiduOpen(url, passcode) {
  var short = firstMatch('/s/([A-Za-z0-9_-]+)', url);
  if (!short) return { ok:false, error:'未识别到百度网盘分享 ID' };
  var r = await GET('https://pan.baidu.com/api/shorturlinit?shorturl=' + enc(short) + '&web=1',
    H({ Referer:'https://pan.baidu.com/' }));
  var j = r.json;
  if (!j) return { ok:false, error:'分享初始化失败（HTTP ' + r.raw.code + '），百度需登录 Cookie' };
  if (Number(j.errno) !== 0) {
    return { ok:false, error:Number(j.errno) === -9 ? '提取码错误或分享已失效' : '初始化失败（需要登录态）' };
  }
  return { ok:true, session:{
    kind:'baidu', platform:'百度网盘', title:j.title || '百度网盘分享',
    shortURL:short, shareid:j.shareid, uk:j.uk, sekey:j.sekey || '',
    passcode:passcode||'', rootId:'/', stack:[{ id:'/', name:'根目录' }]
  }};
}
async function baiduList(sess, folderId) {
  var out = [], page = 1, dir = folderId || '/', guard = 0;
  var head = H({ Referer:'https://pan.baidu.com/' });
  while (guard++ < MAX_PAGES && out.length < MAX_ITEMS) {
    var url = 'https://pan.baidu.com/share/list?uk=' + enc(sess.uk) +
      '&shareid=' + enc(sess.shareid) + '&order=other&desc=1&showempty=0&web=1' +
      '&page=' + page + '&num=100&dir=' + enc(dir) +
      '&t=' + Math.floor(Date.now()/1000) + '&channel=chunlei&app_id=250528';
    var r = await GET(url, head);
    var j = r.json;
    if (!j) return { ok:false, error:'目录请求失败（HTTP ' + r.raw.code + '）' };
    if (Number(j.errno) !== 0) {
      return { ok:false, error:Number(j.errno) === -9 ? '提取码错误' : '列表失败（登录态失效或需会员）' };
    }
    var list = j.list || [];
    for (var i=0;i<list.length;i++) {
      var f = list[i];
      out.push({ id:String(f.path||''), name:String(f.server_filename||''),
        folder:Number(f.isdir)===1, size:Number(f.size)||0,
        time:mmdd(f.server_mtime), raw:f });
    }
    if (list.length < 100) break;
    page++;
  }
  return { ok:true, items:out };
}
async function baiduDownload(sess, item) {
  var r = await GET('https://pan.baidu.com/api/filemetas?target=' + enc(JSON.stringify([item.id])) +
    '&dlink=1&web=5&app_id=250528', H({ Referer:'https://pan.baidu.com/' }));
  var info = r.json && r.json.info;
  var dlink = (Array.isArray(info) && info.length) ? (info[0].dlink || '') : '';
  if (!dlink) return { ok:false, error:'没有返回直链：可能需要会员，或分享方限制下载' };
  return { ok:true, url:dlink, headers:{ Referer:'https://pan.baidu.com/', 'User-Agent':UA_PC } };
}

/* ===================== 天翼云盘 ===================== */

async function tianyiOpen(url, passcode) {
  var code = firstMatch('/t/([A-Za-z0-9]+)', url) || qs(url, 'code');
  if (!code) return { ok:false, error:'未识别到天翼云盘分享码' };
  var head = H({ Referer:'https://cloud.189.cn/', Origin:'https://cloud.189.cn' });
  if (passcode) {
    await GET('https://cloud.189.cn/api/open/share/checkAccessCode.action?shareCode=' + enc(code) +
      '&accessCode=' + enc(passcode), head);
  }
  var r = await GET('https://cloud.189.cn/api/open/share/getShareInfoByCodeV2.action?key=noCache&shareCode=' +
    enc(code) + '&noCache=' + Math.floor(Math.random()*100000), head);
  var j = r.json;
  if (!j) return { ok:false, error:'天翼云盘接口失败（HTTP ' + r.raw.code + '）' };
  var d = j.data || j;
  if (!d.shareId) return { ok:false, error:j.message || '分享已失效或需要访问码' };
  return { ok:true, session:{
    kind:'tianyi', platform:'天翼云盘', title:d.fileName || '天翼云盘分享',
    shareId:d.shareId, shareMode:String(d.shareMode||'1'),
    accessCode:passcode||'', rootFileId:String(d.fileId||''),
    isFolder:!!d.isFolder, rootId:String(d.fileId||''),
    stack:[{ id:String(d.fileId||''), name:'根目录' }]
  }};
}
async function tianyiList(sess, folderId) {
  var fid = folderId || sess.rootId || '';
  if (!sess.isFolder && (!folderId || folderId === sess.rootId)) {
    return { ok:true, items:[{ id:sess.rootId, name:sess.title, folder:false, size:0, time:'', raw:{} }] };
  }
  var out = [], page = 1, guard = 0;
  var head = H({ Referer:'https://cloud.189.cn/', Origin:'https://cloud.189.cn' });
  while (guard++ < MAX_PAGES && out.length < MAX_ITEMS) {
    var url = 'https://cloud.189.cn/api/open/share/listShareDir.action?pageNum=' + page +
      '&pageSize=100&fileId=' + enc(fid) + '&shareDirFileId=' + enc(sess.rootFileId) +
      '&isFolder=true&shareId=' + enc(sess.shareId) + '&shareMode=' + enc(sess.shareMode) +
      '&iconOption=5&orderBy=lastOpTime&descending=true&accessCode=' + enc(sess.accessCode);
    var r = await GET(url, head);
    var ao = r.json && r.json.fileListAO;
    if (!ao) return { ok:false, error:(r.json && (r.json.message || r.json.res_message)) || '目录获取失败' };
    var folders = ao.folderList || [], files = ao.fileList || [];
    var push = function(f, isDir) {
      out.push({ id:String(f.id||''), name:String(f.name||''),
        folder:isDir || !!f.isFolder, size:Number(f.size)||0,
        time:(String(f.lastOpTime||'').length >= 16 ? String(f.lastOpTime).slice(5,16) : mmdd(f.lastOpTime)),
        raw:f });
    };
    folders.forEach(function(f){ push(f, true); });
    files.forEach(function(f){ push(f, false); });
    var got = folders.length + files.length;
    var count = Number(ao.count) || 0;
    if (got < 100 && !(count > 0 && out.length < count)) break;
    page++;
  }
  return { ok:true, items:out };
}
async function tianyiDownload(sess, item) {
  if (item.raw && item.raw.downloadUrl) {
    return { ok:true, url:item.raw.downloadUrl, headers:{ Referer:'https://cloud.189.cn/', 'User-Agent':UA_PC } };
  }
  var r = await GET('https://cloud.189.cn/api/open/file/getFileDownloadUrl.action?fileId=' + enc(item.id) +
    '&shareId=' + enc(sess.shareId) + '&dt=1&accessCode=' + enc(sess.accessCode),
    H({ Referer:'https://cloud.189.cn/', Origin:'https://cloud.189.cn' }));
  var d = (r.json && r.json.data) || r.json || {};
  var dl = d.fileDownloadUrl || d.downloadUrl || '';
  if (!dl) return { ok:false, error:(r.json && (r.json.message || r.json.res_message)) || '没有返回直链' };
  return { ok:true, url:dl, headers:{ Referer:'https://cloud.189.cn/', 'User-Agent':UA_PC } };
}

/* ===================== GitHub ===================== */

async function githubResolve(url) {
  var m = String(url).match(/github\.com\/([^\/]+)\/([^\/\?#]+)/);
  if (!m) return { ok:false, error:'未识别到 GitHub 仓库' };
  var full = m[1] + '/' + m[2].replace(/\.git$/, '');
  var head = H({ Accept:'application/vnd.github+json' });

  if (/\/releases/.test(url)) {
    var r0 = await GET('https://api.github.com/repos/' + full + '/releases?per_page=8', head);
    if (!Array.isArray(r0.json)) return { ok:false, error:'Release 获取失败（HTTP ' + r0.raw.code + '）' };
    var items = [];
    r0.json.forEach(function(rel){
      (rel.assets||[]).forEach(function(a){
        items.push({ id:a.browser_download_url, name:a.name, folder:false,
          size:Number(a.size)||0, time:String(rel.published_at||'').slice(0,10),
          direct:a.browser_download_url });
      });
    });
    return { ok:true, title:full + ' · Releases', items:items, full:full, sub:'' };
  }
  if (/\/blob\//.test(url)) {
    var path = (url.split('/blob/')[1] || '').replace(/^[^\/]+\//, '');
    if (path) {
      var dl = 'https://raw.githubusercontent.com/' + full + '/HEAD/' + path;
      return { ok:true, title:full, full:full, sub:'',
        items:[{ id:dl, name:path.split('/').pop(), folder:false, size:0, time:'', direct:dl }] };
    }
  }
  var sub = /\/tree\//.test(url) ? (url.split('/tree/')[1] || '').replace(/^[^\/]+\//, '') : '';
  var r = await GET('https://api.github.com/repos/' + full + '/contents' + (sub ? '/' + sub : ''), head);

  if (!Array.isArray(r.json)) {
    var ri = await GET('https://api.github.com/repos/' + full, head);
    var info = ri.json;
    if (!info) return { ok:false, error:'仓库获取失败（HTTP ' + ri.raw.code + '）' };
    var note = (info.description || '（无简介）') + '\n★ ' + (info.stargazers_count||0) +
      '   ⑂ ' + (info.forks_count||0) + '   ' + (info.language||'-');
    return { ok:true, title:full, full:full, sub:'', note:note,
      items:[
        { id:'__zip', name:'下载源码 ZIP', folder:false, size:0, time:'',
          direct:'https://github.com/' + full + '/archive/HEAD.zip' },
        { id:'__rel', name:'查看 Releases', folder:true, size:0, time:'', gh:'releases' }
      ] };
  }
  var items2 = r.json.map(function(f){
    return { id:f.path, name:f.name, folder:f.type==='dir',
      size:Number(f.size)||0, time:'', direct:f.download_url || '' };
  });
  items2.sort(function(a,b){ return (b.folder?1:0) - (a.folder?1:0); });
  return { ok:true, title:full + (sub ? ' / ' + sub : ''), items:items2, full:full, sub:sub };
}

/* ===================== 短视频 / 页面嗅探 ===================== */

var VIDEO_RULES = [
  { id:'douyin', name:'抖音', hosts:['v.douyin.com','douyin.com','iesdouyin.com'],
    title:['"desc"\\s*:\\s*"([^"]{2,200})"','<title>([^<]{2,120})</title>'],
    media:[
      { re:'"play_addr"\\s*:\\s*\\{[^{}]{0,6000}?"url_list"\\s*:\\s*\\[\\s*"([^"]+)"', label:'无水印' },
      { re:'"play_addr_h264"\\s*:\\s*\\{[^{}]{0,6000}?"url_list"\\s*:\\s*\\[\\s*"([^"]+)"', label:'H264' },
      { re:'"uri"\\s*:\\s*"(v0[0-9a-zA-Z]{3,})"', tpl:'https://aweme.snssdk.com/aweme/v1/play/?video_id=$1&ratio=1080p&line=0', label:'备用' }
    ]},
  { id:'kuaishou', name:'快手', hosts:['v.kuaishou.com','kuaishou.com','chenzhongtech.com'],
    title:['"caption"\\s*:\\s*"([^"]{2,200})"','<title>([^<]{2,120})</title>'],
    media:[
      { re:'"srcNoMark"\\s*:\\s*"(https?:[^"]+)"', label:'无水印' },
      { re:'"mainMvUrls"\\s*:\\s*\\[\\s*\\{[^}]{0,400}?"url"\\s*:\\s*"(https?:[^"]+)"', label:'主线路' },
      { re:'"photoUrl"\\s*:\\s*"(https?:[^"]+)"', label:'备用' }
    ]},
  { id:'xiaohongshu', name:'小红书', hosts:['xhslink.com','xiaohongshu.com'],
    title:['"title"\\s*:\\s*"([^"]{2,200})"','<title>([^<]{2,120})</title>'],
    media:[
      { re:'"masterUrl"\\s*:\\s*"(http[^"]+)"', label:'原画' },
      { re:'"backupUrls"\\s*:\\s*\\[\\s*"(http[^"]+)"', label:'备份' },
      { re:'"originVideoKey"\\s*:\\s*"([^"]+)"', tpl:'https://sns-video-bd.xhscdn.com/$1', label:'原始流' }
    ]},
  { id:'weibo', name:'微博', hosts:['video.weibo.com','m.weibo.cn','weibo.com','weibo.cn'],
    title:['"title"\\s*:\\s*"([^"]{2,200})"','<title>([^<]{2,120})</title>'],
    media:[
      { re:'"mp4_hd_url"\\s*:\\s*"(http[^"]+)"', label:'高清' },
      { re:'"mp4_720p_mp4"\\s*:\\s*"(http[^"]+)"', label:'720P' },
      { re:'"stream_url"\\s*:\\s*"(http[^"]+)"', label:'流地址' }
    ]},
  { id:'bilibili', name:'哔哩哔哩', hosts:['b23.tv','bilibili.com'],
    title:['<title>([^<]{2,160})</title>'],
    media:[
      { re:'"baseUrl"\\s*:\\s*"(https?:[^"]+)"', label:'视频流' },
      { re:'"backupUrl"\\s*:\\s*\\[\\s*"(https?:[^"]+)"', label:'备用流' }
    ]},
  { id:'xigua', name:'西瓜视频', hosts:['ixigua.com'],
    title:['<title>([^<]{2,160})</title>'],
    media:[
      { re:'"backup_url_1"\\s*:\\s*"(https?:[^"]+)"', label:'默认' },
      { re:'"main_url"\\s*:\\s*"(https?:[^"]+)"', label:'主线路' }
    ]},
  { id:'pear', name:'梨视频', hosts:['pearvideo.com'],
    title:['<title>([^<]{2,160})</title>'],
    media:[{ re:'"srcUrl"\\s*:\\s*"([^"]+)"', label:'默认' }]}
];

function videoRuleFor(url) {
  var low = String(url).toLowerCase();
  for (var i=0;i<VIDEO_RULES.length;i++) {
    for (var j=0;j<VIDEO_RULES[i].hosts.length;j++) {
      if (low.indexOf(VIDEO_RULES[i].hosts[j]) >= 0) return VIDEO_RULES[i];
    }
  }
  return null;
}
async function shortVideoResolve(url) {
  var rule = videoRuleFor(url);
  var head = { 'User-Agent':UA_IOS, Accept:'text/html,application/json,*/*' };
  var r = await request('GET', url, head, null, 25);
  var html = r.body || '';
  var finalUrl = r.url || url;
  if (r.code >= 300 && r.code < 400 && r.headers && r.headers.Location) {
    var r2 = await request('GET', r.headers.Location, head, null, 25);
    if (r2.body) { html = r2.body; finalUrl = r2.url || r.headers.Location; }
  }
  if (rule) {
    var title = '';
    for (var t=0;t<rule.title.length;t++) { title = firstMatch(rule.title[t], html); if (title) break; }
    var items = [], seen = {};
    rule.media.forEach(function(m){
      var re = new RegExp(m.re, 'g'), mm, n = 0;
      while ((mm = re.exec(html)) && n < 8) {
        n++;
        var u = m.tpl ? m.tpl.replace('$1', mm[1]) : mm[1];
        u = u.replace(/\\u002F/g,'/').replace(/\\\//g,'/').replace(/\\u0026/g,'&');
        if (u.indexOf('http') !== 0 || seen[u]) continue;
        seen[u] = 1;
        items.push({ id:u, name:(title||rule.name) + ' · ' + m.label, folder:false,
          size:0, time:'', direct:u, headers:{ 'User-Agent':UA_MB, Referer:finalUrl } });
      }
    });
    if (items.length) return { ok:true, title:rule.name + ' · ' + (title||'视频'), items:items };
  }
  var abs = html.match(/https?:\/\/[^\s"'<>\\]+?\.(?:mp4|m3u8|mp3|m4a|webm)(?:\?[^\s"'<>\\]*)?/gi) || [];
  var rel = html.match(/["'](\/[^\s"'<>\\]+?\.(?:mp4|m3u8))(?:\?[^\s"'<>\\]*)?["']/gi) || [];
  rel.forEach(function(x){
    x = x.replace(/^["']/, '');
    try { abs.push(new URL(x, finalUrl).toString()); } catch(e){}
  });
  var found = [], seen2 = {};
  abs.forEach(function(u){
    u = u.replace(/\\u002F/g,'/').replace(/\\\//g,'/').replace(/&amp;/g,'&');
    if (seen2[u]) return;
    seen2[u] = 1;
    found.push({ id:u, name:(u.split('/').pop().split('?')[0] || '媒体文件').slice(0,64),
      folder:false, size:0, time:'', direct:u,
      headers:{ 'User-Agent':UA_MB, Referer:finalUrl } });
  });
  if (found.length) return { ok:true, title:'页面嗅探 · ' + found.length + ' 个地址', items:found };
  return { ok:false, error:'这个页面没有直接暴露媒体地址' + (rule ? '（' + rule.name + '）' : '') + '。' };
}

/* ===================== 下载 ===================== */

var dlTasks = [];
var dlTimer = null;

function safeName(name, fallback) {
  var n = String(name || fallback || 'download.bin').replace(/[\\\/:*?"<>|\r\n]/g, '_').trim();
  if (!n) n = fallback || 'download.bin';
  return n.length > 120 ? n.slice(0,120) : n;
}


function startDownload(url, name, headers) {
  var nm = safeName(name);
  if (!hasNative) {
    copyText(url);
    toast('已复制直链');
    return;
  }

  // 优先走分片加速引擎（XSjiasu 式多连接 + 断点续传）
  var A = window.XSAccel;
  var canAccel = A && XS.filePrepare && XS.fileWrite && XS.netBin;

  if (!canAccel) {
    legacyDownload(url, nm, headers);
    return;
  }

  var task = {
    id: 'a' + Date.now().toString(36),
    name: nm,
    url: url,
    ts: Date.now(),
    status: 0,
    total: 0,
    so_far: 0,
    speed: 0,
    accel: true,
    conn: A.settings.conn,
    ctl: { paused: false, cancelled: false }
  };
  dlTasks.unshift(task);
  renderTransfers();

  A.download(
    { submitBin: XS.netBin },
    {
      dlDir: function () { return XS.dlDir(); },
      filePrepare: function (p, s) { return XS.filePrepare(p, String(s)); },
      fileWrite: function (p, off, b64) { return XS.fileWrite(p, String(off), b64); }
    },
    {
      url: url,
      name: nm,
      headers: headers || {},
      conn: A.settings.conn,
      ctl: task.ctl,
      onProgress: function (p) {
        task.total = p.total || 0;
        task.so_far = p.received || 0;
        task.speed = p.speed || 0;
        task.status = p.state;
        renderTransfers();
      }
    }
  ).then(function (r) {
    if (r.ok) {
      task.status = 4;
      task.total = r.size || task.total;
      task.so_far = task.total;
      task.path = r.path;
      toast('已完成：' + nm);
    } else if (r.paused) {
      task.status = 2;
    } else if (r.cancelled) {
      task.status = 16;
    } else {
      task.status = 8;
      task.error = r.error || '下载失败';
      toast(task.error);
    }
    renderTransfers();
  }).catch(function (e) {
    task.status = 8;
    task.error = String((e && e.message) || e);
    renderTransfers();
  });
}

/* 回退：交给系统 DownloadManager */
function legacyDownload(url, nm, headers) {
  if (!XS.download) { copyText(url); toast('已复制直链'); return; }
  var res;
  try { res = JSON.parse(XS.download(url, nm, JSON.stringify(headers || {})) || '{}'); }
  catch (e) { res = { ok: false, error: String(e) }; }
  if (!res.ok) {
    copyText(url);
    toast('已复制直链（' + (res.error || '系统下载不可用') + '）');
    return;
  }
  toast('已加入系统下载');
  dlTasks.unshift({ id: String(res.id), name: nm, url: url, ts: Date.now(), status: 0 });
  renderTransfers();
  schedulePoll(600);
}
function schedulePoll(ms) {
  clearTimeout(dlTimer);
  dlTimer = setTimeout(pollDownloads, ms || 1500);
}
function pollDownloads() {
  if (!hasNative || !XS.downloadStatus) return;
  var alive = false;
  dlTasks.forEach(function(t){
    try {
      var st = JSON.parse(XS.downloadStatus(t.id) || '{}');
      t.status = st.status;
      t.so_far = st.so_far || 0;
      t.total = st.total || 0;
    } catch (e) {}
    if (t.status === 0 || t.status === 1 || t.status === 2 || t.status == null) alive = true;
  });
  renderTransfers();
  if (alive) schedulePoll(1500);
}
function dlText(s) {
  if (s === 0 || s == null) return '下载中';
  if (s === 1) return '等待中';
  if (s === 2) return '已暂停';
  if (s === 4) return '已完成';
  if (s === 8) return '失败';
  if (s === 16) return '已取消';
  return '状态 ' + s;
}
function isDone(t) { return t.status === 4 || t.status === 8 || t.status === 16; }

/* ===================== 剪贴板 ===================== */

function copyText(txt) {
  try { if (hasNative && XS.setClipboard) { XS.setClipboard(txt); return; } } catch (e) {}
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).catch(function(){});
    return;
  }
  var ta = document.createElement('textarea');
  ta.value = txt;
  ta.style.cssText = 'position:fixed;opacity:0;left:-9999px';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); } catch (e) {}
  document.body.removeChild(ta);
}
function clipboardText() {
  try { if (hasNative && XS.clipboard) return XS.clipboard() || ''; } catch (e) {}
  return '';
}
function openExternal(url) {
  try { if (hasNative && XS.openUrl) { XS.openUrl(url); return true; } } catch (e) {}
  try { window.open(url, '_blank'); return true; } catch (e) { return false; }
}

/* ===================== 页面切换 ===================== */

var currentPage = 'parse';

function switchPage(name) {
  currentPage = name;
  $$('.page').forEach(function(p){ p.hidden = p.id !== ('page-' + name); });
  $$('.nav-item').forEach(function(b){
    b.classList.toggle('active', b.getAttribute('data-page') === name);
  });
  var sc = $('#page-' + name + ' .scroll');
  if (sc) sc.scrollTop = 0;
}

/* ===================== 渲染：解析结果 ===================== */

var state = { session:null, gh:null, items:[], onOpen:null };

function rowHtml(opts) {
  var icon = opts.iconHtml ||
    '<div class="row-icon emoji">' + esc(opts.emoji || '📄') + '</div>';
  return '<div class="row">' + icon +
    '<div class="row-meta">' +
      '<div class="row-title">' + esc(opts.title) + '</div>' +
      (opts.sub ? '<div class="row-sub">' + esc(opts.sub) + '</div>' : '') +
    '</div>' +
    (opts.trailing || '') +
    '</div>';
}

function platIconHtml(id) {
  var p = platById(id);
  if (!p) return '<div class="row-icon emoji">📄</div>';
  return '<div class="row-icon"><img src="icons/' + p.icon + '" alt=""></div>';
}

function iconEmoji(it) {
  if (it.folder) return '📁';
  var n = String(it.name||'').toLowerCase();
  if (/\.(mp4|mkv|avi|mov|webm|ts|m3u8|flv)$/.test(n)) return '🎬';
  if (/\.(mp3|flac|m4a|wav|ape|ogg|aac)$/.test(n)) return '🎵';
  if (/\.(jpg|jpeg|png|gif|webp|bmp|heic)$/.test(n)) return '🖼';
  if (/\.(zip|rar|7z|tar|gz|xz|bz2)$/.test(n)) return '🗜';
  if (/\.(apk|ipa|exe|dmg|pkg|deb)$/.test(n)) return '📦';
  if (/\.(pdf|epub|mobi|azw3|txt|md|doc|docx|xls|xlsx|ppt|pptx)$/.test(n)) return '📄';
  return '📄';
}

function setParse(html) { $('#parseResult').innerHTML = html; }

function renderSkeleton() {
  var out = '<div class="list-card">';
  for (var i=0;i<3;i++) out += '<div class="sk"><div class="a"></div><div class="b"><i></i><i></i></div></div>';
  out += '</div>';
  setParse(out);
}

function renderDetailHead(title, sub, platId) {
  return '<div class="detail-head">' + platIconHtml(platId) +
    '<div style="min-width:0;flex:1">' +
      '<div class="detail-title">' + esc(title) + '</div>' +
      (sub ? '<div class="detail-sub">' + esc(sub) + '</div>' : '') +
    '</div></div>';
}

function renderItems(items, onOpen, opts) {
  state.items = items || [];
  state.onOpen = onOpen;
  opts = opts || {};

  if (!state.items.length) {
    setParse('<div class="list-card"><div class="empty-state">' +
      '<div class="empty-icon">📂</div>' +
      '<div class="empty-text">这里是空的</div></div></div>');
    return;
  }

  var rows = state.items.map(function(it, i){
    var sub = [];
    if (it.folder) sub.push('文件夹');
    else if (it.size > 0) sub.push(human(it.size));
    if (it.time) sub.push(it.time);
    var act = it.folder
      ? '<button class="row-action" data-i="' + i + '">打开</button>'
      : '<button class="row-action" data-i="' + i + '">下载</button>';
    return '<div class="row">' +
      '<div class="row-icon emoji">' + iconEmoji(it) + '</div>' +
      '<div class="row-meta">' +
        '<div class="row-title">' + esc(it.name) + '</div>' +
        '<div class="row-sub">' + esc(sub.join(' · ')) + '</div>' +
      '</div>' + act + '</div>';
  }).join('');

  var crumb = '';
  if (opts.crumb && opts.crumb.length) {
    crumb = '<div class="crumb">' + opts.crumb.map(function(p, i){
      return (i ? '<i>›</i>' : '') +
        (i === opts.crumb.length-1 ? '<b>' + esc(p) + '</b>' : esc(p));
    }).join('') + '</div>';
  }

  setParse(
    (opts.head || '') +
    crumb +
    (opts.up ? '<div style="margin-top:10px"><button class="mini-link" id="btnUp">‹ 上一级</button></div>' : '') +
    '<div class="list-card" style="margin-top:10px">' + rows + '</div>'
  );

  var up = $('#btnUp');
  if (up && opts.onUp) up.addEventListener('click', opts.onUp);

  $$('#parseResult .row-action').forEach(function(b){
    b.addEventListener('click', function(){
      var it = state.items[Number(b.getAttribute('data-i'))];
      if (!it || !state.onOpen) return;
      state.onOpen(it, b);
    });
  });
}

/* ===================== 目录浏览 ===================== */

function listFor(sess, fid) {
  switch (sess.kind) {
    case 'quark': case 'uc': return quarkList(sess, fid);
    case 'aliyun': return aliyunList(sess, fid);
    case 'pan123': return pan123List(sess, fid);
    case 'baidu': return baiduList(sess, fid);
    case 'tianyi': return tianyiList(sess, fid);
    default: return Promise.resolve({ ok:false, error:'未支持的平台' });
  }
}
function dlFor(sess, it) {
  switch (sess.kind) {
    case 'quark': case 'uc': return quarkDownload(sess, it);
    case 'aliyun': return aliyunDownload(sess, it);
    case 'pan123': return pan123Download(sess, it);
    case 'baidu': return baiduDownload(sess, it);
    case 'tianyi': return tianyiDownload(sess, it);
    default: return Promise.resolve({ ok:false, error:'未支持' });
  }
}

async function openDir(sess, fid, pushName) {
  if (pushName != null) sess.stack.push({ id:fid, name:pushName });
  renderSkeleton();

  var r = await listFor(sess, fid);

  if (!r.ok) {
    if (pushName != null) sess.stack.pop();
    setParse(renderDetailHead(sess.title || sess.platform, sess.platform, sess.kind) +
      '<div class="err-box" style="margin-top:12px">' + esc(r.error) + '</div>');
    return;
  }

  renderItems(r.items, async function(it, btn){
    if (it.folder) { openDir(sess, it.id, it.name); return; }
    btn.disabled = true;
    btn.textContent = '…';
    var d = await dlFor(sess, it);
    btn.disabled = false;
    btn.textContent = '下载';
    if (!d.ok) { toast(d.error); return; }
    startDownload(d.url, it.name, d.headers);
  }, {
    head: renderDetailHead(sess.title || sess.platform, sess.platform, sess.kind),
    crumb: sess.stack.map(function(s){ return s.name; }),
    up: sess.stack.length > 1,
    onUp: function(){
      sess.stack.pop();
      var top = sess.stack[sess.stack.length-1];
      openDir(sess, top.id, null);
    }
  });
}

/* ===================== 解析主流程 ===================== */

async function doParse() {
  var raw = $('#linkInput').value.trim();
  if (!raw) { toast('先粘贴一个链接'); $('#linkInput').focus(); return; }
  var url = pickUrl(raw);
  if (!url) { toast('没有识别到可用链接'); return; }

  var pwd = pickPasscode(raw);
  state.session = null;
  state.gh = null;

  var pid = detectPlatform(url);
  var pname = (platById(pid) || {}).name || '未知';
  switchPage('parse');

  var btn = $('#btnParse');
  btn.disabled = true;
  btn.textContent = '解析中';
  renderSkeleton();

  try {
    if (pid === 'quark' || pid === 'uc') {
      var q = await quarkOpen(url, pwd, pid === 'uc');
      if (!q.ok) { failParse('quark', pname, q.error); return; }
      state.session = q.session;
      await openDir(q.session, q.session.rootId, null);

    } else if (pid === 'aliyun') {
      var a = await aliyunOpen(url);
      if (!a.ok) { failParse('aliyun', pname, a.error); return; }
      state.session = a.session;
      await openDir(a.session, a.session.rootId, null);

    } else if (pid === 'pan123') {
      var p = await pan123Open(url, pwd);
      if (!p.ok) { failParse('pan123', pname, p.error); return; }
      state.session = p.session;
      await openDir(p.session, '0', null);

    } else if (pid === 'baidu') {
      var b = await baiduOpen(url, pwd);
      if (!b.ok) { failParse('baidu', pname, b.error); return; }
      state.session = b.session;
      await openDir(b.session, '/', null);

    } else if (pid === 'tianyi') {
      var t = await tianyiOpen(url, pwd);
      if (!t.ok) { failParse('tianyi', pname, t.error); return; }
      state.session = t.session;
      await openDir(t.session, t.session.rootId, null);

    } else if (pid === 'github') {
      await ghShow(url);

    } else if (pid === 'magnet') {
      var name = '磁力链接';
      var dn = firstMatch('[?&]dn=([^&]+)', url);
      if (dn) { try { name = decodeURIComponent(dn); } catch(e){} }
      setParse(
        renderDetailHead('磁力 / BT', '需要外部下载器', 'magnet') +
        '<div class="ok-box" style="margin-top:12px">已识别：' + esc(name) + '</div>' +
        '<div class="list-card" style="margin-top:12px">' +
          '<div class="row"><div class="row-icon emoji">磁</div>' +
            '<div class="row-meta"><div class="row-title">用磁力客户端打开</div>' +
            '<div class="row-sub">系统下载器不支持 DHT，建议 Aria2 / qBittorrent</div></div>' +
            '<button class="row-action" id="btnMagOpen">打开</button></div>' +
          '<div class="row"><div class="row-icon emoji">📋</div>' +
            '<div class="row-meta"><div class="row-title">复制链接</div></div>' +
            '<button class="row-action" id="btnMagCopy">复制</button></div>' +
        '</div>'
      );
      $('#btnMagOpen').addEventListener('click', function(){ openExternal(url); });
      $('#btnMagCopy').addEventListener('click', function(){ copyText(url); toast('已复制'); });

    } else {
      var s = await shortVideoResolve(url);
      if (!s.ok) {
        setParse(
          renderDetailHead('无法直取', pname, pid) +
          '<div class="err-box" style="margin-top:12px">' + esc(s.error) + '</div>' +
          '<div class="list-card" style="margin-top:12px">' +
            '<div class="row"><div class="row-icon emoji">🌐</div>' +
              '<div class="row-meta"><div class="row-title">用浏览器打开</div></div>' +
              '<button class="row-action" id="btnOpenPage">打开</button></div>' +
            '<div class="row"><div class="row-icon emoji">📋</div>' +
              '<div class="row-meta"><div class="row-title">复制链接</div></div>' +
              '<button class="row-action" id="btnCopyLink">复制</button></div>' +
          '</div>'
        );
        $('#btnOpenPage').addEventListener('click', function(){ openExternal(url); });
        $('#btnCopyLink').addEventListener('click', function(){ copyText(url); toast('已复制'); });
        return;
      }
      renderItems(s.items, function(it){
        startDownload(it.direct, it.name, it.headers);
      }, { head: renderDetailHead(s.title, '嗅探到 ' + s.items.length + ' 个地址', pid) });
    }
  } catch (e) {
    setParse('<div class="err-box">解析异常：' + esc(String((e && e.message) || e)) + '</div>');
  } finally {
    btn.disabled = false;
    btn.textContent = '解析';
  }
}

function failParse(platId, pname, error) {
  setParse(renderDetailHead(pname, '解析失败', platId) +
    '<div class="err-box" style="margin-top:12px">' + esc(error) + '</div>');
}

async function ghShow(url) {
  renderSkeleton();
  var g = await githubResolve(url);
  if (!g.ok) {
    setParse(renderDetailHead('GitHub', '解析失败', 'github') +
      '<div class="err-box" style="margin-top:12px">' + esc(g.error) + '</div>');
    return;
  }
  state.gh = { full:g.full, sub:g.sub || '' };

  var head = renderDetailHead(g.title, 'GitHub', 'github');
  if (g.note) head += '<div class="ok-box" style="margin-top:12px">' + esc(g.note) + '</div>';

  renderItems(g.items, function(it){
    if (it.gh === 'releases') { ghShow('https://github.com/' + state.gh.full + '/releases'); return; }
    if (it.folder) {
      var sub = (state.gh.sub ? state.gh.sub + '/' : '') + it.name;
      ghShow('https://github.com/' + state.gh.full + '/tree/HEAD/' + sub);
      return;
    }
    if (it.direct) startDownload(it.direct, it.name, { 'User-Agent':UA_PC });
    else toast('这个文件没有直链');
  }, {
    head: head,
    crumb: g.sub ? [g.full, g.sub] : null,
    up: !!state.gh.sub,
    onUp: function(){
      var parts = state.gh.sub.split('/');
      parts.pop();
      var up = parts.join('/');
      ghShow('https://github.com/' + state.gh.full + (up ? '/tree/HEAD/' + up : ''));
    }
  });
}

/* ===================== 资源页 ===================== */

/* ===================== 社区（GitHub） ===================== */

var ghTab = 'repos';
var ghState = { q: '', page: 0, next: 0, items: [], nav: [] };

function ghNet() {
  return {
    get: async function (url, headers, timeoutSec) {
      var r = await request('GET', url, headers, null, timeoutSec || 25);
      return { code: r.code, body: r.body, headers: r.headers || {} };
    },
    request: async function (method, url, headers, body, timeoutSec) {
      var r = await request(method, url, headers, body, timeoutSec || 25);
      return { code: r.code, body: r.body, headers: r.headers || {} };
    }
  };
}

function ghRow(it) {
  if (it.isRepo) {
    return '<div class="row" data-repo="' + esc(it.full) + '">' +
      '<div class="row-icon"><img src="' + esc(it.avatar || '') + '" alt="" referrerpolicy="no-referrer"></div>' +
      '<div class="row-meta">' +
        '<div class="row-title">' + esc(it.full) + '</div>' +
        '<div class="row-sub">' + esc((it.desc || '无简介').slice(0, 60)) + '</div>' +
        '<div class="row-sub">★' + it.stars + '  ⑂' + it.forks +
          (it.lang ? '  · ' + esc(it.lang) : '') + '</div>' +
      '</div><div class="chev"></div></div>';
  }
  if (it.isUser) {
    return '<div class="row" data-user="' + esc(it.login) + '">' +
      '<div class="row-icon"><img src="' + esc(it.avatar || '') + '" alt="" referrerpolicy="no-referrer"></div>' +
      '<div class="row-meta"><div class="row-title">' + esc(it.login) + '</div>' +
      '<div class="row-sub">用户</div></div><div class="chev"></div></div>';
  }
  if (it.isCode) {
    return '<div class="row" data-code="' + esc(it.html) + '">' +
      '<div class="row-icon emoji">📄</div>' +
      '<div class="row-meta"><div class="row-title">' + esc(it.name) + '</div>' +
      '<div class="row-sub">' + esc(it.repo + ' · ' + it.path) + '</div></div>' +
      '<div class="chev"></div></div>';
  }
  return '';
}

function bindGhRows() {
  $$('#searchResult .row[data-repo]').forEach(function (el) {
    el.addEventListener('click', function () {
      openRepo(el.getAttribute('data-repo'));
    });
  });
  $$('#searchResult .row[data-user]').forEach(function (el) {
    el.addEventListener('click', function () {
      openUser(el.getAttribute('data-user'));
    });
  });
  $$('#searchResult .row[data-code]').forEach(function (el) {
    el.addEventListener('click', function () {
      openExternal(el.getAttribute('data-code'));
    });
  });
}

function ghEmpty(icon, text, sub) {
  return '<div class="list-card"><div class="empty-state">' +
    '<div class="empty-icon">' + icon + '</div>' +
    '<div class="empty-text">' + esc(text) + '</div>' +
    (sub ? '<div class="empty-sub">' + esc(sub) + '</div>' : '') +
    '</div></div>';
}

function ghSkeleton() {
  var out = '<div class="list-card">';
  for (var i = 0; i < 4; i++) out += '<div class="sk"><div class="a"></div><div class="b"><i></i><i></i></div></div>';
  return out + '</div>';
}

async function doGhSearch(reset) {
  var q = reset ? (($('#ghInput') || $('#searchInput')).value || '').trim() : ghState.q;
  if (!q) { toast('输入关键词'); return; }

  if (reset) {
    ghState.q = q;
    ghState.page = 0;
    ghState.next = 0;
    ghState.items = [];
  }

  var box = $('#ghResult');
  if (reset) box.innerHTML = ghSkeleton();

  var gh = window.XSGH;
  if (!gh) { box.innerHTML = ghEmpty('⚠️', 'GitHub 模块未加载'); return; }

  var net = ghNet();
  var page = ghState.next || 1;
  var r;

  if (ghTab === 'repos') r = await gh.searchRepos(net, q, page);
  else if (ghTab === 'users') r = await gh.searchUsers(net, q, page);
  else r = await gh.searchCode(net, q, page);

  if (!r.ok) {
    box.innerHTML = '<div class="err-box">' + esc(r.error) + '</div>';
    return;
  }
  if (!r.items.length && reset) {
    box.innerHTML = ghEmpty('🔍', '没有找到结果', '换个关键词试试');
    return;
  }

  ghState.items = ghState.items.concat(r.items);
  ghState.next = r.next;

  var rows = ghState.items.map(ghRow).join('');
  var more = r.next
    ? '<div class="row" id="ghMore" style="justify-content:center;color:#0066d0;font-weight:700">加载更多</div>'
    : '';

  box.innerHTML = '<div class="list-card">' + rows + more + '</div>';

  var m = $('#ghMore');
  if (m) m.addEventListener('click', function () { doGhSearch(false); });

  bindGhRows();
}

/* 仓库详情 */
async function openRepo(full) {
  switchPage('search');
  var box = $('#ghResult');
  box.innerHTML = ghSkeleton();

  var gh = window.XSGH;
  var net = ghNet();

  var info = await gh.repoInfo(net, full);
  if (!info.ok) { box.innerHTML = '<div class="err-box">' + esc(info.error) + '</div>'; return; }
  var rp = info.repo;

  var head = '<div class="detail-head">' +
    '<div class="row-icon"><img src="' + esc(rp.avatar) + '" alt="" referrerpolicy="no-referrer"></div>' +
    '<div style="min-width:0;flex:1">' +
      '<div class="detail-title">' + esc(rp.full) + '</div>' +
      '<div class="detail-sub">' + esc(rp.desc || '无简介') + '</div>' +
      '<div class="detail-sub">★' + rp.stars + '  ⑂' + rp.forks + '  ⚠' + rp.issues +
        (rp.lang ? '  · ' + esc(rp.lang) : '') +
        (rp.license ? '  · ' + esc(rp.license) : '') + '</div>' +
    '</div></div>';

  var actions =
    '<div class="list-card" style="margin-top:12px">' +
      '<div class="row" id="ghZip"><div class="row-icon emoji">📦</div>' +
        '<div class="row-meta"><div class="row-title">下载源码 ZIP</div>' +
        '<div class="row-sub">' + esc(rp.branch) + ' 分支</div></div>' +
        '<div class="chev"></div></div>' +
      '<div class="row" id="ghRel"><div class="row-icon emoji">🏷</div>' +
        '<div class="row-meta"><div class="row-title">Releases</div></div>' +
        '<div class="chev"></div></div>' +
      '<div class="row" id="ghBr"><div class="row-icon emoji">🌿</div>' +
        '<div class="row-meta"><div class="row-title">分支</div></div>' +
        '<div class="chev"></div></div>' +
      '<div class="row" id="ghWeb"><div class="row-icon emoji">🌐</div>' +
        '<div class="row-meta"><div class="row-title">在浏览器打开</div></div>' +
        '<div class="chev"></div></div>' +
    '</div>';

  box.innerHTML = head + actions;

  $('#ghZip').addEventListener('click', function () {
    startDownload('https://github.com/' + rp.full + '/archive/refs/heads/' + rp.branch + '.zip',
      rp.name + '-' + rp.branch + '.zip', { 'User-Agent': UA_PC });
  });
  $('#ghRel').addEventListener('click', function () { openReleases(rp.full); });
  $('#ghBr').addEventListener('click', function () { openBranches(rp.full); });
  $('#ghWeb').addEventListener('click', function () {
    openExternal('https://github.com/' + rp.full);
  });

  // 根目录文件树
  var tree = await gh.repoContents(net, rp.full, '', rp.branch);
  if (tree.ok && tree.items.length) {
    var rows = tree.items.map(function (it, i) {
      return '<div class="row" data-path="' + esc(it.path) + '">' +
        '<div class="row-icon emoji">' + (it.folder ? '📁' : '📄') + '</div>' +
        '<div class="row-meta"><div class="row-title">' + esc(it.name) + '</div>' +
        '<div class="row-sub">' + (it.folder ? '目录' : human(it.size)) + '</div></div>' +
        '<div class="chev"></div></div>';
    }).join('');
    box.innerHTML += '<div class="section-title">文件</div>' +
      '<div class="list-card" id="ghTree">' + rows + '</div>';

    $$('#ghTree .row').forEach(function (el) {
      el.addEventListener('click', function () {
        var p = el.getAttribute('data-path');
        var item = tree.items.filter(function (x) { return x.path === p; })[0];
        if (!item) return;
        if (item.folder) openTree(rp.full, p, rp.branch);
        else if (item.direct) startDownload(item.direct, item.name, { 'User-Agent': UA_PC });
        else toast('该文件没有直链');
      });
    });
  }
}

/* 目录下钻 */
async function openTree(full, path, branch) {
  var box = $('#ghResult');
  box.innerHTML = ghSkeleton();
  var gh = window.XSGH;
  var net = ghNet();

  var r = await gh.repoContents(net, full, path, branch);
  if (!r.ok) { box.innerHTML = '<div class="err-box">' + esc(r.error) + '</div>'; return; }

  var parts = path.split('/');
  var up = parts.slice(0, -1).join('/');

  var rows = (r.items || []).map(function (it) {
    return '<div class="row" data-path="' + esc(it.path) + '">' +
      '<div class="row-icon emoji">' + (it.folder ? '📁' : '📄') + '</div>' +
      '<div class="row-meta"><div class="row-title">' + esc(it.name) + '</div>' +
      '<div class="row-sub">' + (it.folder ? '目录' : human(it.size)) + '</div></div>' +
      '<div class="chev"></div></div>';
  }).join('');

  box.innerHTML =
    '<div class="detail-head"><div class="row-icon emoji">📂</div>' +
    '<div style="min-width:0;flex:1"><div class="detail-title">' + esc(path) + '</div>' +
    '<div class="detail-sub">' + esc(full) + '</div></div></div>' +
    (up != null ? '<div style="margin-top:10px"><button class="mini-link" id="ghUp">‹ 上一级</button></div>' : '') +
    '<div class="list-card" style="margin-top:10px" id="ghTree">' + rows + '</div>';

  var u = $('#ghUp');
  if (u) u.addEventListener('click', function () {
    if (up) openTree(full, up, branch);
    else openRepo(full);
  });

  $$('#ghTree .row').forEach(function (el) {
    el.addEventListener('click', function () {
      var p = el.getAttribute('data-path');
      var item = (r.items || []).filter(function (x) { return x.path === p; })[0];
      if (!item) return;
      if (item.folder) openTree(full, p, branch);
      else if (item.direct) startDownload(item.direct, item.name, { 'User-Agent': UA_PC });
      else toast('该文件没有直链');
    });
  });
}

/* Releases */
async function openReleases(full) {
  var box = $('#ghResult');
  box.innerHTML = ghSkeleton();
  var gh = window.XSGH;
  var r = await gh.repoReleases(ghNet(), full);

  if (!r.ok || !r.items.length) {
    box.innerHTML = ghEmpty('🏷', '没有 Releases', r.error || '');
    return;
  }

  var rows = r.items.map(function (it) {
    return '<div class="row" data-dl="' + esc(it.direct) + '" data-nm="' + esc(it.name) + '">' +
      '<div class="row-icon emoji">📦</div>' +
      '<div class="row-meta"><div class="row-title">' + esc(it.name) + '</div>' +
      '<div class="row-sub">' + esc(it.tag + ' · ' + human(it.size) + ' · ' + it.time) + '</div></div>' +
      '<button class="row-action" data-i="0">下载</button></div>';
  }).join('');

  box.innerHTML =
    '<div class="detail-head"><div class="row-icon emoji">🏷</div>' +
    '<div style="min-width:0;flex:1"><div class="detail-title">Releases</div>' +
    '<div class="detail-sub">' + esc(full) + '</div></div></div>' +
    '<div class="list-card" style="margin-top:12px">' + rows + '</div>';

  $$('#searchResult .row[data-dl]').forEach(function (el) {
    el.addEventListener('click', function () {
      startDownload(el.getAttribute('data-dl'), el.getAttribute('data-nm'), { 'User-Agent': UA_PC });
    });
  });
}

/* 分支 */
async function openBranches(full) {
  var box = $('#ghResult');
  box.innerHTML = ghSkeleton();
  var gh = window.XSGH;
  var r = await gh.repoBranches(ghNet(), full);

  if (!r.ok || !r.items.length) { box.innerHTML = ghEmpty('🌿', '没有分支', r.error || ''); return; }

  var rows = r.items.map(function (b) {
    return '<div class="row"><div class="row-icon emoji">🌿</div>' +
      '<div class="row-meta"><div class="row-title">' + esc(b.name) + '</div>' +
      '<div class="row-sub">' + esc(String(b.sha).slice(0, 10)) + '</div></div></div>';
  }).join('');

  box.innerHTML =
    '<div class="detail-head"><div class="row-icon emoji">🌿</div>' +
    '<div style="min-width:0;flex:1"><div class="detail-title">分支</div>' +
    '<div class="detail-sub">' + esc(full) + ' · ' + r.items.length + ' 个</div></div></div>' +
    '<div class="list-card" style="margin-top:12px">' + rows + '</div>';
}

/* 用户主页 */
async function openUser(login) {
  var box = $('#ghResult');
  box.innerHTML = ghSkeleton();
  var gh = window.XSGH;
  var net = ghNet();

  var info = await gh.userInfo(net, login);
  if (!info.ok) { box.innerHTML = '<div class="err-box">' + esc(info.error) + '</div>'; return; }
  var u = info.user;

  var head = '<div class="detail-head">' +
    '<div class="row-icon"><img src="' + esc(u.avatar) + '" alt="" referrerpolicy="no-referrer"></div>' +
    '<div style="min-width:0;flex:1">' +
      '<div class="detail-title">' + esc(u.name || u.login) + '</div>' +
      '<div class="detail-sub">@' + esc(u.login) + (u.isOrg ? ' · 组织' : '') + '</div>' +
      (u.bio ? '<div class="detail-sub">' + esc(u.bio) + '</div>' : '') +
      '<div class="detail-sub">' + u.repos + ' 仓库 · ' + u.followers + ' 关注者 · ' + u.following + ' 关注</div>' +
      (u.location ? '<div class="detail-sub">📍 ' + esc(u.location) + '</div>' : '') +
    '</div></div>';

  box.innerHTML = head;

  var r = await gh.userRepos(net, login, 1);
  if (r.ok && r.items.length) {
    box.innerHTML += '<div class="section-title">仓库</div>' +
      '<div class="list-card">' + r.items.map(ghRow).join('') + '</div>';
    bindGhRows();
  }
}

function openGhToken() {
  var cur = (window.XSGH && window.XSGH.getToken()) || '';
  var v = prompt('GitHub Token（可留空）\n配置后搜索额度从 10 次/分 提升到 30 次/分', cur);
  if (v === null) return;
  if (window.XSGH) {
    window.XSGH.setToken(v.trim());
    toast(v.trim() ? 'Token 已保存' : 'Token 已清除');
  }
}

/* ===================== 网盘页 ===================== */

var cloudTab = 'list';

function renderCloud() {
  var box = $('#cloudBody');
  if (cloudTab === 'list') {
    var cells = PLATFORMS.filter(function(p){ return p.share; }).map(function(p){
      return '<div class="plat-cell" data-plat="' + p.id + '">' +
        '<img src="icons/' + p.icon + '" alt="">' +
        '<span>' + esc(p.name.replace('网盘','')) + '</span></div>';
    }).join('');
    box.innerHTML =
      '<div class="section-title">已支持分享解析</div>' +
      '<div class="list-card" style="padding:10px 6px"><div class="plat-grid">' + cells + '</div></div>' +
      '<div class="section-title">说明</div>' +
      '<div class="list-card">' +
        '<div class="row"><div class="row-icon emoji">💡</div>' +
          '<div class="row-meta"><div class="row-title">粘贴链接即可解析</div>' +
          '<div class="row-sub">分享链接、提取码、磁力都能识别</div></div></div>' +
        '<div class="row"><div class="row-icon emoji">🔑</div>' +
          '<div class="row-meta"><div class="row-title">部分平台需要访问码</div>' +
          '<div class="row-sub">链接带 ?pwd= 或正文写「提取码 XXXX」都行</div></div></div>' +
      '</div>';

    $$('#cloudBody .plat-cell').forEach(function(el){
      el.addEventListener('click', function(){
        var id = el.getAttribute('data-plat');
        var hints = {
          quark:'https://pan.quark.cn/s/', uc:'https://drive.uc.cn/s/',
          aliyun:'https://www.alipan.com/s/', pan123:'https://www.123pan.com/s/',
          baidu:'https://pan.baidu.com/s/', tianyi:'https://cloud.189.cn/t/',
          xunlei:'https://pan.xunlei.com/s/', c139:'https://yun.139.com/shareweb/#/w/i/'
        };
        $('#linkInput').value = hints[id] || '';
        $('#btnClear').hidden = false;
        switchPage('parse');
        $('#linkInput').focus();
      });
    });
  } else {
    box.innerHTML = '<div class="list-card"><div class="empty-state">' +
      '<div class="empty-icon">⭐</div><div class="empty-text">还没有收藏</div>' +
      '<div class="empty-sub">解析后点列表右上角即可收藏</div></div></div>';
  }
}

/* ===================== 传输页 ===================== */

var dlTab = 'down';

function renderTransfers() {
  var box = $('#transferBody');
  if (!box) return;

  var list = dlTasks.filter(function(t){
    return dlTab === 'done' ? isDone(t) : !isDone(t);
  });

  if (!list.length) {
    box.innerHTML = '<div class="list-card"><div class="empty-state">' +
      '<div class="empty-icon">' + (dlTab === 'done' ? '✅' : '⬇️') + '</div>' +
      '<div class="empty-text">' + (dlTab === 'done' ? '还没有已完成的任务' : '当前没有下载任务') + '</div>' +
      '<div class="empty-sub">在「解析」里点下载即可加入</div></div></div>';
    return;
  }

  var rows = list.map(function(t){
    var pct = t.total > 0 ? Math.min(100, Math.round(t.so_far / t.total * 100)) : 0;
    var sub = dlText(t.status);
    if (t.total > 0) sub += ' · ' + human(t.so_far) + ' / ' + human(t.total);
    var bar = (dlTab === 'down' && t.total > 0)
      ? '<div class="bar"><i style="width:' + pct + '%"></i></div>' : '';
    return '<div class="row">' +
      '<div class="row-icon emoji">' + (t.status === 4 ? '✅' : (t.status === 8 ? '⚠️' : '⬇️')) + '</div>' +
      '<div class="row-meta"><div class="row-title">' + esc(t.name) + '</div>' +
      '<div class="row-sub">' + esc(sub) + '</div>' + bar + '</div></div>';
  }).join('');

  box.innerHTML = '<div class="list-card" style="margin-top:12px">' + rows + '</div>';
}

/* ===================== 我的页 ===================== */

/* ===================== 我的 / 设置 ===================== */

function renderMine() {
  var info = {};
  try { if (hasNative && XS.info) info = JSON.parse(XS.info() || '{}'); } catch (e) {}

  var T = window.XSTheme;
  var A = window.XSAccel;

  var themeLabel = '跟随系统';
  if (T) {
    var m = T.MODES.filter(function (x) { return x.id === T.state.mode; })[0];
    var p = T.PALETTES.filter(function (x) { return x.id === T.state.palette; })[0];
    var g = T.GLASS.filter(function (x) { return x.id === T.state.glass; })[0];
    themeLabel = (p ? p.label : '') + ' · ' + (g ? g.label : '') + ' · ' + (m ? m.label : '');
  }

  var conn = (A && A.settings.conn) || 16;
  var ghToken = (window.XSGH && window.XSGH.getToken()) ? '已配置' : '未配置';

  var groups = [
    {
      title: '外观',
      rows: [
        { icon: '🎨', title: '主题与外观', sub: themeLabel, act: 'theme' },
        { icon: '🖼', title: '应用背景', sub: '跟随主题', act: 'noop' }
      ]
    },
    {
      title: '下载',
      rows: [
        { icon: '⚡', title: '并发线程', sub: conn + ' 线程 · ' + connLabel(conn), act: 'conn' },
        { icon: '🚀', title: '智能加速', sub: (A && A.settings.smart) ? '已开启' : '已关闭', act: 'smart' },
        { icon: '📶', title: '仅 Wi-Fi 下载', sub: (A && A.settings.wifiOnly) ? '已开启' : '已关闭', act: 'wifi' },
        { icon: '📁', title: '下载目录', sub: 'Download/XSjiasu', act: 'dir' }
      ]
    },
    {
      title: 'GitHub',
      rows: [
        { icon: '🔑', title: '访问令牌', sub: ghToken, act: 'token' },
        { icon: '📊', title: '接口额度', sub: '点击查看', act: 'rate' }
      ]
    }
  ];

  var html = '';
  groups.forEach(function (g) {
    html += '<div class="group"><div class="group-title">' + esc(g.title) + '</div>' +
      '<div class="list-card">' + g.rows.map(function (r) {
        return '<div class="row" data-act="' + r.act + '">' +
          '<div class="row-icon emoji">' + r.icon + '</div>' +
          '<div class="row-meta"><div class="row-title">' + esc(r.title) + '</div>' +
          '<div class="row-sub">' + esc(r.sub) + '</div></div>' +
          '<div class="chev"></div></div>';
      }).join('') + '</div></div>';
  });

  var dev = [
    { icon: '📱', title: '运行环境', sub: 'Android ' + (info.release || '-') + ' · SDK ' + (info.sdk || '-') },
    { icon: '🧩', title: '设备', sub: ((info.brand || '') + ' ' + (info.model || '')).trim() || '-' },
    { icon: '🌐', title: '网络层', sub: hasNative ? 'Native Bridge' : 'Web Fetch' },
    { icon: '📦', title: '包名', sub: 'com.shilian.linkharvest' },
    { icon: '🔢', title: '版本号', sub: '3.8.1 (31)' },
    { icon: '✍️', title: '作者', sub: '小帅 · 57844458@qq.com' }
  ];

  html += '<div class="group"><div class="group-title">关于</div>' +
    '<div class="list-card">' + dev.map(function (r) {
      return '<div class="row"><div class="row-icon emoji">' + r.icon + '</div>' +
        '<div class="row-meta"><div class="row-title">' + esc(r.title) + '</div>' +
        '<div class="row-sub">' + esc(r.sub) + '</div></div></div>';
    }).join('') + '</div></div>';

  var body = $('#mineList');
  if (body) body.innerHTML = html;

  var plat = $('#platList');
  if (plat) {
    plat.innerHTML = PLATFORMS.filter(function (p) { return p.share; }).map(function (p) {
      return '<div class="row"><div class="row-icon"><img src="icons/' + p.icon + '" alt=""></div>' +
        '<div class="row-meta"><div class="row-title">' + esc(p.name) + '</div>' +
        '<div class="row-sub">分享解析</div></div></div>';
    }).join('');
  }

  var fn = $('#footNote');
  if (fn) {
    fn.innerHTML = '文件下载助手 · Android<br>' +
      '主题与外观参考 文析助手 AsterLink（z7786/wenxi）<br>' +
      '下载引擎移植自 XSjiasu（iOS）<br>' +
      '作者 小帅 · 57844458@qq.com';
  }

  var ic = $('#appIcon');
  if (ic && !ic.querySelector('img')) {
    var img = document.createElement('img');
    img.src = 'icons/app.png';
    img.onerror = function () {
      ic.innerHTML = '<div style="font-size:22px;font-weight:700;color:var(--accent)">助</div>';
    };
    ic.appendChild(img);
  }

  $$('#mineList .row[data-act]').forEach(function (el) {
    el.addEventListener('click', function () {
      mineAction(el.getAttribute('data-act'));
    });
  });
}

function connLabel(n) {
  if (n <= 8) return '省电';
  if (n <= 16) return '推荐';
  if (n <= 24) return '极速';
  return '极限';
}

function mineAction(act) {
  var A = window.XSAccel;

  if (act === 'theme') { openThemeSheet(); return; }

  if (act === 'conn') {
    var cur = (A && A.settings.conn) || 16;
    var v = prompt('并发线程数\n8 省电 / 16 推荐 / 24 极速 / 32 极限', String(cur));
    if (v === null) return;
    var n = Math.max(1, Math.min(32, Number(v) || 16));
    if (A) { A.settings.conn = n; A.saveSettings(); }
    renderMine();
    toast('并发线程：' + n);
    return;
  }

  if (act === 'smart') {
    if (A) { A.settings.smart = !A.settings.smart; A.saveSettings(); }
    renderMine();
    toast(A && A.settings.smart ? '智能加速已开启' : '智能加速已关闭');
    return;
  }

  if (act === 'wifi') {
    if (A) { A.settings.wifiOnly = !A.settings.wifiOnly; A.saveSettings(); }
    renderMine();
    toast(A && A.settings.wifiOnly ? '仅 Wi-Fi 下载' : '允许移动网络下载');
    return;
  }

  if (act === 'dir') {
    var d = hasNative && XS.dlDir ? XS.dlDir() : 'Download/XSjiasu';
    copyText(d);
    toast('目录已复制：' + d);
    return;
  }

  if (act === 'token') { openGhToken(); return; }

  if (act === 'rate') {
    (async function () {
      var gh = window.XSGH;
      if (!gh) return;
      var r = await gh.rateLimit({
        get: async function (u, h, t) {
          var x = await request('GET', u, h, null, t || 20);
          return { code: x.code, body: x.body, headers: x.headers || {} };
        }
      });
      if (!r) { toast('额度查询失败'); return; }
      toast('剩余 ' + r.remaining + ' / ' + r.limit + ' 次');
    })();
    return;
  }
}

/* 主题与外观面板 */
function openThemeSheet() {
  var T = window.XSTheme;
  if (!T) { toast('主题模块未加载'); return; }

  var sh = document.createElement('div');
  sh.className = 'sheet on';
  sh.innerHTML = '<div class="sheet-in">' +
    '<h3>主题与外观</h3>' +
    '<div class="section-title" style="margin-top:4px">主题配色</div>' +
    '<div class="swatches">' + T.paletteSwatches() + '</div>' +
    '<div class="section-title">外观模式</div>' + T.modeSeg() +
    '<div class="section-title">玻璃效果</div>' + T.glassSeg() +
    '<div class="section-title">效果预览</div>' +
    '<div class="list-card">' +
      '<div class="row" style="background:var(--fill)">' +
        '<div class="row-icon emoji">🎨</div>' +
        '<div class="row-meta"><div class="row-title">就这样</div>' +
        '<div class="row-sub">配色、圆角、模糊都会立即生效</div></div>' +
      '</div>' +
    '</div>' +
    '<div style="height:16px"></div>' +
    '<button class="btn-primary" id="themeClose" style="width:100%">完成</button>' +
    '</div>';

  document.body.appendChild(sh);
  T.bindSheet(sh);

  sh.addEventListener('click', function (e) {
    if (e.target === sh || e.target.id === 'themeClose') {
      sh.remove();
      renderMine();
    }
  });
}

/* ===================== 返回键 / 外部拉起 ===================== */

window.XS_BACK = function () {
  if (currentPage !== 'parse') { switchPage('parse'); return true; }
  var res = $('#parseResult');
  if (res && res.innerHTML.trim()) {
    res.innerHTML = '';
    return true;
  }
  return false;
};

window.XS_PULL = function () {
  var shared = '';
  try { if (hasNative && XS.takeShared) shared = XS.takeShared() || ''; } catch (e) {}
  if (!shared) return;
  $('#linkInput').value = shared;
  $('#btnClear').hidden = false;
  switchPage('parse');
  doParse();
};

/* ===================== 初始化 ===================== */

var SAMPLES = {
  quark:'https://pan.quark.cn/s/xxxxxx 提取码 1234',
  aliyun:'https://www.alipan.com/s/xxxxxx',
  pan123:'https://www.123pan.com/s/xxxxxx',
  tianyi:'https://cloud.189.cn/t/xxxxxx',
  baidu:'https://pan.baidu.com/s/xxxxxx',
  github:'https://github.com/caz0203/XSjiasu'
};

function bind() {
  // 底部导航
  $$('.nav-item').forEach(function(b){
    b.addEventListener('click', function(){
      var p = b.getAttribute('data-page');
      switchPage(p);
      if (p === 'mine') renderMine();
      if (p === 'cloud') renderCloud();
      if (p === 'transfers') renderTransfers();
    });
  });

  // 解析
  $('#btnParse').addEventListener('click', doParse);
  $('#linkInput').addEventListener('input', function(){
    $('#btnClear').hidden = !$('#linkInput').value.length;
  });
  $('#btnClear').addEventListener('click', function(){
    $('#linkInput').value = '';
    $('#btnClear').hidden = true;
    $('#parseResult').innerHTML = '';
    $('#linkInput').focus();
  });
  $('#btnPasteTop').addEventListener('click', function(){
    var t = clipboardText();
    if (!t) { toast('剪贴板为空'); return; }
    $('#linkInput').value = t;
    $('#btnClear').hidden = false;
    if (pickUrl(t)) doParse();
    else toast('已粘贴');
  });

  $$('.chip').forEach(function(c){
    c.addEventListener('click', function(){
      var k = c.getAttribute('data-sample');
      $('#linkInput').value = SAMPLES[k] || '';
      $('#btnClear').hidden = false;
      doParse();
    });
  });


  // 资源页
  var bs = $("#btnSearch");
  if (bs) bs.addEventListener("click", function () {
    var kw = $("#searchInput").value.trim();
    if (window.XSResUI) XSResUI.runSearch(kw);
  });
  var si = $("#searchInput");
  if (si) {
    si.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); var kw = si.value.trim(); if (window.XSResUI) XSResUI.runSearch(kw); }
    });
    si.addEventListener("input", function () {
      var c = $("#btnClearSearch"); if (c) c.hidden = !si.value.length;
    });
  }
  var cs = $("#btnClearSearch");
  if (cs) cs.addEventListener("click", function () {
    $("#searchInput").value = ""; cs.hidden = true; $("#searchResult").innerHTML = "";
  });

  // 社区页
  var gs = $("#btnGhSearch");
  if (gs) gs.addEventListener("click", function () { doGhSearch(true); });
  var gi = $("#ghInput");
  if (gi) gi.addEventListener("keydown", function (e) {
    if (e.key === "Enter") { e.preventDefault(); doGhSearch(true); }
  });
  $$("[data-gh-tab]").forEach(function (b) {
    b.addEventListener("click", function () {
      $$("[data-gh-tab]").forEach(function (x) { x.classList.remove("active"); });
      b.classList.add("active");
      ghTab = b.getAttribute("data-gh-tab");
      if ($("#ghInput").value.trim()) doGhSearch(true);
    });
  });
  var t1 = $("#btnGhToken"); if (t1) t1.addEventListener("click", openGhToken);
  var t2 = $("#btnGhToken2"); if (t2) t2.addEventListener("click", openGhToken);
  var bs = $('#btnSearch');
  if (bs) bs.addEventListener('click', function () { doGhSearch(true); });
  var si = $('#searchInput');
  if (si) si.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); doGhSearch(true); }
  });
  $$('[data-gh-tab]').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('[data-gh-tab]').forEach(function (x) { x.classList.remove('active'); });
      b.classList.add('active');
      ghTab = b.getAttribute('data-gh-tab');
      if ($('#searchInput').value.trim()) doGhSearch(true);
    });
  });
}


function injectNavIcons() {
  var icons = window.NAV_ICONS || {};
  $$('.nav-icon').forEach(function(el){
    var k = el.getAttribute('data-icon');
    var body = icons[k];
    if (!body) return;
    el.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">' +
      body + '</svg>';
  });
}

function boot() {
  window.__xsRequest = request;
  window.__xsToast = toast;

  if (window.XSResUI) {
    XSResUI.goParse = function () { switchPage('parse'); doParse(); };
    XSResUI.githubSearch = function (kw) {
      var gi = $('#ghInput'); if (gi) gi.value = kw;
      var s = $('#searchInput'); if (s) s.value = kw;
      switchPage('gh');
      doGhSearch(true);
    };
    XSResUI.navToGh = function () { switchPage('gh'); };
  }

  if (window.XSTheme) XSTheme.init();
  if (window.XSAccel) XSAccel.installBinHook();

  injectNavIcons();
  bind();
  switchPage('parse');
  renderMine();
  if (window.XSResUI) XSResUI.init();

  var shared = '';
  try { if (hasNative && XS.takeShared) shared = XS.takeShared() || ''; } catch (e) {}
  if (shared) {
    $('#linkInput').value = shared;
    $('#btnClear').hidden = false;
    setTimeout(doParse, 200);
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();

})();
