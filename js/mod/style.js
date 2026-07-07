/* WINGMAN — Style module: grooming routines, haircut clock, wardrobe, fragrance shelf, intel */
(function () {
  'use strict';

  /* ---------------- constants ---------------- */

  const DEFAULT_ITEMS = {
    am: ['Shower', 'Skincare: cleanse + moisturize + SPF', 'Hair styled', 'Deodorant + fragrance', 'Teeth + floss'],
    pm: ['Cleanse face', 'Moisturize', 'Teeth']
  };

  const WARDROBE = [
    'White tee (plain, fitted)',
    'Black tee',
    'Dark slim jeans',
    'Chinos (khaki or olive)',
    'White leather sneakers',
    'Brown or black boots',
    'Light blue oxford shirt',
    'White dress shirt',
    'Navy blazer',
    'Plain hoodie (no logos)',
    'Overshirt / shacket',
    'Wool overcoat',
    'Plain crewneck sweater',
    'Leather belt (matches shoes)',
    'Decent watch',
    'Grey or navy suit',
    'Black dress shoes',
    'Gym kit that fits',
    'Swim shorts',
    'Quality white socks x7',
    'Plain cap',
    'Sunglasses that fit your face',
    'Slim leather wallet',
    'Weekender bag'
  ];

  /* ---------------- module state ---------------- */

  let rootEl = null;
  let tipIdx = null; // sticky across re-renders so the tip doesn't churn

  /* ---------------- store helpers (defensive) ---------------- */

  function getRoutines() {
    const r = Store.get('style.routines', {});
    return (r && typeof r === 'object' && !Array.isArray(r)) ? r : {};
  }

  function getItems() {
    let it = Store.get('style.items', null);
    if (!it || !Array.isArray(it.am) || !Array.isArray(it.pm)) {
      it = { am: DEFAULT_ITEMS.am.slice(), pm: DEFAULT_ITEMS.pm.slice() };
      Store.set('style.items', it); // seed defaults on first run
    }
    return it;
  }

  function getHaircut() {
    const hc = Store.get('style.haircut', null);
    const out = { last: null, cadenceWeeks: 3 };
    if (hc && typeof hc === 'object') {
      if (typeof hc.last === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(hc.last)) out.last = hc.last;
      const c = Number(hc.cadenceWeeks);
      if (isFinite(c) && c >= 1) out.cadenceWeeks = Math.min(52, Math.round(c));
    }
    return out;
  }

  function getWardrobe() {
    const w = Store.get('style.wardrobe', {});
    return (w && typeof w === 'object' && !Array.isArray(w)) ? w : {};
  }

  function getFragrances() {
    const list = Store.get('style.fragrances', []);
    if (!Array.isArray(list)) return [];
    return list.filter(f => f && typeof f === 'object' && f.name);
  }

  /* ---------------- pure helpers ---------------- */

  function dayDiff(aKey, bKey) {
    return Math.round((keyToDate(aKey) - keyToDate(bKey)) / 86400000);
  }

  function fullRoutineStreak(routines) {
    const set = new Set();
    Object.keys(routines).forEach(k => {
      const d = routines[k];
      if (d && d.am && d.pm) set.add(k);
    });
    return computeStreak(set);
  }

  function currentSeason() {
    const m = new Date().getMonth(); // Nov–Mar = winter, else summer
    return (m >= 10 || m <= 2) ? 'winter' : 'summer';
  }

  function seasonLabel(s) {
    return s === 'all' ? 'all year' : (s === 'winter' ? 'winter' : 'summer');
  }

  function hashStr(s) {
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h;
  }

  function tipPool() {
    const tips = (window.DATA && DATA.TIPS) || [];
    return tips.filter(t => t && (t.category === 'style' || t.category === 'grooming') && t.text);
  }

  function randomTipIdx(pool, avoid) {
    if (pool.length <= 1) return 0;
    let i;
    do { i = Math.floor(Math.random() * pool.length); } while (i === avoid);
    return i;
  }

  function rerender() {
    if (rootEl && rootEl.isConnected) render(rootEl);
  }

  /* ---------------- 1) daily grooming ---------------- */

  function toggleRoutine(part) {
    const routines = getRoutines();
    const t = todayKey();
    const day = Object.assign({ am: false, pm: false }, routines[t]);
    day[part] = !day[part];
    routines[t] = day;
    // XP once per part per day — never re-award on uncheck/recheck
    if (day[part] && !day[part + 'Xp']) {
      day[part + 'Xp'] = true;
      Gamify.addXP(5, part === 'am' ? 'AM routine' : 'PM routine');
    }
    Store.set('style.routines', routines);
    if (day.am && day.pm && day[part]) {
      UI.toast('AM + PM locked in. Grooming dialed. 🧼', 'success');
    }
    if (day.am && day.pm && fullRoutineStreak(routines) >= 14) {
      Gamify.unlock('routine-streak-14');
    }
    rerender();
  }

  function groomingCard(part, label, items, day) {
    const done = !!day[part];
    const itemsHtml = items.length
      ? items.map(i => '<div class="small muted">• ' + esc(i) + '</div>').join('')
      : '<div class="small muted">No items yet — hit ✎ Edit items.</div>';
    const card = UI.html(
      '<div class="card" style="margin-bottom:0">' +
        '<div class="card-title">' + label + '</div>' +
        itemsHtml +
        '<button class="check' + (done ? ' done' : '') + '" ' +
          'style="width:46px;height:46px;min-width:46px;font-size:20px;margin:12px auto 4px" ' +
          'aria-label="Toggle ' + part.toUpperCase() + ' routine"></button>' +
        '<div class="center small muted">' + (done ? 'Locked in' : 'Tap when done') + '</div>' +
      '</div>'
    );
    card.querySelector('.check').addEventListener('click', () => toggleRoutine(part));
    return card;
  }

  function openEditItems() {
    const items = getItems();
    const content = UI.html(
      '<div>' +
        '<p class="small muted mb-1">One item per line. Keep it tight — a routine you can run half-asleep.</p>' +
        '<div class="field"><label class="label">🌅 AM routine</label><textarea class="textarea" data-am></textarea></div>' +
        '<div class="field" style="margin-bottom:0"><label class="label">🌙 PM routine</label><textarea class="textarea" data-pm></textarea></div>' +
      '</div>'
    );
    content.querySelector('[data-am]').value = items.am.join('\n');
    content.querySelector('[data-pm]').value = items.pm.join('\n');
    UI.modal({
      title: 'Edit routine items',
      content,
      actions: [
        { label: 'Cancel', class: 'btn-ghost', onClick(close) { close(); } },
        {
          label: 'Save', class: 'btn-primary',
          onClick(close) {
            const parse = sel => content.querySelector(sel).value
              .split('\n').map(s => s.trim()).filter(Boolean);
            Store.set('style.items', { am: parse('[data-am]'), pm: parse('[data-pm]') });
            close();
            UI.toast('Routine updated.', 'success');
            rerender();
          }
        }
      ]
    });
  }

  function renderGroomingSection() {
    const routines = getRoutines();
    const day = Object.assign({ am: false, pm: false }, routines[todayKey()]);
    const items = getItems();
    const wrap = UI.html('<div></div>');
    wrap.appendChild(UI.html('<div class="section-title">Daily Grooming</div>'));

    const grid = UI.html('<div class="grid2"></div>');
    grid.appendChild(groomingCard('am', '🌅 AM', items.am, day));
    grid.appendChild(groomingCard('pm', '🌙 PM', items.pm, day));
    wrap.appendChild(grid);

    const streak = fullRoutineStreak(routines);
    const streakHtml =
      '<div class="small' + (streak >= 14 ? ' gold' : ' muted') + '">🔥 ' + streak +
      '-day full-routine streak' +
      (streak === 0 ? ' — run both today to light it' : '') +
      '</div>';
    const foot = UI.html(
      '<div class="row-between mt-1 mb-2">' + streakHtml +
        '<button class="btn btn-sm btn-ghost">✎ Edit items</button>' +
      '</div>'
    );
    foot.querySelector('button').addEventListener('click', openEditItems);
    wrap.appendChild(foot);
    return wrap;
  }

  /* ---------------- 2) haircut ---------------- */

  function renderHaircutSection() {
    const hc = getHaircut();
    const wrap = UI.html('<div></div>');
    wrap.appendChild(UI.html('<div class="section-title">Haircut</div>'));

    let badge, sub;
    if (hc.last) {
      const due = addDays(hc.last, hc.cadenceWeeks * 7);
      const n = dayDiff(due, todayKey());
      if (n > 0) badge = '<span class="badge">Due in ' + n + (n === 1 ? ' day' : ' days') + '</span>';
      else if (n === 0) badge = '<span class="badge badge-gold">Due now</span>';
      else badge = '<span class="badge badge-red">Overdue by ' + (-n) + (n === -1 ? ' day' : ' days') + '</span>';
      sub = 'Last cut ' + fmtShort(hc.last) + ' · next due ' + fmtShort(due) + '. A fresh cut is the cheapest upgrade you own.';
    } else {
      badge = '<span class="badge">Not logged</span>';
      sub = 'Log your last cut and Wingman keeps the clock for you.';
    }

    const card = UI.html(
      '<div class="card">' +
        '<div class="row-between mb-1">' +
          '<div class="card-title" style="margin-bottom:0">✂️ Fresh-cut clock</div>' + badge +
        '</div>' +
        '<div class="grid2">' +
          '<div class="field" style="margin-bottom:8px"><label class="label">Last cut</label>' +
            '<input type="date" class="input" data-last></div>' +
          '<div class="field" style="margin-bottom:8px"><label class="label">Every (weeks)</label>' +
            '<input type="number" class="input" min="1" max="52" step="1" data-cad></div>' +
        '</div>' +
        '<div class="card-sub mb-1">' + sub + '</div>' +
        '<button class="btn btn-sm btn-primary" data-cut>Just got cut ✂️</button>' +
      '</div>'
    );

    const lastInput = card.querySelector('[data-last]');
    lastInput.value = hc.last || '';
    lastInput.addEventListener('change', () => {
      const cur = getHaircut();
      cur.last = /^\d{4}-\d{2}-\d{2}$/.test(lastInput.value) ? lastInput.value : null;
      Store.set('style.haircut', cur);
      rerender();
    });

    const cadInput = card.querySelector('[data-cad]');
    cadInput.value = hc.cadenceWeeks;
    cadInput.addEventListener('change', () => {
      const cur = getHaircut();
      let c = parseInt(cadInput.value, 10);
      if (!isFinite(c) || c < 1) c = 3;
      cur.cadenceWeeks = Math.min(52, c);
      Store.set('style.haircut', cur);
      rerender();
    });

    card.querySelector('[data-cut]').addEventListener('click', () => {
      const cur = getHaircut();
      cur.last = todayKey();
      Store.set('style.haircut', cur);
      UI.toast('Fresh cut logged. Keep it tight. ✂️', 'success');
      rerender();
    });

    wrap.appendChild(card);
    return wrap;
  }

  /* ---------------- 3) wardrobe essentials ---------------- */

  function renderWardrobeSection() {
    const wardrobe = getWardrobe();
    const wrap = UI.html('<div></div>');
    wrap.appendChild(UI.html('<div class="section-title">Wardrobe Essentials</div>'));

    const count = WARDROBE.filter(n => wardrobe[n]).length;
    const pct = Math.round((count / WARDROBE.length) * 100);
    if (pct >= 50) Gamify.unlock('wardrobe-half'); // idempotent safety net

    const card = UI.html(
      '<div class="card">' +
        '<div class="row-between mb-1">' +
          '<div class="card-title" style="margin-bottom:0"><span data-w-pct>' + pct + '</span>% built</div>' +
          '<span class="badge" data-w-count>' + count + ' / ' + WARDROBE.length + '</span>' +
        '</div>' +
        '<div class="progress mb-1"><div class="progress-fill' + (pct === 100 ? ' green' : '') + '" data-w-fill style="width:' + pct + '%"></div></div>' +
        '<div class="card-sub mb-1">Fit beats logos. Twenty-four pieces, zero guesswork — check off what already earns its hanger.</div>' +
        '<div data-w-list></div>' +
      '</div>'
    );

    const listEl = card.querySelector('[data-w-list]');
    WARDROBE.forEach(name => {
      const checked = !!wardrobe[name];
      const row = UI.html(
        '<label class="checkbox-row"><input type="checkbox"' + (checked ? ' checked' : '') + '>' +
        '<span class="small' + (checked ? ' muted' : '') + '">' + esc(name) + '</span></label>'
      );
      const cb = row.querySelector('input');
      const span = row.querySelector('span');
      cb.addEventListener('change', () => {
        const w = getWardrobe();
        w[name] = cb.checked;
        Store.set('style.wardrobe', w);
        span.classList.toggle('muted', cb.checked);
        // update progress in place (no full re-render, so the scroll spot holds)
        const c = WARDROBE.filter(n => w[n]).length;
        const p = Math.round((c / WARDROBE.length) * 100);
        card.querySelector('[data-w-pct]').textContent = p;
        card.querySelector('[data-w-count]').textContent = c + ' / ' + WARDROBE.length;
        const fill = card.querySelector('[data-w-fill]');
        fill.style.width = p + '%';
        fill.classList.toggle('green', p === 100);
        if (p >= 50) Gamify.unlock('wardrobe-half');
        if (p === 100 && cb.checked) UI.toast('Full kit built. Nothing left to buy — just wear it well.', 'success');
      });
      listEl.appendChild(row);
    });

    wrap.appendChild(card);
    return wrap;
  }

  /* ---------------- 4) fragrance shelf ---------------- */

  function openAddFragrance() {
    const content = UI.html(
      '<div>' +
        '<div class="field"><label class="label">Name</label>' +
          '<input class="input" data-frag-name placeholder="e.g. Bleu de Chanel"></div>' +
        '<div class="field" style="margin-bottom:0"><label class="label">Season</label>' +
          '<div class="row">' +
            '<button class="chip" data-s="summer">☀️ Summer</button>' +
            '<button class="chip" data-s="winter">❄️ Winter</button>' +
            '<button class="chip active" data-s="all">🔁 All year</button>' +
          '</div></div>' +
      '</div>'
    );
    let season = 'all';
    content.querySelectorAll('.chip').forEach(ch => {
      ch.addEventListener('click', () => {
        content.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
        ch.classList.add('active');
        season = ch.dataset.s;
      });
    });
    UI.modal({
      title: 'Add fragrance',
      content,
      actions: [
        { label: 'Cancel', class: 'btn-ghost', onClick(close) { close(); } },
        {
          label: 'Add to shelf', class: 'btn-primary',
          onClick(close) {
            const name = content.querySelector('[data-frag-name]').value.trim();
            if (!name) { UI.toast('Give it a name first, ace.'); return; }
            const list = getFragrances();
            list.push({ id: uid(), name, season });
            Store.set('style.fragrances', list);
            close();
            UI.toast('On the shelf. 🧴', 'success');
            rerender();
          }
        }
      ]
    });
    setTimeout(() => {
      const i = content.querySelector('[data-frag-name]');
      if (i) i.focus();
    }, 80);
  }

  function renderFragranceSection() {
    const list = getFragrances();
    const wrap = UI.html('<div></div>');

    const head = UI.html(
      '<div class="row-between" style="margin:18px 0 8px">' +
        '<div class="section-title" style="margin:0">Fragrance Shelf</div>' +
        '<button class="btn btn-sm btn-ghost">⊕ Add</button>' +
      '</div>'
    );
    head.querySelector('button').addEventListener('click', openAddFragrance);
    wrap.appendChild(head);

    const card = UI.html('<div class="card"></div>');
    if (!list.length) {
      card.appendChild(UI.html(
        '<div class="empty"><span class="empty-icon">🧴</span>' +
        'One good fragrance beats ten mediocre ones.' +
        '<div class="small muted mt-1">Add your signature scent with ⊕ Add.</div></div>'
      ));
    } else {
      const season = currentSeason();
      const pool = list.filter(f => f.season === season || f.season === 'all');
      if (pool.length) {
        const pick = pool[hashStr(todayKey()) % pool.length]; // stable pick for the day
        card.appendChild(UI.html(
          '<div class="small">🎯 Today&#39;s pick: <b class="gold">' + esc(pick.name) + '</b> ' +
          '<span class="muted">(' + season + ' rotation)</span></div>'
        ));
      } else {
        card.appendChild(UI.html(
          '<div class="small muted">🎯 Nothing tagged for ' + season +
          ' — mark one &#39;all year&#39; or add a seasonal pick.</div>'
        ));
      }
      card.appendChild(UI.html('<div class="divider"></div>'));
      list.forEach(f => {
        const row = UI.html(
          '<div class="list-item">' +
            '<div class="list-item-title" style="flex:1">' + esc(f.name) + '</div>' +
            '<span class="pill">' + seasonLabel(f.season) + '</span>' +
            '<button class="btn btn-ghost btn-sm" aria-label="Remove fragrance">✕</button>' +
          '</div>'
        );
        row.querySelector('button').addEventListener('click', async () => {
          const ok = await UI.confirm('Take "' + f.name + '" off the shelf?', { danger: true, okLabel: 'Remove' });
          if (!ok) return;
          Store.set('style.fragrances', getFragrances().filter(x => x.id !== f.id));
          UI.toast('Off the shelf.');
          rerender();
        });
        card.appendChild(row);
      });
    }
    wrap.appendChild(card);
    return wrap;
  }

  /* ---------------- 5) style intel ---------------- */

  function renderTipSection() {
    const pool = tipPool();
    const wrap = UI.html('<div></div>');
    wrap.appendChild(UI.html('<div class="section-title">Style Intel</div>'));

    const card = UI.html('<div class="card"></div>');
    if (!pool.length) {
      card.appendChild(UI.html(
        '<div class="empty"><span class="empty-icon">🕶️</span>Intel feed offline — no style tips loaded yet.</div>'
      ));
    } else {
      if (tipIdx === null || tipIdx >= pool.length) tipIdx = Math.floor(Math.random() * pool.length);
      card.innerHTML =
        '<div class="row-between mb-1">' +
          '<div class="card-title" style="margin-bottom:0">🕶️ Intel drop</div>' +
          '<span class="pill" data-tip-cat></span>' +
        '</div>' +
        '<p class="small" data-tip-text></p>' +
        '<button class="btn btn-ghost btn-sm mt-1">Another</button>';
      const catEl = card.querySelector('[data-tip-cat]');
      const textEl = card.querySelector('[data-tip-text]');
      const apply = () => {
        const t = pool[tipIdx];
        catEl.textContent = t.category;
        textEl.textContent = t.text;
      };
      apply();
      card.querySelector('button').addEventListener('click', () => {
        tipIdx = randomTipIdx(pool, tipIdx);
        apply();
      });
    }
    wrap.appendChild(card);
    return wrap;
  }

  /* ---------------- render + registration ---------------- */

  function render(container) {
    rootEl = container;
    container.innerHTML = '';
    container.appendChild(renderGroomingSection());
    container.appendChild(renderHaircutSection());
    container.appendChild(renderWardrobeSection());
    container.appendChild(renderFragranceSection());
    container.appendChild(renderTipSection());
    // idempotent safety net in case the 14th day completed elsewhere
    if (fullRoutineStreak(getRoutines()) >= 14) Gamify.unlock('routine-streak-14');
  }

  App.registerModule({
    id: 'style',
    title: 'Style',
    icon: '🧥',
    order: 9,
    primary: false,
    render(container) { render(container); }
  });
})();
