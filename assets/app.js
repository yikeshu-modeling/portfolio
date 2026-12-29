/* ============================================================
   作品集前端逻辑
   一般不需要改这个文件；要改文字/加论文，去 data/ 下面改
   ============================================================ */
const T = window.SITE || {};
const PAPERS = (window.PAPERS || []).map(p => ({
  id: p.编号,
  comp: p.赛事,
  year: p.年份 == null ? '' : String(p.年份),
  letter: p.题号 || '',
  title: p.题目 || '',
  award: p.奖项 || '',
  kw: String(p.关键词 || '').split(/\s+/).filter(Boolean),
  pages: +p.页数 || 1
}));
const COMPS = Object.entries(T.赛事 || {});
const FB = window.FEEDBACK || {};
const CAL = window.CALENDAR || {};
// 图片也带版本号，避免浏览器拿着旧图不放
const AV = String(T.资源版本 || '');
const withV = u => (u && AV ? u + (u.includes('?') ? '&' : '?') + 'v=' + AV : u);

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const store = {
  get(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
};

let filter = store.get('sm-filter') || 'all';
if (filter !== 'all' && !COMPS.some(c => c[0] === filter)) filter = 'all';

const ICON = {
  notice: '<svg viewBox="0 0 24 24"><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/></svg>',
  feedback: '<svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/></svg>',
  calendar: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 11h18"/></svg>'
};
let view = 'list';

/* ---------------- 左侧导航 ---------------- */
function nav() {
  const extra = [];
  if (String(window.NOTICE_TEXT || '').trim()) extra.push(['notice', T.通知页 || '通知']);
  if (window.CALENDAR) extra.push(['calendar', CAL.页面名 || '近期赛事']);
  if ((FB.图片 || []).length) extra.push(['feedback', FB.页面名 || '反馈']);
  $('#nav2').innerHTML = extra.length
    ? '<div class="sep"></div>' + extra.map(([k, n]) =>
        `<button class="nav page" data-v="${k}" aria-current="${k !== 'notice' && view === k}">${ICON[k] || ''}${esc(n)}</button>`).join('')
    : '';
  $('#nav').innerHTML = [['all', T.全部 || '全部'], ...COMPS]
    .map(([k, n]) => `<button class="nav" data-k="${k}" aria-current="${view === 'list' && filter === k}"${k === 'all' ? '' : ` style="--c:var(--${k})"`}><i></i>${n}</button>`).join('');
}

/* ---------------- 反馈 ---------------- */
function renderFeedback() {
  const items = (FB.图片 || []).map(x => typeof x === 'string' ? { 文件: x } : x).filter(x => x && x.文件);
  const src = x => 'feedback/' + encodeURIComponent(x.文件);
  $('#main').innerHTML = `<section class="zone" style="--c:var(--brand1)">
    <div class="zone-head"><i></i><h2>${esc(FB.页面名 || '反馈')}</h2></div>
    ${FB.说明 ? `<p class="lead">${esc(FB.说明)}</p>` : ''}
    ${items.length ? `<div class="masonry">${items.map((x, i) => `<figure class="fb" data-src="${src(x)}" style="--i:${i}"><img src="${src(x)}" alt="${esc(x.说明 || '')}" loading="lazy">${x.说明 ? `<figcaption>${esc(x.说明)}</figcaption>` : ''}</figure>`).join('')}</div>` : ''}
  </section>`;
}

/* ---------------- 正在报名的赛事 ---------------- */
function parseDate(s) {
  const m = String(s || '').trim().match(/^(\d{4})[-./](\d{1,2})[-./](\d{1,2})(?:[ T](\d{1,2}):(\d{2}))?$/);
  if (!m) return null;
  // 只写日期时，按当天 23:59 截止处理（不会在当天零点就消失）
  return m[4] != null
    ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5])
    : new Date(+m[1], +m[2] - 1, +m[3], 23, 59, 59);
}

function renderCalendar() {
  const now = new Date();
  // 报名截止已过的自动下线
  const list = (CAL.赛事 || []).filter(x => {
    const d = parseDate(x.报名截止);
    return !d || d >= now;
  }).sort((a, b) => {
    const da = parseDate(a.报名截止), db = parseDate(b.报名截止);
    if (!da && !db) return 0;
    if (!da) return 1;
    if (!db) return -1;
    return da - db;
  });

  const cards = list.map((x, i) => {
    const cross = String(x.跨校 || '').trim();
    const crossCls = /^不允许|否|禁止/.test(cross) ? 'no' : cross ? 'yes' : '';
    const cells = [
      x.报名费 && `<div><span>报名费</span><b>${esc(x.报名费)}</b></div>`,
      x.获奖比例 && `<div><span>获奖比例</span><b>${esc(x.获奖比例)}</b></div>`,
      cross && `<div><span>跨校组队</span><b class="cross ${crossCls}">${esc(cross)}</b></div>`
    ].filter(Boolean).join('');
    const time = [x.报名截止 && '报名截止 ' + x.报名截止, x.比赛时间 && '比赛 ' + x.比赛时间]
      .filter(Boolean).map(esc).join('　·　');
    return `<article class="ev" style="--i:${i}">
      ${x.图 ? `<div class="ev-cover" style="aspect-ratio:${esc(x.图比例 || '16/5')}"><img src="${esc(withV(x.图))}" alt="" loading="lazy" style="object-position:${esc(x.图位置 || 'center')}"></div>` : ''}
      <div class="ev-body">
        <h3>${esc(x.名称)}</h3>
        ${time ? `<p class="ev-time">${time}</p>` : ''}
        ${cells ? `<div class="ev-grid">${cells}</div>` : ''}
        <div class="ev-actions">
          ${x.官网 ? `<a href="${esc(x.官网)}" target="_blank" rel="noopener noreferrer">${esc(x.官网名 || '竞赛官网')} ↗</a>` : ''}
          ${x.公众号 ? `<button data-qr="${i}">官方公众号</button>` : ''}
          ${x.通知 ? `<button data-notice="${i}">报名通知</button>` : ''}
        </div>
      </div>
    </article>`;
  }).join('');

  $('#main').innerHTML = `<section class="zone" style="--c:var(--brand1)">
    <div class="zone-head"><i></i><h2>${esc(CAL.页面名 || '正在报名')}</h2></div>
    ${CAL.说明 ? `<p class="lead">${esc(CAL.说明)}</p>` : ''}
    ${list.length ? `<div class="evs">${cards}</div>` : `<p class="none">${esc(CAL.空 || '暂时没有正在报名的比赛')}</p>`}
    ${CAL.引导 ? `<p class="cal-cta">${esc(CAL.引导)}</p>` : ''}
  </section>`;

  // 报名通知 → 图片阅读器
  $('#main').querySelectorAll('[data-notice]').forEach(btn => {
    btn.onclick = () => {
      const x = list[+btn.dataset.notice];
      const n = +x.通知页数 || 1;
      showDoc(x.名称 + ' · 报名通知', '', Array.from({ length: n }, (_, k) => withV(`${x.通知}/${k + 1}.webp`)));
    };
  });

  // 官方公众号 → 二维码放大
  $('#main').querySelectorAll('[data-qr]').forEach(btn => {
    btn.onclick = () => {
      const x = list[+btn.dataset.qr];
      $('#light img').src = x.公众号;
      $('#light').hidden = false;
    };
  });
}

/* ---------------- 作品列表 ---------------- */
/* 奖项等级 → 角标配色（金/银/铜） */
const lvOf = a => /[一特OF]/.test(a) ? 1 : /[二M]/.test(a) ? 2 : /三/.test(a) ? 3 : 0;

/* 首页封面：只有前 4 张立即加载，其余用 IntersectionObserver 精确控制（提前 300px 才加载）
   浏览器原生 loading="lazy" 在手机视口下会把 19 张全拉下来（实测 2.1MB） */
let covIo = null;
function coverLazy() {
  const imgs = [...document.querySelectorAll('.cover img[data-src]')];
  if (!imgs.length) return;
  covIo = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const im = e.target;
    covIo.unobserve(im);
    const s = im.dataset.src;
    if (s) { im.removeAttribute('data-src'); im.src = s; }
  }), { rootMargin: '300px 0px' });
  imgs.forEach(im => covIo.observe(im));
}

function render() {
  if (covIo) { covIo.disconnect(); covIo = null; }
  if (view === 'feedback') return renderFeedback();
  if (view === 'calendar') return renderCalendar();
  let h = '', i = 0;
  for (const [k, n] of COMPS) {
    if (filter !== 'all' && filter !== k) continue;
    const ps = PAPERS
      .filter(p => p.comp === k)
      .sort((a, b) => (b.year - a.year) || String(a.letter).localeCompare(String(b.letter)));
    h += `<section class="zone" style="--c:var(--${k})">
      <div class="zone-head"><i></i><h2>${esc(n)}</h2></div>
      ${ps.length ? `<div class="grid">${ps.map(p => {
        const idx = i++;
        // 封面直接复用高清第一页：点开阅读器时命中缓存，不用再下载一次
        const cover = AVIF_OK ? `avif/${p.id}/1.avif` : `thumbs/${p.id}.jpg`;
        const fbAttr = AVIF_OK ? ` onerror="this.onerror=null;this.src='thumbs/${p.id}.jpg'"` : '';
        // 前 4 张立即加载（第一张高优先级），其余 data-src 交给 IntersectionObserver
        const early = idx < 4;
        const imgAttr = (early ? ` src="${cover}"` : ` data-src="${cover}"`) + (idx === 0 ? ' fetchpriority="high"' : '');
        return `<button class="card" data-id="${p.id}" style="--i:${idx}">
        <div class="cover"><img${imgAttr} alt="${esc(p.title)}" decoding="async"${fbAttr}>${p.letter ? `<span class="tag">${esc(p.letter)}</span>` : ''}${p.award ? `<span class="aw" data-lv="${lvOf(p.award)}">${esc(p.award)}</span>` : ''}</div>
        <p>${esc(p.title)}<small>${esc(p.year ? p.year + ' 年' : '')}</small></p>
      </button>`;
      }).join('')}</div>` : `<p class="none">暂无作品</p>`}
    </section>`;
  }
  $('#main').innerHTML = h || `<p class="none">暂无作品</p>`;
  coverLazy();

  // 悬停 / 手指按下时提前拉起该篇封面（同一张高清第一页），点开即命中缓存
  $('#main').querySelectorAll('.card').forEach(btn => {
    const warm = () => {
      const img = btn.querySelector('.cover img');
      if (img && img.dataset.src) {
        if (covIo) covIo.unobserve(img);
        const s = img.dataset.src;
        img.removeAttribute('data-src');
        img.src = s;
      }
    };
    btn.addEventListener('pointerenter', warm, { once: true });
    btn.addEventListener('touchstart', warm, { once: true, passive: true });
  });
}

/* ---------------- 论文阅读器 ----------------
   论文不上传 PDF：每篇在前端按页加载：
   现代浏览器走 avif/<编号>/<页码>.avif（体积小 40%），
   不支持 AVIF 的设备自动回退 pages/<编号>/<页码>.webp */
let seq = 0, io = null, ioLq = null, total = 1;
const timers = new Set();
let rendered = false, curPage = 1, lastTop = 0;

// AVIF 探测：有上次结果就用 localStorage；没有就用内嵌 data URI 探测（不发网络请求）
const AVIF_PROBE = 'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADrbWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAAAAAAAOcGl0bQAAAAAAAQAAAB5pbG9jAAAAAEQAAAEAAQAAAAEAAAETAAAAIQAAAChpaW5mAAAAAAABAAAAGmluZmUCAAAAAAEAAGF2MDFDb2xvcgAAAABqaXBycAAAAEtpcGNvAAAAFGlzcGUAAAAAAAAAAQAAAAEAAAAQcGl4aQAAAAADCAgIAAAADGF2MUOBAAwAAAAAE2NvbHJuY2x4AAEADQAGgAAAABdpcG1hAAAAAAAAAAEAAQQBAoMEAAAAKW1kYXQSAAoIGAAGiAhoNCAyExlHh4Yhh5555oAAAJBAyRxgimo=';
let AVIF_OK = store.get('avif') !== '0';
const avifReady = new Promise(resolve => {
  const cached = store.get('avif');
  if (cached === '1' || cached === '0') { AVIF_OK = cached === '1'; return resolve(); }
  const im = new Image();
  const done = ok => { AVIF_OK = ok; store.set('avif', ok ? '1' : '0'); resolve(); };
  im.onload = () => done(true);
  im.onerror = () => done(false);
  im.src = AVIF_PROBE;
  setTimeout(resolve, 800);          // 兜底：绝不卡住首屏
});

function pageUrl(id, n) {
  return AVIF_OK ? `avif/${id}/${n}.avif` : `pages/${id}/${n}.webp`;
}

// ⚠️ CSS 变量里的相对 url() 会按*外部样式表*（assets/site.css）的地址解析，
// 会变成 assets/lqip/... → 404。写进 --lq 的地址必须转成绝对 URI。
const cssUrl = u => `url("${new URL(u, document.baseURI).href}")`;

function clearTimers() { timers.forEach(t => clearTimeout(t)); timers.clear(); }
function killImgs() {
  qWait.clear();
  active.forEach(im => { try { im.onload = null; im.onerror = null; im.src = ''; } catch (e) {} });
  active.clear();
}

// 低清占位只铺图（不请求高清），给「前方 4–6 页」提前铺底
function warmLq(el) {
  // 已经加载完 / 正在排队的页面不再铺低清（避免高清成功后又被滚回来重新设上）
  if (el.dataset.done === '1' || el.classList.contains('ok')) return;
  if (el.style.getPropertyValue('--lq')) return;
  const lq = el.dataset.lqip;
  if (lq) el.style.setProperty('--lq', cssUrl(lq));
  if (ioLq) ioLq.unobserve(el);          // 每页只请求一次低清图
}

/* 高清图调度：并发 3 张，优先离当前页最近的；快速滑过、已远离的请求会被取消 */
const REQ_MAX = 3;
const qWait = new Set();      // 排队中的页面
const active = new Map();     // 正在加载的页面 → Image

function loadPage(el) {
  if (el.dataset.done === '1') return;
  el.dataset.done = '1';
  qWait.add(el);
  pumpPages();
}

function pumpPages() {
  while (active.size < REQ_MAX && qWait.size) {
    let best = null, bd = 1e9;
    for (const el of qWait) {
      const d = Math.abs(+el.dataset.n - curPage);
      if (d < bd) { bd = d; best = el; }
    }
    qWait.delete(best);
    startPage(best);
  }
}

function dropFar() {
  // 离当前页超过 8 页的：排队中的丢掉、加载中的中止，把带宽让给正在看的那页
  for (const el of [...qWait]) {
    if (Math.abs(+el.dataset.n - curPage) > 8) { qWait.delete(el); el.dataset.done = ''; }
  }
  for (const [el, im] of [...active]) {
    if (Math.abs(+el.dataset.n - curPage) > 8) {
      im.onload = null; im.onerror = null; im.src = '';
      active.delete(el); el.dataset.done = '';
    }
  }
  pumpPages();
}

function startPage(el) {
  const my = seq;
  const src = el.dataset.src;
  const fb = el.dataset.fb;
  const lq = el.dataset.lqip;
  const first = el.dataset.n === '1';
  const im = new Image();
  active.set(el, im);
  if (first && 'fetchPriority' in im) im.fetchPriority = 'high';
  let cur = src;
  const t0 = performance.now();
  // 低清占位晚 50ms 再铺：命中缓存时原图先到，连占位请求都省了
  let lqTimer = 0;
  if (lq && !el.style.getPropertyValue('--lq')) {
    lqTimer = setTimeout(() => {
      if (my !== seq || el.classList.contains('ok')) return;
      el.style.setProperty('--lq', cssUrl(lq));
    }, 50);
    timers.add(lqTimer);
  }
  im.onload = () => {
    if (my !== seq) return;
    active.delete(el);
    if (lqTimer) clearTimeout(lqTimer);
    // 第 1 页拿真实尺寸统一整篇比例；其余页比例已知
    if (first) {
      const ratio = im.naturalWidth + '/' + im.naturalHeight;
      $('#view').querySelectorAll('.pg').forEach(x => { x.style.aspectRatio = ratio; });
      el.style.aspectRatio = ratio;
    }
    el.style.backgroundImage = cssUrl(cur);   // 用实际加载成功的地址（回退后也正确）
    el.classList.add('ok');
    // 极快加载（多半是缓存命中）→ 直接显示，不做渐变
    if (performance.now() - t0 < 120) el.classList.add('inst');
    // 加载完就退出观察，别再触发低清
    if (io) io.unobserve(el);
    if (ioLq) ioLq.unobserve(el);
    // 原图显示后释放低清层，省内存
    timers.add(setTimeout(() => { if (my === seq) el.style.removeProperty('--lq'); }, 400));
    pumpPages();
  };
  im.onerror = () => {
    if (my !== seq) return;
    // AVIF 不被支持 / 请求失败 → 先退 webp，再重试一次原图，最后给可点重试的提示
    if (fb && !el.dataset.fbTried) { el.dataset.fbTried = '1'; cur = fb; im.src = fb; return; }
    if (!el.dataset.retried) {
      el.dataset.retried = '1';
      timers.add(setTimeout(() => {
        if (my !== seq) return;
        cur = src + '?r=' + Date.now();
        im.src = cur;
      }, 1000));
      return;
    }
    active.delete(el);
    showErr(el);
    pumpPages();
  };
  im.src = src;
}

function showErr(el) {
  el.classList.add('ok');
  el.innerHTML = `<button class="pg-retry" type="button">第 ${el.dataset.n} 页加载失败<br><small>点此重试</small></button>`;
  el.querySelector('.pg-retry').onclick = e => {
    e.stopPropagation();
    el.innerHTML = '';
    el.classList.remove('ok');
    el.dataset.done = '';
    el.dataset.retried = '';
    el.dataset.fbTried = '';
    loadPage(el);
  };
}

function showDoc(title, comp, urls, poster, lqipBase, fbBase) {
  clearTimers(); killImgs();
  const my = ++seq;
  curPage = 1; lastTop = 0;
  const v = $('#view');
  $('#reader').style.setProperty('--c', comp ? `var(--${comp})` : 'var(--brand1)');
  $('#rt').textContent = title;
  total = urls.length;
  $('#pageno').textContent = '1 / ' + total;
  v.innerHTML = urls.map((u, i) => `<div class="pg" data-n="${i + 1}" data-src="${esc(u)}"${lqipBase ? ` data-lqip="${esc(lqipBase)}/${i + 1}.webp"` : ''}${fbBase ? ` data-fb="${esc(fbBase)}/${i + 1}.webp"` : ''}></div>`).join('');
  $('#reader').hidden = false;
  document.body.style.overflow = 'hidden';
  v.scrollTop = 0;
  document.title = title + ' · ' + (T.标题 || '数学建模作品集');
  const pgs = v.querySelectorAll('.pg');
  // 第一页用已缓存的封面当占位（AVIF 模式下就是同一张高清图）
  if (poster && pgs[0]) {
    pgs[0].style.setProperty('--lq', cssUrl(poster));
  }
  if (io) { io.disconnect(); io = null; }
  if (ioLq) { ioLq.disconnect(); ioLq = null; }
  // 高清图：只提前 ~半屏，细节由滚动方向预取补上
  io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && my === seq) loadPage(e.target); }), { root: v, rootMargin: '500px 0px' });
  // 低清图：提前 4000px（约 4–6 页）铺底，快速滑动也不空屏
  ioLq = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && my === seq) warmLq(e.target); }), { root: v, rootMargin: '4000px 0px' });
  pgs.forEach(el => { io.observe(el); ioLq.observe(el); });
  loadPage(pgs[0]);
}

function open(id) {
  const p = PAPERS.find(x => x.id === id);
  if (!p) return close();
  const useAvif = AVIF_OK;
  showDoc(p.title, p.comp,
    Array.from({ length: p.pages }, (_, i) => useAvif ? `avif/${p.id}/${i + 1}.avif` : `pages/${p.id}/${i + 1}.webp`),
    useAvif ? `avif/${p.id}/1.avif` : `thumbs/${p.id}.jpg`,
    `lqip/${p.id}`,
    useAvif ? `pages/${p.id}` : undefined);
}

function close() {
  seq++;
  clearTimers(); killImgs();
  if (io) { io.disconnect(); io = null; }
  if (ioLq) { ioLq.disconnect(); ioLq = null; }
  $('#reader').hidden = true;
  $('#view').innerHTML = '';
  document.body.style.overflow = '';
  document.title = T.标题 || '数学建模作品集';
}

/* 阅读进度 / 页码 + 按方向预取
   页码从当前页附近开始判断，不再每帧遍历全部页面 */
let ticking = false;
$('#view').addEventListener('scroll', () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    const v = $('#view'), kids = v.querySelectorAll('.pg');
    if (!kids.length) return;
    const vTop = v.getBoundingClientRect().top;
    let cur = Math.min(Math.max(curPage, 1), kids.length);
    while (cur < kids.length && kids[cur].getBoundingClientRect().top - vTop <= 80) cur++;
    while (cur > 1 && kids[cur - 2].getBoundingClientRect().top - vTop > 80) cur--;
    if (cur !== curPage) {
      curPage = cur;
      $('#pageno').textContent = cur + ' / ' + total;
      dropFar();          // 远离当前页的排队/加载中请求让路
      pumpPages();        // 重新按「离当前页最近」排序
    }
    // 向下读 → 预取后 1–2 页；向上回看 → 预取前 1–2 页
    const top = v.scrollTop;
    if (top !== lastTop) {
      const down = top > lastTop;
      lastTop = top;
      const want = down ? [cur + 1, cur + 2] : [cur - 1, cur - 2];
      want.forEach(p => { if (p >= 1 && p <= kids.length) loadPage(kids[p - 1]); });
    }
  });
}, { passive: true });

/* ---------------- 交互 ---------------- */
$('#nav').onclick = e => {
  const b = e.target.closest('.nav'); if (!b) return;
  filter = b.dataset.k; store.set('sm-filter', filter);
  if (view !== 'list') { location.hash = ''; return; }
  nav(); render(); scrollTo({ top: 0, behavior: 'smooth' });
};
$('#nav2').onclick = e => {
  const b = e.target.closest('.nav'); if (!b) return;
  if (b.dataset.v === 'notice') $('#notice').hidden = false;
  else location.hash = b.dataset.v;
};
$('#main').addEventListener('click', e => {
  const c = e.target.closest('.card'); if (c) return void (location.hash = c.dataset.id);
  const f = e.target.closest('.fb');
  if (f) { $('#light img').src = f.dataset.src; $('#light').hidden = false; }
});
$('#light').onclick = () => { $('#light').hidden = true; };

/* 文案注入 */
document.title = T.标题 || document.title;
$('.brand').innerHTML = `<span class="logo">${esc(T.图标字 || '数')}</span><span class="t">${esc(T.标题 || '')}</span>`;
$('#contact').textContent = T.联系方式 || '联系方式';
$('#ngo').textContent = T.进入 || '进入';
$('#mclose').textContent = T.关闭 || '关闭';
$('#back').textContent = T.返回 || '返回';
$('#modal img').alt = T.二维码说明 || '';

/* 进场通知（地址后加 ?nowelcome=1 可跳过，方便自己预览） */
const NT = String(window.NOTICE_TEXT || '').trim();
if (NT && !/[?&]nowelcome/.test(location.search)) {
  $('#ntitle').textContent = window.NOTICE_TITLE || '通知';
  $('#nbody').innerHTML = NT.split(/\n\s*\n/).map(x => `<p>${esc(x.trim()).replace(/\n/g, '<br>')}</p>`).join('');
  $('#notice').hidden = false;
}

/* 二维码 */
const closeNotice = () => { $('#notice').hidden = true; };
$('#ngo').onclick = closeNotice;

const WX = String(T.微信号 || '').trim();
$('#wxid').textContent = WX;
$('#contact').onclick = () => {
  const im = $('#modal img');
  // 第一次点开才加载二维码（首页不请求），版本号稳定、加载过就复用
  if (!im.getAttribute('src')) im.src = withV('contact.jpg');
  $('#modal').hidden = false;
};

/* 复制微信号：优先用剪贴板 API，老浏览器回退到 execCommand */
$('#mcopy').onclick = async () => {
  const btn = $('#mcopy');
  const ok = () => { btn.textContent = '已复制 ✓'; setTimeout(() => { btn.textContent = T.复制微信号 || '复制微信号'; }, 1500); };
  try {
    await navigator.clipboard.writeText(WX);
    ok();
  } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = WX; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); ok(); } catch (_) { btn.textContent = '复制失败，请手动选择'; }
    document.body.removeChild(ta);
  }
};
$('#mclose').onclick = () => { $('#modal').hidden = true; };
$('#modal').onclick = e => { if (e.target.id === 'modal') $('#modal').hidden = true; };

/* 防顺手保存：屏蔽右键 / 拖拽 / Ctrl+S */
document.addEventListener('contextmenu', e => { if (e.target.closest('img,.pg,#view') && !e.target.closest('#modal')) e.preventDefault(); });
document.addEventListener('dragstart', e => { if (e.target.closest('img,.pg')) e.preventDefault(); });
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && /^[sp]$/i.test(e.key)) e.preventDefault(); });

/* 路由 */
$('#back').onclick = () => { if (location.hash) location.hash = ''; else close(); };
addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (!$('#light').hidden) $('#light').hidden = true;
  else if (!$('#notice').hidden) closeNotice();
  else if (!$('#modal').hidden) $('#modal').hidden = true;
  else if (!$('#reader').hidden) { if (location.hash) location.hash = ''; else close(); }
});

function route() {
  const id = location.hash.slice(1);
  if (/^p\d+$/.test(id) && PAPERS.some(p => p.id === id)) return open(id);
  close();
  let v = 'list';
  if (id === 'feedback' && (FB.图片 || []).length) v = 'feedback';
  else if (id === 'calendar' && window.CALENDAR) v = 'calendar';
  if (v !== view || !rendered) { view = v; rendered = true; nav(); render(); scrollTo(0, 0); }
}
addEventListener('hashchange', route);

/* 启动：先等 AVIF 探测结果（有缓存时是同步的），再决定首页封面用 AVIF 还是 JPG。
   如果打开的是单篇论文直达链接，就不先渲染首页，避免白下一批封面 */
nav();
avifReady.then(() => {
  const id0 = location.hash.slice(1);
  if (/^p\d+$/.test(id0) && PAPERS.some(p => p.id === id0)) open(id0);
  else route();
});
