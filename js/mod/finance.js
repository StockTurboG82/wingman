/* WINGMAN — Money module (finance)
   Sections: No-Spend tracker, Savings Goals, Net Worth, Money Intel.
   Stores: finance.goals, finance.noSpend, finance.networth, finance.nsAwarded (internal XP guard) */
(function () {
  'use strict';

  var MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'];

  var FALLBACK_TIPS = [
    'Pay yourself first. Automate a transfer on payday before the money gets a vote.',
    'The 24-hour rule: any non-essential buy over $50 waits a day. Most wants expire overnight.',
    'Track every dollar for one month. You can\'t command what you don\'t measure.'
  ];

  var root = null;      // current render container
  var currentTip = null; // last shown intel tip (avoid repeats)

  /* ---------------- helpers ---------------- */

  function round2(x) {
    return Math.round((Number(x) || 0) * 100) / 100;
  }

  function money(n) {
    n = Number(n);
    if (!isFinite(n)) n = 0;
    return (n < 0 ? '-$' : '$') + Math.abs(n).toLocaleString(undefined, { maximumFractionDigits: 2 });
  }

  function getGoals() {
    var g = Store.get('finance.goals', []);
    return Array.isArray(g) ? g : [];
  }
  function getNoSpend() {
    var ns = Store.get('finance.noSpend', {});
    return (ns && typeof ns === 'object' && !Array.isArray(ns)) ? ns : {};
  }
  function getNetworth() {
    var l = Store.get('finance.networth', []);
    return Array.isArray(l) ? l : [];
  }
  function financeTips() {
    var all = (window.DATA && Array.isArray(DATA.TIPS)) ? DATA.TIPS : [];
    var tips = all.filter(function (t) { return t && t.category === 'finance' && t.text; });
    return tips.length ? tips : FALLBACK_TIPS.map(function (text) { return { text: text }; });
  }

  function rerender() {
    if (root && root.isConnected) render(root);
  }

  /* Section header with an optional action button on the right. */
  function sectionHeader(title, btnLabel, onClick) {
    if (!btnLabel) return UI.html('<div class="section-title">' + esc(title) + '</div>');
    var row = UI.html(
      '<div class="row-between" style="margin:18px 0 8px">' +
        '<div class="section-title" style="margin:0">' + esc(title) + '</div>' +
        '<button class="btn btn-ghost btn-sm"></button>' +
      '</div>'
    );
    var btn = row.querySelector('button');
    btn.textContent = btnLabel;
    btn.addEventListener('click', onClick);
    return row;
  }

  /* Number-entry modal. opts: {title, label, hint, placeholder, okLabel,
     allowNegative, requirePositive, onSave(value)} */
  function promptNumber(opts) {
    var wrap = document.createElement('div');
    var field = UI.html(
      '<div class="field"><label class="label"></label>' +
      '<input class="input" type="number" step="any"></div>'
    );
    field.querySelector('.label').textContent = opts.label || 'Amount ($)';
    var input = field.querySelector('input');
    input.placeholder = opts.placeholder || '0';
    if (!opts.allowNegative) input.min = '0';
    wrap.appendChild(field);
    if (opts.hint) {
      var h = UI.html('<div class="small muted"></div>');
      h.textContent = opts.hint;
      wrap.appendChild(h);
    }

    function submit(close) {
      var v = parseFloat(input.value);
      if (isNaN(v)) { UI.toast('Enter a number, pilot.'); input.focus(); return; }
      if (!opts.allowNegative && v < 0) { UI.toast('No negatives on this one.'); input.focus(); return; }
      if (opts.requirePositive && v <= 0) { UI.toast('Make it more than zero.'); input.focus(); return; }
      close();
      opts.onSave(round2(v));
    }

    var m = UI.modal({
      title: opts.title || 'Enter amount',
      content: wrap,
      actions: [
        { label: 'Cancel', class: 'btn-ghost' },
        { label: opts.okLabel || 'Save', class: 'btn-primary', onClick: function (close) { submit(close); } }
      ]
    });
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(m.close); });
    setTimeout(function () { input.focus(); }, 80);
  }

  /* ---------------- 1) NO-SPEND ---------------- */

  function toggleNoSpend() {
    var ns = getNoSpend();
    var today = todayKey();
    if (ns[today]) {
      // Toggle off: remove the day, no XP clawback.
      delete ns[today];
      Store.set('finance.noSpend', ns);
      UI.toast('Unchecked. Honest logs only.');
    } else {
      ns[today] = true;
      Store.set('finance.noSpend', ns);
      var awarded = Store.get('finance.nsAwarded', {});
      if (!awarded || typeof awarded !== 'object' || Array.isArray(awarded)) awarded = {};
      if (!awarded[today]) {
        awarded[today] = true;
        Store.set('finance.nsAwarded', awarded);
        Gamify.addXP(10, 'No-spend day');
      } else {
        UI.toast('Locked back in. Wallet stays holstered.', 'success');
      }
      var keys = Object.keys(ns);
      if (computeStreak(keys) >= 7) Gamify.unlock('nospend-streak-7');
      if (keys.length >= 30) Gamify.unlock('nospend-30');
    }
    rerender();
  }

  function renderNoSpend(el) {
    var ns = getNoSpend();
    var today = todayKey();
    var done = !!ns[today];
    var keys = Object.keys(ns);
    var streak = computeStreak(keys);

    el.appendChild(sectionHeader('No-Spend'));

    var card = UI.html(
      '<div class="card">' +
        '<div class="row" style="gap:14px">' +
          '<button class="check' + (done ? ' done' : '') + '" ' +
            'style="width:50px;height:50px;min-width:50px;font-size:22px" ' +
            'aria-label="Toggle no-spend day"></button>' +
          '<div>' +
            '<div class="card-title" style="margin-bottom:1px">No-spend day</div>' +
            '<div class="card-sub">' + fmtLong(today) + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="small muted mt-1">' +
          (done
            ? 'Zero dollars out the door today. That\'s discipline you can count.'
            : 'Nothing spent today? Tap the circle. Every $0 day is money that stays on your side.') +
        '</div>' +
      '</div>'
    );
    card.querySelector('.check').addEventListener('click', toggleNoSpend);
    el.appendChild(card);

    el.appendChild(UI.html(
      '<div class="stats-row" style="margin-bottom:12px">' +
        '<div class="stat-card"><div class="stat-value">🔥 ' + streak + '</div>' +
          '<div class="stat-label">Streak</div></div>' +
        '<div class="stat-card"><div class="stat-value">' + keys.length + '</div>' +
          '<div class="stat-label">No-spend days</div></div>' +
      '</div>'
    ));

    // Month grid — current month, Sunday-first, leading blanks.
    var now = new Date();
    var y = now.getFullYear(), m = now.getMonth();
    var lead = new Date(y, m, 1).getDay();
    var daysInMonth = new Date(y, m + 1, 0).getDate();
    var cells = '';
    ['S', 'M', 'T', 'W', 'T', 'F', 'S'].forEach(function (d) {
      cells += '<div class="center small muted" style="font-weight:700">' + d + '</div>';
    });
    for (var b = 0; b < lead; b++) cells += '<div></div>';
    for (var d = 1; d <= daysInMonth; d++) {
      var k = dateKey(new Date(y, m, d));
      var cls = 'day-cell' + (ns[k] ? ' done' : '') + (k === today ? ' today' : '');
      cells += '<div class="' + cls + '">' + d + '</div>';
    }
    el.appendChild(UI.html(
      '<div class="card">' +
        '<div class="card-title">' + MONTH_NAMES[m] + ' ' + y + '</div>' +
        '<div class="week-grid mt-1">' + cells + '</div>' +
      '</div>'
    ));
  }

  /* ---------------- 2) SAVINGS GOALS ---------------- */

  function celebrateFunded(goal) {
    Gamify.unlock('savings-first');
    UI.modal({
      title: '💰 FUNDED',
      content:
        '<div class="center stack">' +
          '<div style="font-size:56px">💰</div>' +
          '<div class="big-num gold">FUNDED</div>' +
          '<div>' + esc(goal.name) + ' — ' + money(goal.target) + ' banked.</div>' +
          '<p class="muted small">You set the target. You hit the target. That\'s the whole game.</p>' +
        '</div>',
      actions: [{ label: 'Roger that', class: 'btn-primary' }]
    });
  }

  function newGoalModal() {
    var wrap = document.createElement('div');
    wrap.innerHTML =
      '<div class="field"><label class="label">Goal name</label>' +
        '<input class="input" type="text" maxlength="48" placeholder="Emergency fund"></div>' +
      '<div class="field"><label class="label">Target ($)</label>' +
        '<input class="input" type="number" step="any" min="0" placeholder="3000"></div>' +
      '<div class="field"><label class="label">Starting amount ($, optional)</label>' +
        '<input class="input" type="number" step="any" min="0" placeholder="0"></div>';
    var inputs = wrap.querySelectorAll('input');
    var nameI = inputs[0], targetI = inputs[1], startI = inputs[2];

    function submit(close) {
      var name = nameI.value.trim();
      var target = parseFloat(targetI.value);
      var start = parseFloat(startI.value);
      if (!name) { UI.toast('Give the mission a name.'); nameI.focus(); return; }
      if (isNaN(target) || target <= 0) { UI.toast('Target needs to be more than $0.'); targetI.focus(); return; }
      var saved = (isNaN(start) || start < 0) ? 0 : start;
      var goal = {
        id: uid(),
        name: name,
        target: round2(target),
        saved: round2(saved),
        completedAt: null
      };
      var funded = goal.saved >= goal.target;
      if (funded) goal.completedAt = todayKey();
      var goals = getGoals();
      goals.push(goal);
      Store.set('finance.goals', goals);
      close();
      if (funded) celebrateFunded(goal);
      else UI.toast('Goal locked in: ' + name, 'success');
      rerender();
    }

    var m = UI.modal({
      title: 'New savings goal',
      content: wrap,
      actions: [
        { label: 'Cancel', class: 'btn-ghost' },
        { label: 'Create', class: 'btn-primary', onClick: function (close) { submit(close); } }
      ]
    });
    startI.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(m.close); });
    setTimeout(function () { nameI.focus(); }, 80);
  }

  function addFunds(goalId) {
    var goals = getGoals();
    var goal = goals.find(function (g) { return g && g.id === goalId; });
    if (!goal) return;
    promptNumber({
      title: 'Add funds',
      label: 'Amount to add ($)',
      hint: money(Math.max(0, round2((Number(goal.target) || 0) - (Number(goal.saved) || 0)))) +
            ' left to fully fund "' + goal.name + '".',
      okLabel: 'Add it',
      requirePositive: true,
      onSave: function (amount) {
        // Re-read for safety, then mutate.
        var list = getGoals();
        var g = list.find(function (x) { return x && x.id === goalId; });
        if (!g) return;
        g.saved = round2((Number(g.saved) || 0) + amount);
        var justFunded = false;
        if (g.saved >= (Number(g.target) || 0) && !g.completedAt) {
          g.completedAt = todayKey();
          justFunded = true;
        }
        Store.set('finance.goals', list);
        if (justFunded) celebrateFunded(g);
        else UI.toast('+' + money(amount) + ' → ' + g.name, 'success');
        rerender();
      }
    });
  }

  async function deleteGoal(goalId) {
    var goals = getGoals();
    var goal = goals.find(function (g) { return g && g.id === goalId; });
    if (!goal) return;
    var ok = await UI.confirm(
      'Scrub "' + goal.name + '"? Its ' + money(goal.saved) + ' of progress goes with it.',
      { danger: true, okLabel: 'Delete' }
    );
    if (!ok) return;
    Store.set('finance.goals', goals.filter(function (g) { return !g || g.id !== goalId; }));
    UI.toast('Goal deleted.');
    rerender();
  }

  function renderGoals(el) {
    var goals = getGoals();
    el.appendChild(sectionHeader('Savings Goals', '⊕ New goal', newGoalModal));

    if (!goals.length) {
      el.appendChild(UI.html(
        '<div class="card"><div class="empty"><span class="empty-icon">🏦</span>' +
        'Emergency fund first. 3 months of expenses. That\'s the mission.</div></div>'
      ));
      return;
    }

    goals.forEach(function (g) {
      if (!g) return;
      var target = Number(g.target) || 0;
      var saved = Number(g.saved) || 0;
      var pct = target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0;
      var remaining = Math.max(0, round2(target - saved));
      var card = UI.html(
        '<div class="card">' +
          '<div class="row-between">' +
            '<div class="card-title" style="margin-bottom:0">' + esc(g.name) +
              (g.completedAt ? ' <span class="badge badge-green">FUNDED</span>' : '') +
            '</div>' +
            '<button class="btn btn-ghost btn-sm" data-del aria-label="Delete goal" ' +
              'style="border:none;color:var(--muted);padding:4px 8px">✕</button>' +
          '</div>' +
          '<div class="card-sub">' + money(saved) + ' of ' + money(target) + ' · ' + pct + '%</div>' +
          '<div class="progress mt-1"><div class="progress-fill' + (g.completedAt ? ' green' : '') + '" ' +
            'style="width:' + pct + '%"></div></div>' +
          '<div class="row mt-1">' +
            '<button class="btn btn-sm" data-add>Add funds</button>' +
            '<div class="small muted right">' +
              (g.completedAt
                ? 'Funded ' + fmtShort(g.completedAt)
                : money(remaining) + ' to go') +
            '</div>' +
          '</div>' +
        '</div>'
      );
      card.querySelector('[data-add]').addEventListener('click', function () { addFunds(g.id); });
      card.querySelector('[data-del]').addEventListener('click', function () { deleteGoal(g.id); });
      el.appendChild(card);
    });
  }

  /* ---------------- 3) NET WORTH ---------------- */

  function logSnapshot() {
    promptNumber({
      title: 'Log net worth',
      label: 'Net worth ($ — negatives allowed)',
      hint: 'Assets minus debts. Honest number, once a month.',
      okLabel: 'Log it',
      allowNegative: true,
      onSave: function (amount) {
        var list = getNetworth();
        list.push({ date: todayKey(), amount: amount });
        Store.set('finance.networth', list);
        UI.toast('Snapshot logged: ' + money(amount), 'success');
        rerender();
      }
    });
  }

  async function deleteSnapshot(storeIndex) {
    var list = getNetworth();
    var snap = list[storeIndex];
    if (!snap) return;
    var ok = await UI.confirm(
      'Delete the ' + fmtShort(snap.date) + ' snapshot (' + money(snap.amount) + ')?',
      { danger: true, okLabel: 'Delete' }
    );
    if (!ok) return;
    list.splice(storeIndex, 1);
    Store.set('finance.networth', list);
    UI.toast('Snapshot deleted.');
    rerender();
  }

  function renderNetWorth(el) {
    var raw = getNetworth();
    var list = raw.filter(function (s) { return s && s.date; });
    var sorted = list.slice().sort(function (a, b) {
      return a.date < b.date ? -1 : (a.date > b.date ? 1 : 0);
    });

    el.appendChild(sectionHeader('Net Worth', 'Log snapshot', logSnapshot));

    if (!sorted.length) {
      el.appendChild(UI.html(
        '<div class="card"><div class="empty"><span class="empty-icon">📊</span>' +
        'No snapshots yet. Add it all up — what you own minus what you owe — and log the real number.' +
        '<div class="small muted mt-1">Assets minus debts. Honest number, once a month.</div>' +
        '</div></div>'
      ));
      return;
    }

    var latest = sorted[sorted.length - 1];
    var prev = sorted.length > 1 ? sorted[sorted.length - 2] : null;
    var latestAmt = Number(latest.amount) || 0;
    var deltaHtml = '<span class="small muted">First snapshot on record. Baseline set.</span>';
    if (prev) {
      var diff = round2(latestAmt - (Number(prev.amount) || 0));
      if (diff > 0) {
        deltaHtml = '<span class="small green">▲ ' + money(diff) + ' since ' + fmtShort(prev.date) + '</span>';
      } else if (diff < 0) {
        deltaHtml = '<span class="small red">▼ ' + money(Math.abs(diff)) + ' since ' + fmtShort(prev.date) + '</span>';
      } else {
        deltaHtml = '<span class="small muted">Flat since ' + fmtShort(prev.date) + '. Hold the line.</span>';
      }
    }

    var card = UI.html(
      '<div class="card">' +
        '<div class="big-num' + (latestAmt < 0 ? ' red' : '') + '">' + money(latestAmt) + '</div>' +
        '<div class="mt-1">' + deltaHtml + '</div>' +
        (sorted.length >= 2 ? '<canvas class="mt-2"></canvas>' : '') +
        '<div class="small muted mt-1">Assets minus debts. Honest number, once a month.</div>' +
      '</div>'
    );
    el.appendChild(card);

    if (sorted.length >= 2) {
      var canvas = card.querySelector('canvas');
      var pts = sorted.slice(-12).map(function (s) {
        return { label: fmtShort(s.date), value: Number(s.amount) || 0 };
      });
      requestAnimationFrame(function () {
        if (canvas.isConnected) Charts.line(canvas, pts, { height: 150 });
      });
    }

    // History — last 6, most recent first.
    var recent = sorted.slice(-6).reverse();
    var histCard = UI.html('<div class="card"></div>');
    recent.forEach(function (s) {
      var amt = Number(s.amount) || 0;
      var item = UI.html(
        '<div class="list-item">' +
          '<div>' +
            '<div class="list-item-title' + (amt < 0 ? ' red' : '') + '">' + money(amt) + '</div>' +
            '<div class="list-item-sub">' + fmtLong(s.date) + '</div>' +
          '</div>' +
          '<button class="btn btn-ghost btn-sm right" aria-label="Delete snapshot" ' +
            'style="border:none;color:var(--muted);padding:4px 8px">✕</button>' +
        '</div>'
      );
      item.querySelector('button').addEventListener('click', function () {
        // Index into the raw stored array (list shares object refs with raw).
        deleteSnapshot(raw.indexOf(s));
      });
      histCard.appendChild(item);
    });
    el.appendChild(histCard);
  }

  /* ---------------- 4) MONEY INTEL ---------------- */

  function renderIntel(el) {
    el.appendChild(sectionHeader('Money Intel'));
    var tips = financeTips();
    var card = UI.html(
      '<div class="card">' +
        '<div data-tip style="font-size:14px;line-height:1.55"></div>' +
        '<div class="row mt-2"><button class="btn btn-ghost btn-sm">Another</button></div>' +
      '</div>'
    );
    var tipEl = card.querySelector('[data-tip]');
    var btn = card.querySelector('button');

    function showTip() {
      var t = tips[Math.floor(Math.random() * tips.length)];
      var guard = 0;
      while (tips.length > 1 && t.text === currentTip && guard++ < 20) {
        t = tips[Math.floor(Math.random() * tips.length)];
      }
      currentTip = t.text;
      tipEl.textContent = '💡 ' + t.text;
    }

    showTip();
    if (tips.length < 2) btn.disabled = true;
    btn.addEventListener('click', showTip);
    el.appendChild(card);
  }

  /* ---------------- render & register ---------------- */

  function render(container) {
    root = container;
    container.innerHTML = '';
    renderNoSpend(container);
    renderGoals(container);
    renderNetWorth(container);
    renderIntel(container);
  }

  App.registerModule({
    id: 'finance',
    title: 'Money',
    icon: '💰',
    order: 10,
    primary: false,
    render: render
  });
})();
