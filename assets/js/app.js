/* ==========================================================
   remember-cpa · 应用逻辑
   纯静态 · 零依赖 · 原生 JS
   ========================================================== */
(function () {
  'use strict';

  var SUBJECTS = [window.DATA_ACC, window.DATA_AUD, window.DATA_FIN,
                  window.DATA_TAX, window.DATA_LAW, window.DATA_STR];
  var ALL = [];
  var BY_ID = {};
  SUBJECTS.forEach(function (s) {
    s.concepts.forEach(function (c) {
      c.subject = s.id;
      c.subjectName = s.name;
      c.accent = s.accent;
      ALL.push(c);
      BY_ID[c.id] = c;
    });
  });
  var PATH = window.DATA_PATH;

  var K_PROG = 'rcpa_prog_v1';
  var K_AUTH = 'rcpa_auth_v1';
  var K_NOTICE = 'rcpa_notice_v1';

  var U_HASH = 'ywrfq2';
  var P_HASH = '1b531wb';
  function hash(s) {
    var x = 5381;
    for (var i = 0; i < s.length; i++) { x = (((x << 5) + x) + s.charCodeAt(i)) >>> 0; }
    return x.toString(36);
  }

  function load(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var PROG = load(K_PROG, {});
  var bound = false;

  function $(s, r) { return (r || document).querySelector(s); }
  function stars(n) { var s = ''; for (var i = 0; i < 5; i++) s += i < n ? '★' : '☆'; return s; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function cut(s, n) { return s.length > n ? s.slice(0, n) + '…' : s; }

  /* ---------------- 关联网络 SVG ---------------- */
  function netSVG(center, links) {
    var W = 680, H = 340, cx = W / 2, cy = H / 2;
    var Rx = 214, Ry = 106;
    var n = links.length;
    var NW = 132, NH = 38;   /* 周围节点尺寸 */
    var out = '<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg">';
    out += '<defs>';
    out += '<radialGradient id="cgrad"><stop offset="0%" stop-color="#1f6154"/><stop offset="100%" stop-color="#0c2823"/></radialGradient>';
    out += '</defs>';

    var pts = [];
    for (var i = 0; i < n; i++) {
      var ang = -Math.PI / 2 + i * (2 * Math.PI / n);
      pts.push({ x: cx + Math.cos(ang) * Rx, y: cy + Math.sin(ang) * Ry, l: links[i] });
    }

    /* 连线 */
    pts.forEach(function (p) {
      out += '<line x1="' + cx + '" y1="' + cy + '" x2="' + p.x.toFixed(1) + '" y2="' + p.y.toFixed(1) +
        '" stroke="rgba(110,200,180,.26)" stroke-width="1.1" stroke-dasharray="3 4"/>';
    });

    /* 周围节点：圆角矩形，长名自动换两行 */
    pts.forEach(function (p) {
      var t = p.l.term;
      var lines, h;
      if (t.length <= 8) { lines = [t]; h = 38; }
      else {
        var idx = t.indexOf('与');
        if (idx > 0 && idx < t.length - 1 && idx <= 9) {
          lines = [t.slice(0, idx + 1), t.slice(idx + 1)];
        } else {
          lines = [t.slice(0, 7), t.slice(7, 15) + (t.length > 15 ? '…' : '')];
        }
        h = 48;
      }
      var x = p.x - NW / 2, y = p.y - h / 2;
      out += '<g class="node" data-go="#/concept/' + p.l.id + '">';
      out += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + NW + '" height="' + h +
        '" rx="10" fill="rgba(9,26,22,.96)" stroke="rgba(110,200,180,.38)" stroke-width="1.1"/>';
      if (lines.length === 1) {
        out += '<text class="nnod" x="' + p.x.toFixed(1) + '" y="' + (p.y + 4).toFixed(1) +
          '" text-anchor="middle">' + esc(lines[0]) + '</text>';
      } else {
        out += '<text class="nnod" x="' + p.x.toFixed(1) + '" y="' + (p.y - 5).toFixed(1) +
          '" text-anchor="middle">' + esc(lines[0]) + '</text>';
        out += '<text class="nnod" x="' + p.x.toFixed(1) + '" y="' + (p.y + 11).toFixed(1) +
          '" text-anchor="middle">' + esc(lines[1]) + '</text>';
      }
      out += '</g>';
    });

    /* 中心节点 */
    out += '<circle cx="' + cx + '" cy="' + cy + '" r="52" fill="url(#cgrad)" stroke="rgba(240,180,41,.6)" stroke-width="1.5"/>';
    out += '<circle cx="' + cx + '" cy="' + cy + '" r="58" fill="none" stroke="rgba(240,180,41,.16)" stroke-width="1"/>';
    out += '<text class="ncenter" x="' + cx + '" y="' + (cy + 5) + '" text-anchor="middle">' + esc(cut(center, 6)) + '</text>';

    out += '</svg>';
    return out;
  }

  /* ---------------- 首页 ---------------- */
  function renderHome() {
    var out = '';
    out += '<section class="hero">';
    out += '<h1>CPA 概念记忆</h1>';
    out += '<p class="sub">量变到质变的过程 需要的不是天赋 而是坚持和耐心</p>';
    out += '<p class="dash">—— 坚持就是胜利</p>';
    out += '<div class="meta"><span class="chip">六科 · ' + ALL.length + ' 个核心概念</span>' +
      '<span class="chip">定义 + 理解 + 关联</span><span class="chip">概念网络可跳转</span>' +
      '<span class="chip">最佳学习路径</span></div>';
    out += '</section>';

    /* 搜索 */
    out += '<div class="searchbox" style="margin:0 auto 8px;max-width:520px;padding:10px 16px">';
    out += '<input type="text" id="homeSearch" placeholder="搜概念 / 关键词，如「控制」「价内税」「表见代理」…" style="width:100%">';
    out += '</div>';
    out += '<div id="searchResults"></div>';

    /* 六科 */
    out += '<section class="sec"><div class="sec-h"><h2>六科概念库</h2><span class="hint">点进去，看每个概念的「定义 + 关联」</span></div>';
    out += '<div class="subj-grid">';
    SUBJECTS.forEach(function (s) {
      out += '<div class="subj" style="--sc:' + s.accent + '" data-go="#/subject/' + s.id + '">';
      out += '<div class="s-top"><span class="s-name">' + s.name + '</span><span class="s-en">' + s.en + '</span></div>';
      out += '<p class="s-desc">' + s.intro.replace(/<[^>]+>/g, '').slice(0, 56) + '…</p>';
      out += '<div class="s-meta"><span><b>' + s.concepts.length + '</b> 个概念</span>';
      out += '<span>' + s.concepts.filter(function (c) { return c.links && c.links.length; }).length + ' 条关联</span></div>';
      out += '</div>';
    });
    out += '</div></section>';

    /* 学习路径 */
    out += '<section class="sec"><div class="sec-h"><h2>最佳学习路径</h2><span class="hint">顺序错了，会在最难的地方卡死</span></div>';
    out += '<div class="block essence"><h2><span class="ic">路</span>为什么是这个顺序</h2><p>' + PATH.principle + '</p></div>';
    out += '<div class="pathline" style="margin-top:18px">';
    PATH.stages.forEach(function (st) {
      out += '<div class="pstep" data-n="' + st.n + '" style="--sc:' + st.accent + '">';
      out += '<div class="ph"><h4>' + st.name + '</h4><span class="pn">' + st.subj + ' · ' + st.hours + '</span></div>';
      out += '<p>' + st.why + '</p>';
      out += '<div class="ptags">';
      st.points.forEach(function (p) { out += '<span class="chip">' + p + '</span>'; });
      out += '</div></div>';
    });
    out += '</div>';
    out += '<div class="btn-row"><a class="btn primary" href="#/path">看完整路径与三条记忆主线 →</a></div>';
    out += '</section>';

    /* 怎么用 */
    out += '<section class="sec"><div class="sec-h"><h2>怎么用这个站</h2></div>';
    out += '<div class="grid g2">';
    out += '<div class="mod"><div class="m-tag">第一步</div><h3>先读「定义」</h3><p>每个概念给一段贴合教材口径的定义。定义不是拿来背的，是拿来「划边界」的——边界清楚了，才知道什么情况适用它。</p></div>';
    out += '<div class="mod"><div class="m-tag">第二步</div><h3>再看「一句话理解」</h3><p>用大白话把这个概念翻译一遍。如果你能用这句话给别人讲明白，说明你真的懂了。</p></div>';
    out += '<div class="mod"><div class="m-tag">第三步</div><h3>顺着「关联」走</h3><p>每个概念都连着 2—3 个相关概念，可以点击跳转。概念不是孤岛，走一遍关联，等于复习了一遍。</p></div>';
    out += '<div class="mod"><div class="m-tag">第四步</div><h3>用「易混」自检</h3><p>每对易混概念都写清了区别。看完问自己：能不能不看答案，把区别讲出来？</p></div>';
    out += '</div></section>';

    return out;
  }

  /* ---------------- 科目页 ---------------- */
  function renderSubject(sid) {
    var s = SUBJECTS.filter(function (x) { return x.id === sid; })[0];
    if (!s) return render404();

    var out = '';
    out += '<div class="crumb"><a href="#/">首页</a> / ' + s.name + '</div>';
    out += '<div class="subhead"><h1 style="color:' + s.accent + '">' + s.name + ' · ' + s.en + '</h1>';
    out += '<div class="desc">' + s.intro + '</div></div>';
    out += '<div class="mini-stats"><span><b>' + s.concepts.length + '</b> 个概念</span>' +
      '<span><b>' + s.concepts.reduce(function (a, c) { return a + (c.links ? c.links.length : 0); }, 0) + '</b> 条关联</span></div>';

    out += '<div class="toolbar"><div class="searchbox"><input type="text" id="subSearch" placeholder="在本科目内搜索…"></div></div>';
    out += '<div class="cgrid" id="clist">';
    s.concepts.forEach(function (c) {
      var done = PROG[c.id] ? ' · <span style="color:var(--ok)">✓ 已掌握</span>' : '';
      out += '<div class="ccard" style="--sc:' + s.accent + '" data-concept="' + c.id + '" data-text="' + esc(c.term + ' ' + c.def + ' ' + (c.cat || '')) + '">';
      out += '<div class="ct">' + c.term + '<span class="en">' + (c.en || '') + '</span></div>';
      out += '<div class="cd">' + c.def.replace(/<[^>]+>/g, '') + '</div>';
      out += '<div class="cn">' + (c.cat || '') + ' · 关联 ' + (c.links ? c.links.length : 0) + ' 个' + done + '</div>';
      out += '</div>';
    });
    out += '</div>';
    return out;
  }

  /* ---------------- 概念详情 ---------------- */
  function renderConcept(cid) {
    var c = BY_ID[cid];
    if (!c) return render404();
    var s = SUBJECTS.filter(function (x) { return x.id === c.subject; })[0];

    var out = '';
    out += '<div class="crumb"><a href="#/">首页</a> / <a href="#/subject/' + s.id + '">' + s.name + '</a> / ' + esc(c.term) + '</div>';

    out += '<div class="term-h"><h1 style="color:' + s.accent + '">' + c.term + '</h1>';
    if (c.en) out += '<div class="en">' + c.en + '</div>';
    out += '<div class="row"><span class="cat">' + s.name + '</span>';
    if (c.cat) out += '<span class="cat">' + c.cat + '</span>';
    out += '<span class="cat">关联 ' + (c.links ? c.links.length : 0) + '</span></div></div>';

    /* 定义 */
    out += '<div class="defbox"><div class="lbl">教材口径 · 定义</div><div class="def">' + c.def + '</div></div>';

    /* 一句话理解 */
    out += '<div class="ess"><div class="lbl">一句话理解</div><div class="v">' + c.essence + '</div></div>';

    /* 关联网络 */
    var validLinks = (c.links || []).filter(function (l) { return BY_ID[l.to]; });
    if (validLinks.length) {
      out += '<div class="block" style="margin-top:22px"><h2><span class="ic">网</span>它和谁连在一起</h2>';
      var netLinks = validLinks.map(function (l) { return { id: l.to, term: BY_ID[l.to].term }; });
      out += '<div class="netwrap">' + netSVG(c.term, netLinks) + '</div>';
      out += '<div class="net-tip">↓ 关联关系（点击可跳转）</div>';
      out += '<div class="rel-list">';
      validLinks.forEach(function (l) {
        var t = BY_ID[l.to];
        out += '<div class="rel-item" data-go="#/concept/' + l.to + '">';
        out += '<div class="rn">' + t.term + '</div>';
        out += '<div class="rr">' + l.rel + '</div>';
        out += '</div>';
      });
      out += '</div></div>';
    }

    /* 易混 */
    if (c.confuse && c.confuse.length) {
      out += '<div class="block"><h2><span class="ic">辨</span>最容易混的地方</h2><div class="confuse">';
      c.confuse.forEach(function (x) {
        out += '<div class="cf"><div class="cf-h">';
        out += '<div class="cf-a">' + x.a + '</div><div class="cf-vs">VS</div><div class="cf-b">' + x.b + '</div>';
        out += '</div><div class="cf-d">' + x.d + '</div></div>';
      });
      out += '</div></div>';
    }

    /* 记忆 */
    if (c.mem) {
      out += '<div class="mem-box"><div class="lbl">记忆锚点</div><div class="v">' + c.mem + '</div></div>';
    }

    /* 操作 */
    out += '<div class="btn-row" style="margin-top:24px">';
    out += '<button class="btn ' + (PROG[c.id] ? '' : 'primary') + '" data-act="toggleMaster" data-concept="' + c.id + '">' +
      (PROG[c.id] ? '✓ 已掌握（点击取消）' : '标记为「已掌握」') + '</button>';
    out += '<a class="btn ghost" href="#/subject/' + s.id + '">← 回到' + s.name + '</a>';
    out += '</div>';

    return out;
  }

  /* ---------------- 路径页 ---------------- */
  function renderPath() {
    var out = '';
    out += '<div class="crumb"><a href="#/">首页</a> / 学习路径</div>';
    out += '<div class="subhead"><h1>最佳学习路径</h1>';
    out += '<div class="desc">' + PATH.principle + '</div></div>';

    /* 六科位置 */
    out += '<section class="sec"><div class="sec-h"><h2>六科在概念网络里的位置</h2></div>';
    out += '<div class="subj-grid">';
    PATH.position.forEach(function (p) {
      var s = SUBJECTS.filter(function (x) { return x.id === p.id; })[0];
      out += '<div class="subj" style="--sc:' + s.accent + '" data-go="#/subject/' + p.id + '">';
      out += '<div class="s-top"><span class="s-name">' + s.name + '</span><span class="s-en">' + p.role + '</span></div>';
      out += '<p class="s-desc">' + p.why + '</p>';
      out += '<div class="s-meta"><span>' + p.hours + '</span><span><b>' + s.concepts.length + '</b> 个概念</span></div>';
      out += '</div>';
    });
    out += '</div></section>';

    /* 七阶段 */
    out += '<section class="sec"><div class="sec-h"><h2>七个阶段：先地基，再结构，最后装修</h2></div>';
    out += '<div class="pathline">';
    PATH.stages.forEach(function (st) {
      out += '<div class="pstep" data-n="' + st.n + '" style="--sc:' + st.accent + '">';
      out += '<div class="ph"><h4>' + st.name + '</h4><span class="pn">' + st.subj + ' · ' + st.hours + '</span></div>';
      out += '<p>' + st.why + '</p>';
      out += '<div class="ptags">';
      st.points.forEach(function (p) { out += '<span class="chip">' + p + '</span>'; });
      out += '</div>';
      out += '<p style="margin-top:8px;color:var(--ok);font-size:12.5px">✓ 学完能做到：' + st.output + '</p>';
      out += '</div>';
    });
    out += '</div></section>';

    /* 三条主线 */
    out += '<section class="sec"><div class="sec-h"><h2>三条记忆主线</h2><span class="hint">跨科目串联，是理解记忆的关键</span></div>';
    PATH.threads.forEach(function (th) {
      out += '<div class="block"><h2><span class="ic">线</span>' + th.name + '</h2>';
      out += '<p style="font-size:13.5px;color:var(--txt-2);margin:0 0 14px">' + th.desc + '</p>';
      out += '<div class="rel-list">';
      th.chain.forEach(function (x) {
        var c = BY_ID[x.c];
        if (!c) return;
        out += '<div class="rel-item" data-go="#/concept/' + x.c + '">';
        out += '<div class="rn">' + x.s + ' · ' + c.term + '</div>';
        out += '<div class="rr">' + x.t + '</div></div>';
      });
      out += '</div></div>';
    });
    out += '</section>';

    /* 建议 */
    out += '<section class="sec"><div class="sec-h"><h2>五条学习建议</h2></div>';
    out += '<div class="grid g2">';
    PATH.tips.forEach(function (t, i) {
      out += '<div class="mod"><div class="m-tag">建议 ' + (i + 1) + '</div><h3 style="font-size:16px">' + t.t + '</h3><p>' + t.d + '</p></div>';
    });
    out += '</div></section>';

    return out;
  }

  function render404() {
    return '<div class="empty"><div class="big">404</div>没找到这个页面。<br><br><a class="btn primary" href="#/">回首页</a></div>';
  }

  /* ---------------- 路由 ---------------- */
  var app = null;

  function route() {
    var hash = location.hash || '#/';
    var parts = hash.replace(/^#\/?/, '').split('/');
    var page = parts[0] || '';
    var html = '';

    if (page === '') html = renderHome();
    else if (page === 'subject') html = renderSubject(parts[1]);
    else if (page === 'concept') html = renderConcept(parts[1]);
    else if (page === 'path') html = renderPath();
    else html = render404();

    app.innerHTML = html;

    document.querySelectorAll('.nav a').forEach(function (a) {
      var href = a.getAttribute('href');
      var on = false;
      if (page === '') on = (href === '#/');
      else if (page === 'subject') on = (href === '#/subject/' + parts[1]);
      else on = (href === '#/' + page);
      a.classList.toggle('on', on);
    });

    updateMiniProgress();
    window.scrollTo(0, 0);
  }

  function updateMiniProgress() {
    var n = $('#progMini');
    if (n) n.textContent = '已掌握 ' + Object.keys(PROG).length + ' / ' + ALL.length;
  }

  /* ---------------- 搜索 ---------------- */
  function doSearch(q, box) {
    q = (q || '').trim().toLowerCase();
    if (!q) { box.innerHTML = ''; return; }
    var hits = ALL.filter(function (c) {
      return (c.term + ' ' + (c.en || '') + ' ' + c.def + ' ' + (c.essence || '') + ' ' + (c.cat || '')).toLowerCase().indexOf(q) >= 0;
    }).slice(0, 12);

    if (!hits.length) {
      box.innerHTML = '<div class="empty" style="padding:30px">没找到「' + esc(q) + '」。试试更短的关键词。</div>';
      return;
    }
    var out = '<div class="cgrid" style="margin-top:10px">';
    hits.forEach(function (c) {
      out += '<div class="ccard" style="--sc:' + c.accent + '" data-concept="' + c.id + '">';
      out += '<div class="ct">' + c.term + '<span class="en">' + (c.en || '') + '</span></div>';
      out += '<div class="cd">' + c.def.replace(/<[^>]+>/g, '') + '</div>';
      out += '<div class="cn">' + c.subjectName + ' · ' + (c.cat || '') + '</div></div>';
    });
    out += '</div>';
    box.innerHTML = out;
  }

  /* ---------------- 事件 ---------------- */
  function bind() {
    document.addEventListener('click', function (e) {
      var go = e.target.closest('[data-go]');
      if (go) { location.hash = go.getAttribute('data-go'); return; }

      var card = e.target.closest('[data-concept]');
      if (card && !e.target.closest('[data-act]')) {
        location.hash = '#/concept/' + card.getAttribute('data-concept');
        return;
      }

      var act = e.target.closest('[data-act]');
      if (!act) return;
      if (act.getAttribute('data-act') === 'toggleMaster') {
        var id = act.getAttribute('data-concept');
        if (PROG[id]) delete PROG[id]; else PROG[id] = 1;
        save(K_PROG, PROG);
        route();
      }
    });

    document.addEventListener('input', function (e) {
      if (e.target.id === 'homeSearch') doSearch(e.target.value, $('#searchResults'));
      if (e.target.id === 'subSearch') {
        var q = e.target.value.trim().toLowerCase();
        document.querySelectorAll('#clist .ccard').forEach(function (r) {
          var t = (r.getAttribute('data-text') || '').toLowerCase();
          r.style.display = (!q || t.indexOf(q) >= 0) ? '' : 'none';
        });
      }
    });

    window.addEventListener('hashchange', route);

    var t = $('#totop');
    if (t) {
      window.addEventListener('scroll', function () { t.classList.toggle('show', window.scrollY > 400); });
      t.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
    }
  }

  /* ---------------- 门禁 ---------------- */
  function lockScroll(on) { document.body.style.overflow = on ? 'hidden' : ''; }

  function showNotice() {
    var n = $('#notice');
    if (n) { n.classList.add('show'); lockScroll(true); }
  }
  function hideNotice() {
    var n = $('#notice');
    if (n) { n.classList.remove('show'); lockScroll(false); save(K_NOTICE, 1); }
  }

  function enterApp(justLoggedIn) {
    if (!bound) { bind(); bound = true; }
    route();
    lockScroll(false);
    if (justLoggedIn || !load(K_NOTICE, 0)) showNotice();
  }

  function showGate() {
    var gate = $('#gate');
    if (!gate) return;
    gate.classList.remove('hide');
    lockScroll(true);
    var u = $('#gUser'), p = $('#gPass'), err = $('#gErr'), form = $('#gateForm');
    if (u) u.focus();

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (hash((u.value || '').trim()) === U_HASH && hash(p.value || '') === P_HASH) {
        save(K_AUTH, 1);
        gate.classList.add('hide');
        enterApp(true);
      } else {
        err.textContent = '账号或密码不正确';
        err.classList.add('on');
        p.value = '';
        p.focus();
      }
    });
    [u, p].forEach(function (n) { n.addEventListener('input', function () { err.classList.remove('on'); }); });
  }

  document.addEventListener('DOMContentLoaded', function () {
    app = $('#app');

    var lo = $('#logoutBtn');
    if (lo) lo.addEventListener('click', function () {
      try { localStorage.removeItem(K_AUTH); } catch (e) {}
      location.reload();
    });

    var nn = $('#navNotice');
    if (nn) nn.addEventListener('click', function (e) { e.preventDefault(); showNotice(); });

    var nx = $('#noticeX'), nok = $('#noticeOk'), nm = $('#notice');
    if (nx) nx.addEventListener('click', hideNotice);
    if (nok) nok.addEventListener('click', hideNotice);
    if (nm) nm.addEventListener('click', function (e) { if (e.target === nm) hideNotice(); });

    if (load(K_AUTH, 0) === 1) enterApp(false);
    else showGate();
  });
})();
