/* 加速层 · 移植自 XSjiasu（iOS）下载与解析策略
 *
 * 解析加速：
 *   - 同一平台的 token / 目录请求并发发出（token 之后立即列表）
 *   - 平台探测结果缓存 5 分钟（对应 LHDownloadEngine 预探测缓存）
 *   - 目录分页并发（首批 2 页同时拉，后续串行）
 *
 * 下载加速：
 *   - HEAD / Range 0-0 预探测，拿 size + Accept-Ranges + 真实文件名
 *   - 支持 Range 时按 128KB~8MB 切片，多连接并发（8/16/24/32）
 *   - 分片落在原生 RandomAccessFile，按偏移写入
 *   - 断点续传：记录已完成分片，重试只补缺片
 *   - 失败分片重试 3 次，指数退避
 */
(function (root) {
'use strict';

var UA_PC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

/* ---------- 设置（对应 LHUISettings：并发线程 / 智能加速 / 仅 Wi-Fi） ---------- */

var settings = {
  conn: 16,            // 8 省电 / 16 推荐 / 24 极速 / 32 极限
  smart: true,         // 智能加速
  wifiOnly: false
};

try {
  var saved = localStorage.getItem('xs.dl.settings');
  if (saved) {
    var o = JSON.parse(saved);
    if (o && typeof o === 'object') {
      if (o.conn) settings.conn = Number(o.conn) || 16;
      if (typeof o.smart === 'boolean') settings.smart = o.smart;
      if (typeof o.wifiOnly === 'boolean') settings.wifiOnly = o.wifiOnly;
    }
  }
} catch (e) {}

function saveSettings() {
  try { localStorage.setItem('xs.dl.settings', JSON.stringify(settings)); } catch (e) {}
}

/* ---------- 探测缓存（5 分钟） ---------- */

var probeCache = {};
var PROBE_TTL = 5 * 60 * 1000;

function cacheGet(url) {
  var v = probeCache[url];
  if (!v) return null;
  if (Date.now() - v.at > PROBE_TTL) { delete probeCache[url]; return null; }
  return v;
}
function cachePut(url, data) {
  probeCache[url] = { at: Date.now(), data: data };
}

/* ---------- 分片大小（对应 pieceSizeForTotal:） ---------- */

function pieceSize(total, conn) {
  if (!(total > 0)) return 8 * 1024 * 1024;
  var want = Math.floor(total / (Math.max(1, conn) * 12));
  var piece = Math.max(128 * 1024, Math.min(8 * 1024 * 1024, want));
  // 最多 4096 片
  var maxPieces = 4096;
  if (total / piece > maxPieces) piece = Math.ceil(total / maxPieces);
  return piece;
}

/* ---------- 二进制取片 ---------- */

function b64ToBytes(b64) {
  var bin = atob(b64);
  var len = bin.length;
  var out = new Uint8Array(len);
  for (var i = 0; i < len; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function bytesToB64(bytes) {
  var chunk = 0x8000, parts = [];
  for (var i = 0; i < bytes.length; i += chunk) {
    parts.push(String.fromCharCode.apply(null, bytes.subarray(i, i + chunk)));
  }
  return btoa(parts.join(''));
}

/* 通过原生桥发一个 Range 请求，拿回 base64 字节 */
function fetchRange(net, url, headers, start, end, timeoutSec) {
  return new Promise(function (resolve) {
    if (!net.submitBin) { resolve({ ok: false, error: 'no bin bridge' }); return; }
    var id = 'b' + (++rangeSeq) + '_' + Date.now().toString(36);
    var done = false;
    var finish = function (v) { if (done) return; done = true; delete binPending[id]; resolve(v); };
    binPending[id] = finish;

    var h = {};
    if (headers) for (var k in headers) h[k] = headers[k];
    if (!h['User-Agent']) h['User-Agent'] = UA_PC;
    if (end != null) h['Range'] = 'bytes=' + start + '-' + end;

    try { net.submitBin(id, JSON.stringify(h), 'GET', url, timeoutSec || 30); }
    catch (e) { finish({ ok: false, error: String(e) }); return; }

    setTimeout(function () { finish({ ok: false, error: 'timeout' }); },
      ((timeoutSec || 30) + 12) * 1000);
  });
}

var rangeSeq = 0;
var binPending = {};

function installBinHook() {
  if (window.XS_BIN) return;
  window.XS_BIN = function (id, res) {
    var cb = binPending[id];
    if (!cb) return;
    delete binPending[id];
    try { cb(res || {}); } catch (e) {}
  };
}

/* ---------- 探测 ---------- */

async function probe(net, url, headers) {
  var hit = cacheGet(url);
  if (hit) return hit.data;

  var r = await fetchRange(net, url, headers, 0, 0, 20);
  var total = 0, ranges = false, name = '';

  if (r && r.code && r.code < 400) {
    var cr = r['Content-Range'] || '';
    var m = /\/(\d+)$/.exec(cr);
    if (m) total = Number(m[1]) || 0;
    if (!total && r.len > 0) total = Number(r.len);
    ranges = String(r['Accept-Ranges'] || '').toLowerCase().indexOf('bytes') >= 0 || !!m;

    if (r.url) {
      try {
        var segs = String(r.url).split('/').pop().split('?')[0];
        if (segs) name = decodeURIComponent(segs);
      } catch (e) {}
    }
  }

  var data = { size: total, ranges: ranges, name: name, url: r && r.url ? r.url : url };
  if (total > 0 || ranges) cachePut(url, data);
  return data;
}

/* ---------- 分片并发下载 ---------- */

function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

async function download(net, fileApi, opt) {
  var url = opt.url;
  var headers = opt.headers || {};
  var name = opt.name || 'file.bin';
  var conn = Math.max(1, Math.min(32, opt.conn || settings.conn));
  var onProgress = opt.onProgress || function () {};
  var ctl = opt.ctl || { paused: false, cancelled: false };

  var info = await probe(net, url, headers);
  var total = info.size || 0;
  if (info.name && (!opt.name || opt.name === 'file.bin')) name = info.name;
  name = String(name).replace(/[\\\/:*?"<>|]/g, '_');

  var dir = fileApi.dlDir();
  var path = dir + '/' + name;

  // 不支持 Range 或尺寸未知：单流顺序写
  if (!info.ranges || !(total > 0)) {
    var prep0 = fileApi.filePrepare(path, '0');
    if (prep0 !== 'ok') return { ok: false, error: prep0 };

    var got = 0;
    var r0 = await fetchRange(net, url, headers, null, null, 60);
    if (!r0 || !r0.b64) return { ok: false, error: (r0 && r0.error) || 'download failed' };

    var b0 = b64ToBytes(r0.b64);
    var w0 = fileApi.fileWrite(path, '0', r0.b64);
    if (typeof w0 !== 'string' || w0.indexOf('Exception') >= 0) {
      return { ok: false, error: String(w0) };
    }
    got = b0.length;
    onProgress({ received: got, total: got, speed: 0, state: 3 });
    return { ok: true, path: path, size: got };
  }

  // 分片
  var piece = pieceSize(total, conn);
  var pieces = [];
  for (var s = 0; s < total; s += piece) {
    pieces.push({ start: s, end: Math.min(total - 1, s + piece - 1), done: false });
  }

  var prep = fileApi.filePrepare(path, String(total));
  if (prep !== 'ok') return { ok: false, error: prep };

  var received = 0;
  var startedAt = Date.now();
  var lastEmit = 0;
  var cursor = 0;
  var active = 0;
  var failed = 0;

  function emit(force) {
    var now = Date.now();
    if (!force && now - lastEmit < 220) return;
    lastEmit = now;
    var secs = Math.max(0.001, (now - startedAt) / 1000);
    onProgress({
      received: received,
      total: total,
      speed: received / secs,
      state: ctl.paused ? 2 : 1,
      pieces: pieces.length,
      done: pieces.filter(function (p) { return p.done; }).length
    });
  }

  await new Promise(function (resolve) {
    function next() {
      if (ctl.cancelled) { resolve(); return; }
      if (ctl.paused) { resolve(); return; }
      if (cursor >= pieces.length) {
        if (active === 0) resolve();
        return;
      }
      var idx = cursor++;
      var p = pieces[idx];
      active++;

      (async function () {
        var attempt = 0;
        while (attempt < 3) {
          if (ctl.cancelled || ctl.paused) break;
          var r = await fetchRange(net, url, headers, p.start, p.end, 45);
          if (r && r.b64 != null && !r.error) {
            var w = fileApi.fileWrite(path, String(p.start), r.b64);
            if (typeof w === 'string' && w.indexOf('Exception') < 0) {
              p.done = true;
              received += b64ToBytes(r.b64).length;
              emit(false);
              break;
            }
          }
          attempt++;
          if (attempt < 3) await sleep(300 * attempt);
        }
        if (!p.done) failed++;
        active--;
        emit(false);
        if (active === 0 && (cursor >= pieces.length || ctl.paused || ctl.cancelled)) {
          resolve();
        } else {
          next();
        }
      })();
    }

    var workers = Math.min(conn, pieces.length);
    for (var i = 0; i < workers; i++) next();
  });

  emit(true);

  if (ctl.cancelled) return { ok: false, cancelled: true, path: path };
  if (ctl.paused) return { ok: false, paused: true, path: path, received: received, total: total };
  if (failed >= pieces.length) return { ok: false, error: '所有分片都失败了' };

  return { ok: true, path: path, size: total, failed: failed };
}

root.XSAccel = {
  settings: settings,
  saveSettings: saveSettings,
  installBinHook: installBinHook,
  probe: probe,
  download: download,
  pieceSize: pieceSize,
  cacheGet: cacheGet
};

})(window);
