/* WINGMAN core — Store, dates, UI, Gamify, Charts, Bus, App shell */
'use strict';

/* ---------------- utils ---------------- */
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}
function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/* ---------------- dates (LOCAL time, never UTC) ---------------- */
function dateKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + day;
}
function todayKey() { return dateKey(new Date()); }
function keyToDate(key) {
  const p = key.split('-').map(Number);
  return new Date(p[0], p[1] - 1, p[2]);
}
function addDays(key, n) {
  const d = keyToDate(key);
  d.setDate(d.getDate() + n);
  return dateKey(d);
}
function weekKey(d) {
  d = d || new Date();
  // ISO-8601 week number, weeks start Monday
  const t = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const dayNum = (t.getDay() + 6) % 7; // Mon=0
  t.setDate(t.getDate() - dayNum + 3); // Thursday of this week
  const isoYear = t.getFullYear();
  const jan4 = new Date(isoYear, 0, 4);
  const jan4DayNum = (jan4.getDay() + 6) % 7;
  const week1Thu = new Date(isoYear, 0, 4 - jan4DayNum + 3);
  const week = 1 + Math.round((t - week1Thu) / (7 * 86400000));
  return isoYear + '-W' + String(week).padStart(2, '0');
}
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const DOW = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
function fmtShort(key) {
  const d = keyToDate(key);
  return MONTHS[d.getMonth()] + ' ' + d.getDate();
}
function fmtLong(key) {
  const d = keyToDate(key);
  return DOW[d.getDay()] + ', ' + MONTHS[d.getMonth()] + ' ' + d.getDate();
}
function computeStreak(dateKeys) {
  const set = dateKeys instanceof Set ? dateKeys : new Set(dateKeys);
  let day = todayKey();
  if (!set.has(day)) day = addDays(day, -1); // today not done yet doesn't break it
  let streak = 0;
  while (set.has(day)) { streak++; day = addDays(day, -1); }
  return streak;
}

/* ---------------- Bus ---------------- */
const Bus = (() => {
  const subs = {};
  return {
    on(ev, fn) { (subs[ev] = subs[ev] || []).push(fn); },
    emit(ev, payload) { (subs[ev] || []).forEach(fn => { try { fn(payload); } catch (e) { console.error(e); } }); }
  };
})();

/* ---------------- Store ---------------- */
const Store = {
  PREFIX: 'wingman.',
  get(key, fallback) {
    try {
      const raw = localStorage.getItem(this.PREFIX + key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch (e) { return fallback; }
  },
  set(key, value) {
    localStorage.setItem(this.PREFIX + key, JSON.stringify(value));
    Bus.emit('store:' + key, value);
  },
  remove(key) { localStorage.removeItem(this.PREFIX + key); },
  appKeys() {
    const out = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(this.PREFIX)) out.push(k.slice(this.PREFIX.length));
    }
    return out;
  },
  exportAll() {
    const data = {};
    this.appKeys().forEach(k => { data[k] = this.get(k, null); });
    return JSON.stringify({ app: 'wingman', exportedAt: new Date().toString(), data }, null, 2);
  },
  importAll(jsonString) {
    const parsed = JSON.parse(jsonString);
    const data = parsed && parsed.data;
    if (!data || typeof data !== 'object') throw new Error('Not a Wingman export file');
    this.appKeys().forEach(k => this.remove(k));
    Object.keys(data).forEach(k => this.set(k, data[k]));
  }
};

/* ---------------- UI ---------------- */
const UI = {
  html(str) {
    const t = document.createElement('template');
    t.innerHTML = str.trim();
    return t.content.firstElementChild;
  },
  toast(msg, type) {
    const root = document.getElementById('toasts');
    if (!root) return;
    const el = UI.html('<div class="toast ' + (type ? 'toast-' + type : '') + '"></div>');
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(() => el.classList.add('show'), 10);
    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 300);
    }, 2600);
  },
  modal(opts) {
    const root = document.getElementById('modal-root');
    const backdrop = UI.html('<div class="modal-backdrop"></div>');
    const modal = UI.html(
      '<div class="modal">' +
        '<div class="modal-head"><div class="modal-title">' + esc(opts.title || '') + '</div>' +
        '<button class="modal-x" aria-label="Close">✕</button></div>' +
        '<div class="modal-body"></div>' +
        '<div class="modal-actions"></div>' +
      '</div>'
    );
    const body = modal.querySelector('.modal-body');
    if (opts.content instanceof Element) body.appendChild(opts.content);
    else if (typeof opts.content === 'string') body.innerHTML = opts.content;
    const actionsEl = modal.querySelector('.modal-actions');
    function close() {
      backdrop.classList.remove('show');
      setTimeout(() => backdrop.remove(), 180);
    }
    (opts.actions || []).forEach(a => {
      const b = UI.html('<button class="btn ' + (a.class || 'btn-ghost') + '"></button>');
      b.textContent = a.label;
      b.addEventListener('click', () => a.onClick ? a.onClick(close) : close());
      actionsEl.appendChild(b);
    });
    if (!opts.actions || !opts.actions.length) actionsEl.remove();
    modal.querySelector('.modal-x').addEventListener('click', close);
    backdrop.addEventListener('click', e => { if (e.target === backdrop) close(); });
    backdrop.appendChild(modal);
    root.appendChild(backdrop);
    requestAnimationFrame(() => backdrop.classList.add('show'));
    return { close, el: modal };
  },
  confirm(message, opts) {
    opts = opts || {};
    return new Promise(resolve => {
      const m = UI.modal({
        title: opts.title || 'You sure?',
        content: '<p>' + esc(message) + '</p>',
        actions: [
          { label: 'Cancel', class: 'btn-ghost', onClick(close) { close(); resolve(false); } },
          { label: opts.okLabel || 'Confirm', class: opts.danger ? 'btn-danger' : 'btn-primary',
            onClick(close) { close(); resolve(true); } }
        ]
      });
      m.el.closest('.modal-backdrop').addEventListener('click', e => {
        if (e.target.classList.contains('modal-backdrop')) resolve(false);
      });
    });
  }
};

/* ---------------- Gamify ---------------- */
const Gamify = (() => {
  const RANKS = [
    { name: 'Recruit',         icon: '🪖', min: 0 },
    { name: 'Cadet',           icon: '🎖️', min: 250 },
    { name: 'Airman',          icon: '🛫', min: 750 },
    { name: 'Pilot',           icon: '✈️', min: 1500 },
    { name: 'Wingman',         icon: '🪽', min: 3000 },
    { name: 'Flight Lead',     icon: '🛩️', min: 5000 },
    { name: 'Captain',         icon: '👨‍✈️', min: 8000 },
    { name: 'Squadron Leader', icon: '🦅', min: 12000 },
    { name: 'Commander',       icon: '⭐', min: 18000 },
    { name: 'Ace',             icon: '🌟', min: 26000 },
    { name: 'Maverick',        icon: '🔥', min: 40000 }
  ];
  function state() { return Store.get('gamify', { xp: 0, ach: {}, log: [] }); }
  function save(s) { Store.set('gamify', s); }
  function rankFor(xp) {
    let r = RANKS[0];
    for (const rank of RANKS) if (xp >= rank.min) r = rank;
    const idx = RANKS.indexOf(r);
    const next = RANKS[idx + 1] || null;
    const progress = next ? (xp - r.min) / (next.min - r.min) : 1;
    return { name: r.name, icon: r.icon, min: r.min, next: next ? { name: next.name, min: next.min } : null, progress };
  }
  function checkCoreAchievements(s) {
    if (s.xp >= 1000) unlock('xp-1k', s);
    if (s.xp >= 5000) unlock('xp-5k', s);
    if (s.xp >= 25000) unlock('xp-25k', s);
    const r = rankFor(s.xp).name;
    const order = RANKS.map(x => x.name);
    if (order.indexOf(r) >= order.indexOf('Wingman')) unlock('rank-wingman', s);
    if (order.indexOf(r) >= order.indexOf('Ace')) unlock('rank-ace', s);
  }
  function achievementDef(id) {
    const defs = (window.DATA && DATA.ACHIEVEMENTS) || [];
    return defs.find(a => a.id === id) || null;
  }
  function unlock(id, existingState) {
    const s = existingState || state();
    if (s.ach[id]) return false;
    s.ach[id] = todayKey();
    const def = achievementDef(id);
    const bonus = def ? (def.xp || 50) : 50;
    s.xp += bonus;
    s.log.push({ d: todayKey(), a: bonus, r: 'Achievement: ' + (def ? def.name : id) });
    if (s.log.length > 600) s.log = s.log.slice(-600);
    if (!existingState) save(s);
    UI.toast('🏅 ' + (def ? def.name : id) + '  +' + bonus + ' XP', 'xp');
    if (!existingState) Bus.emit('xp', s.xp);
    return true;
  }
  function addXP(amount, reason) {
    if (!amount) return;
    const s = state();
    const before = rankFor(s.xp).name;
    s.xp += amount;
    s.log.push({ d: todayKey(), a: amount, r: reason || '' });
    if (s.log.length > 600) s.log = s.log.slice(-600);
    checkCoreAchievements(s);
    save(s);
    UI.toast('+' + amount + ' XP' + (reason ? ' — ' + reason : ''), 'xp');
    const after = rankFor(s.xp);
    if (after.name !== before) {
      UI.modal({
        title: 'RANK UP',
        content: '<div class="center stack"><div style="font-size:56px">' + after.icon + '</div>' +
          '<div class="big-num gold">' + esc(after.name) + '</div>' +
          '<p class="muted">Promotion earned, not given. Keep flying.</p></div>',
        actions: [{ label: 'Roger that', class: 'btn-primary', onClick(close) { close(); } }]
      });
    }
    Bus.emit('xp', s.xp);
  }
  return {
    RANKS,
    state,
    addXP,
    unlock: (id) => unlock(id),
    has: (id) => !!state().ach[id],
    rank: () => rankFor(state().xp),
    xpOnDay: (key) => state().log.filter(l => l.d === key).reduce((sum, l) => sum + l.a, 0)
  };
})();

/* ---------------- Charts ---------------- */
const Charts = {
  _prep(canvas, height) {
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || canvas.parentElement.clientWidth || 300;
    const h = height || 160;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.height = h + 'px';
    canvas.style.width = '100%';
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    return { ctx, w, h };
  },
  line(canvas, points, opts) {
    opts = opts || {};
    const { ctx, w, h } = this._prep(canvas, opts.height);
    if (!points || points.length === 0) return;
    const color = opts.color || '#f0a626';
    const pad = { l: 8, r: 8, t: 12, b: 22 };
    const vals = points.map(p => p.value);
    let min = Math.min(...vals), max = Math.max(...vals);
    if (min === max) { min -= 1; max += 1; }
    const span = max - min;
    min -= span * 0.1; max += span * 0.1;
    const X = i => points.length === 1 ? w / 2 : pad.l + (i / (points.length - 1)) * (w - pad.l - pad.r);
    const Y = v => pad.t + (1 - (v - min) / (max - min)) * (h - pad.t - pad.b);
    // area fill
    ctx.beginPath();
    points.forEach((p, i) => i === 0 ? ctx.moveTo(X(i), Y(p.value)) : ctx.lineTo(X(i), Y(p.value)));
    ctx.lineTo(X(points.length - 1), h - pad.b);
    ctx.lineTo(X(0), h - pad.b);
    ctx.closePath();
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, color + '33');
    grad.addColorStop(1, color + '00');
    ctx.fillStyle = grad;
    ctx.fill();
    // line
    ctx.beginPath();
    points.forEach((p, i) => i === 0 ? ctx.moveTo(X(i), Y(p.value)) : ctx.lineTo(X(i), Y(p.value)));
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.stroke();
    // dots
    ctx.fillStyle = color;
    points.forEach((p, i) => { ctx.beginPath(); ctx.arc(X(i), Y(p.value), 2.5, 0, Math.PI * 2); ctx.fill(); });
    // first/last labels
    ctx.fillStyle = '#8b93a7';
    ctx.font = '10px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(String(points[0].label || ''), pad.l, h - 6);
    ctx.textAlign = 'right';
    ctx.fillText(String(points[points.length - 1].label || ''), w - pad.r, h - 6);
  },
  bars(canvas, points, opts) {
    opts = opts || {};
    const { ctx, w, h } = this._prep(canvas, opts.height);
    if (!points || points.length === 0) return;
    const color = opts.color || '#f0a626';
    const pad = { l: 6, r: 6, t: 12, b: 22 };
    const max = Math.max(...points.map(p => p.value), 1);
    const bw = (w - pad.l - pad.r) / points.length;
    ctx.fillStyle = '#8b93a7';
    ctx.font = '10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    points.forEach((p, i) => {
      const bh = (p.value / max) * (h - pad.t - pad.b);
      const x = pad.l + i * bw;
      ctx.fillStyle = p.value > 0 ? color : '#262c3b';
      const drawH = Math.max(bh, 2);
      roundRect(ctx, x + bw * 0.15, h - pad.b - drawH, bw * 0.7, drawH, 3);
      if (points.length <= 16 && p.label) {
        ctx.fillStyle = '#8b93a7';
        ctx.fillText(String(p.label), x + bw / 2, h - 6);
      }
    });
    function roundRect(c, x, y, wid, hei, r) {
      r = Math.min(r, wid / 2, hei / 2);
      c.beginPath();
      c.moveTo(x + r, y);
      c.arcTo(x + wid, y, x + wid, y + hei, r);
      c.arcTo(x + wid, y + hei, x, y + hei, r);
      c.arcTo(x, y + hei, x, y, r);
      c.arcTo(x, y, x + wid, y, r);
      c.closePath();
      c.fill();
    }
  }
};

/* ---------------- App shell ---------------- */
const App = (() => {
  const modules = [];
  let currentId = null;

  function registerModule(mod) { modules.push(mod); }

  function byId(id) { return modules.find(m => m.id === id); }

  function renderHeader() {
    const el = document.getElementById('hdr-rank');
    if (!el) return;
    const profile = Store.get('profile', null);
    const r = Gamify.rank();
    const xp = Gamify.state().xp;
    el.innerHTML =
      '<span class="hdr-callsign">' + esc(profile && profile.callsign ? profile.callsign : 'Pilot') + '</span>' +
      '<span class="hdr-rankname">' + r.icon + ' ' + esc(r.name) + ' · ' + xp.toLocaleString() + ' XP</span>';
    const bar = document.getElementById('hdr-xpbar-fill');
    if (bar) bar.style.width = Math.round(r.progress * 100) + '%';
  }

  function navigate(id) {
    const mod = byId(id);
    if (!mod) return;
    currentId = id;
    closeMoreSheet();
    const view = document.getElementById('view');
    view.innerHTML = '';
    const container = UI.html('<div class="container"></div>');
    view.appendChild(container);
    try {
      mod.render(container);
    } catch (e) {
      console.error('Module render failed:', id, e);
      container.appendChild(UI.html(
        '<div class="card"><div class="card-title red">⚠️ ' + esc(mod.title) + ' failed to load</div>' +
        '<p class="muted small">' + esc(e.message) + '</p></div>'
      ));
    }
    view.scrollTop = 0;
    document.querySelectorAll('#tabbar .tab').forEach(t => {
      t.classList.toggle('active', t.dataset.id === id || (t.dataset.id === '__more' && !isPrimary(id)));
    });
  }

  function isPrimary(id) {
    const m = byId(id);
    return !!(m && m.primary);
  }

  function rerender() { if (currentId) navigate(currentId); }

  let sheetEl = null;
  function closeMoreSheet() {
    if (sheetEl) { sheetEl.remove(); sheetEl = null; }
  }
  function openMoreSheet() {
    closeMoreSheet();
    const secondary = modules.filter(m => !m.primary).sort((a, b) => a.order - b.order);
    sheetEl = UI.html('<div class="sheet-backdrop"><div class="sheet"><div class="sheet-grid"></div></div></div>');
    const grid = sheetEl.querySelector('.sheet-grid');
    secondary.forEach(m => {
      const item = UI.html('<button class="sheet-item"><span class="sheet-icon">' + m.icon + '</span><span>' + esc(m.title) + '</span></button>');
      item.addEventListener('click', () => navigate(m.id));
      grid.appendChild(item);
    });
    sheetEl.addEventListener('click', e => { if (e.target === sheetEl) closeMoreSheet(); });
    document.body.appendChild(sheetEl);
    requestAnimationFrame(() => sheetEl.classList.add('show'));
  }

  function buildTabbar() {
    const bar = document.getElementById('tabbar');
    bar.innerHTML = '';
    const primary = modules.filter(m => m.primary).sort((a, b) => a.order - b.order);
    primary.forEach(m => {
      const t = UI.html('<button class="tab" data-id="' + m.id + '"><span class="tab-icon">' + m.icon + '</span><span class="tab-label">' + esc(m.title) + '</span></button>');
      t.addEventListener('click', () => navigate(m.id));
      bar.appendChild(t);
    });
    const more = UI.html('<button class="tab" data-id="__more"><span class="tab-icon">▦</span><span class="tab-label">More</span></button>');
    more.addEventListener('click', openMoreSheet);
    bar.appendChild(more);
  }

  function start() {
    modules.sort((a, b) => a.order - b.order);
    buildTabbar();
    renderHeader();
    Bus.on('xp', renderHeader);
    Bus.on('store:profile', renderHeader);
    modules.forEach(m => { if (m.onInit) { try { m.onInit(); } catch (e) { console.error(e); } } });
    navigate(modules.some(m => m.id === 'dashboard') ? 'dashboard' : (modules[0] && modules[0].id));
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').catch(e => console.warn('SW registration failed', e));
    }
  }

  document.addEventListener('DOMContentLoaded', start);

  return { registerModule, navigate, rerender, get modules() { return modules; } };
})();
