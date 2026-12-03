/* GitHub 社区增强 · 移植自 XSjiasu（iOS）LHGithubPro
 * 参照：ZLGithubClient / SwiftyGitClient / SwiftHub
 *
 * 能力：仓库搜索（分页）、用户搜索、代码搜索、用户主页、仓库详情、
 *      文件树浏览、分支列表、Release、raw 直链
 * 全部走 GitHub REST v3；带 Token 时额度更高
 */
(function (root) {
'use strict';

var API = 'https://api.github.com';
var token = '';

try { token = localStorage.getItem('xs.gh.token') || ''; } catch (e) {}

function setToken(t) {
  token = String(t || '').trim();
  try {
    if (token) localStorage.setItem('xs.gh.token', token);
    else localStorage.removeItem('xs.gh.token');
  } catch (e) {}
}
function getToken() { return token; }

function headers() {
  var h = {
    'Accept': 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28'
  };
  if (token) h['Authorization'] = 'Bearer ' + token;
  return h;
}

/* ---------- 分页：严格按 Link 头取 rel="next" ---------- */

function nextPage(linkHeader) {
  if (!linkHeader) return 0;
  var m = /[?&]page=(\d+)[^>]*>;\s*rel="next"/.exec(String(linkHeader));
  return m ? Number(m[1]) : 0;
}

async function apiGet(net, path, timeoutSec) {
  var url = path.indexOf('http') === 0 ? path : (API + path);
  var r = await net.get(url, headers(), timeoutSec || 25);
  var body = null;
  try { body = r && r.body ? JSON.parse(r.body) : null; } catch (e) { body = null; }
  return {
    ok: !!(r && r.code >= 200 && r.code < 300),
    code: r ? r.code : -1,
    data: body,
    link: r && r.headers ? (r.headers.Link || r.headers.link || '') : ''
  };
}

/* ---------- 搜索 ---------- */

async function searchRepos(net, q, page, sort) {
  var p = page || 1;
  var s = sort || 'stars';
  var r = await apiGet(net, '/search/repositories?q=' + encodeURIComponent(q) +
    '&sort=' + s + '&order=desc&per_page=20&page=' + p);
  if (!r.ok || !r.data) return { ok: false, error: errText(r), items: [], next: 0 };
  return {
    ok: true,
    items: (r.data.items || []).map(function (it) {
      return {
        full: it.full_name,
        name: it.name,
        owner: it.owner ? it.owner.login : '',
        avatar: it.owner ? it.owner.avatar_url : '',
        desc: it.description || '',
        stars: it.stargazers_count || 0,
        forks: it.forks_count || 0,
        lang: it.language || '',
        updated: String(it.updated_at || '').slice(0, 10),
        isRepo: true
      };
    }),
    total: r.data.total_count || 0,
    next: nextPage(r.link)
  };
}

async function searchUsers(net, q, page) {
  var p = page || 1;
  var r = await apiGet(net, '/search/users?q=' + encodeURIComponent(q) +
    '&per_page=20&page=' + p);
  if (!r.ok || !r.data) return { ok: false, error: errText(r), items: [], next: 0 };
  return {
    ok: true,
    items: (r.data.items || []).map(function (it) {
      return {
        login: it.login,
        avatar: it.avatar_url,
        html: it.html_url,
        isUser: true
      };
    }),
    total: r.data.total_count || 0,
    next: nextPage(r.link)
  };
}

async function searchCode(net, q, page) {
  var p = page || 1;
  var r = await apiGet(net, '/search/code?q=' + encodeURIComponent(q) +
    '&per_page=20&page=' + p);
  if (!r.ok || !r.data) return { ok: false, error: errText(r), items: [], next: 0 };
  return {
    ok: true,
    items: (r.data.items || []).map(function (it) {
      return {
        name: it.name,
        path: it.path,
        repo: it.repository ? it.repository.full_name : '',
        html: it.html_url,
        isCode: true
      };
    }),
    total: r.data.total_count || 0,
    next: nextPage(r.link)
  };
}

/* ---------- 仓库 ---------- */

async function repoInfo(net, full) {
  var r = await apiGet(net, '/repos/' + full);
  if (!r.ok || !r.data) return { ok: false, error: errText(r) };
  var d = r.data;
  return {
    ok: true,
    repo: {
      full: d.full_name,
      name: d.name,
      owner: d.owner ? d.owner.login : '',
      avatar: d.owner ? d.owner.avatar_url : '',
      desc: d.description || '',
      stars: d.stargazers_count || 0,
      forks: d.forks_count || 0,
      issues: d.open_issues_count || 0,
      lang: d.language || '',
      license: d.license ? d.license.spdx_id : '',
      branch: d.default_branch || 'HEAD',
      updated: String(d.updated_at || '').slice(0, 10),
      size: d.size || 0,
      topics: d.topics || []
    }
  };
}

async function repoContents(net, full, path, ref) {
  var url = '/repos/' + full + '/contents' + (path ? '/' + path : '');
  if (ref) url += '?ref=' + encodeURIComponent(ref);
  var r = await apiGet(net, url);
  if (!r.ok || !r.data) return { ok: false, error: errText(r) };
  if (!Array.isArray(r.data)) {
    return { ok: true, single: true, items: [], file: r.data };
  }
  var items = r.data.map(function (f) {
    return {
      name: f.name,
      path: f.path,
      folder: f.type === 'dir',
      size: f.size || 0,
      direct: f.download_url || '',
      sha: f.sha
    };
  });
  items.sort(function (a, b) { return (b.folder ? 1 : 0) - (a.folder ? 1 : 0); });
  return { ok: true, items: items };
}

async function repoBranches(net, full) {
  var r = await apiGet(net, '/repos/' + full + '/branches?per_page=100');
  if (!r.ok || !Array.isArray(r.data)) return { ok: false, error: errText(r), items: [] };
  return {
    ok: true,
    items: r.data.map(function (b) {
      return { name: b.name, sha: b.commit ? b.commit.sha : '' };
    })
  };
}

async function repoReleases(net, full) {
  var r = await apiGet(net, '/repos/' + full + '/releases?per_page=10');
  if (!r.ok || !Array.isArray(r.data)) return { ok: false, error: errText(r), items: [] };
  var items = [];
  r.data.forEach(function (rel) {
    (rel.assets || []).forEach(function (a) {
      items.push({
        name: a.name,
        size: a.size || 0,
        time: String(rel.published_at || '').slice(0, 10),
        direct: a.browser_download_url,
        tag: rel.tag_name || ''
      });
    });
  });
  return { ok: true, items: items };
}

async function readme(net, full) {
  var r = await apiGet(net, '/repos/' + full + '/readme');
  if (!r.ok || !r.data) return { ok: false, text: '' };
  var b64 = String(r.data.content || '').replace(/\n/g, '');
  var text = '';
  try { text = decodeURIComponent(escape(atob(b64))); } catch (e) { text = ''; }
  return { ok: true, text: text, name: r.data.name || 'README.md' };
}

/* ---------- 用户 ---------- */

async function userInfo(net, login) {
  var r = await apiGet(net, '/users/' + login);
  if (!r.ok || !r.data) return { ok: false, error: errText(r) };
  var d = r.data;
  return {
    ok: true,
    user: {
      login: d.login,
      name: d.name || '',
      avatar: d.avatar_url,
      bio: d.bio || '',
      company: d.company || '',
      location: d.location || '',
      followers: d.followers || 0,
      following: d.following || 0,
      repos: d.public_repos || 0,
      html: d.html_url,
      isOrg: d.type === 'Organization'
    }
  };
}

async function userRepos(net, login, page) {
  var p = page || 1;
  var r = await apiGet(net, '/users/' + login + '/repos?per_page=20&page=' + p + '&sort=updated');
  if (!r.ok || !Array.isArray(r.data)) return { ok: false, error: errText(r), items: [], next: 0 };
  return {
    ok: true,
    items: r.data.map(function (it) {
      return {
        full: it.full_name,
        name: it.name,
        desc: it.description || '',
        stars: it.stargazers_count || 0,
        lang: it.language || '',
        updated: String(it.updated_at || '').slice(0, 10),
        isRepo: true
      };
    }),
    next: nextPage(r.link)
  };
}

/* ---------- 我的 ---------- */

async function myStarred(net, page) {
  var p = page || 1;
  var r = await apiGet(net, '/user/starred?per_page=20&page=' + p);
  if (!r.ok || !Array.isArray(r.data)) return { ok: false, error: errText(r), items: [], next: 0 };
  return {
    ok: true,
    items: r.data.map(function (it) {
      return {
        full: it.full_name,
        name: it.name,
        desc: it.description || '',
        stars: it.stargazers_count || 0,
        lang: it.language || '',
        isRepo: true
      };
    }),
    next: nextPage(r.link)
  };
}

async function star(net, full, on) {
  var url = API + '/user/starred/' + full;
  var r = await net.request(on ? 'PUT' : 'DELETE', url,
    headers(), on ? ' {"starred":true}'.trim() : null, 25);
  return { ok: r && (r.code === 204 || r.code === 200), code: r ? r.code : -1 };
}

async function rateLimit(net) {
  var r = await apiGet(net, '/rate_limit');
  if (!r.ok || !r.data) return null;
  var c = r.data.resources && r.data.resources.core;
  return c ? { limit: c.limit, remaining: c.remaining, reset: c.reset } : null;
}

function errText(r) {
  if (!r) return '请求失败';
  if (r.code === 403) return 'GitHub 接口限流（403），配置 Token 可提升额度';
  if (r.code === 404) return '未找到（404）';
  if (r.code === 401) return 'Token 无效（401）';
  if (r.data && r.data.message) return r.data.message;
  return 'HTTP ' + r.code;
}

root.XSGH = {
  setToken: setToken,
  getToken: getToken,
  headers: headers,
  searchRepos: searchRepos,
  searchUsers: searchUsers,
  searchCode: searchCode,
  repoInfo: repoInfo,
  repoContents: repoContents,
  repoBranches: repoBranches,
  repoReleases: repoReleases,
  readme: readme,
  userInfo: userInfo,
  userRepos: userRepos,
  myStarred: myStarred,
  star: star,
  rateLimit: rateLimit
};

})(window);
