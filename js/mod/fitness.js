/* WINGMAN — Body module (weight, PRs, tape measurements) */
(function () {
  'use strict';

  /* ---------------- state ---------------- */
  let root = null;
  let activeTab = 'weight';

  const TAPE_FIELDS = [
    { key: 'chest',     label: 'Chest',     abbr: 'Ch' },
    { key: 'waist',     label: 'Waist',     abbr: 'Wa' },
    { key: 'arms',      label: 'Arms',      abbr: 'Ar' },
    { key: 'shoulders', label: 'Shoulders', abbr: 'Sh' },
    { key: 'thighs',    label: 'Thighs',    abbr: 'Th' }
  ];

  /* ---------------- helpers ---------------- */
  function unit() {
    const s = Store.get('settings', {}) || {};
    return s.units || 'lb';
  }
  function tapeUnit() { return unit() === 'kg' ? 'cm' : 'in'; }

  function byDate(a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; }

  function fmtNum(v) {
    if (v == null || typeof v !== 'number' || !isFinite(v)) return '—';
    return (Math.round(v * 10) / 10).toLocaleString(undefined, { maximumFractionDigits: 1 });
  }

  function getWeights() {
    const w = Store.get('fitness.weight', []);
    if (!Array.isArray(w)) return [];
    return w.filter(e => e && typeof e.date === 'string' && typeof e.value === 'number' && isFinite(e.value))
            .slice().sort(byDate);
  }
  function getGoal() {
    const g = Store.get('fitness.goalWeight', null);
    return (typeof g === 'number' && isFinite(g)) ? g : null;
  }
  function getPRs() {
    const p = Store.get('fitness.prs', []);
    if (!Array.isArray(p)) return [];
    return p.filter(x => x && x.id && typeof x.lift === 'string');
  }
  function getMeasures() {
    const m = Store.get('fitness.measure', []);
    if (!Array.isArray(m)) return [];
    return m.filter(e => e && typeof e.date === 'string').slice().sort(byDate);
  }

  function refresh() {
    if (root && root.isConnected) render(root);
    else App.rerender();
  }

  function focusSoon(input) {
    setTimeout(() => {
      try { input.focus(); input.select(); } catch (e) { /* no-op */ }
    }, 60);
  }

  /* ================================================================
     WEIGHT
     ================================================================ */
  function renderWeight(content) {
    const weights = getWeights();
    const goal = getGoal();
    const u = unit();
    const latest = weights.length ? weights[weights.length - 1] : null;

    content.appendChild(UI.html(
      '<p class="small muted mb-1">Gym sessions live in Habits — this is your scoreboard.</p>'
    ));

    /* --- main card: current weight, delta, goal, log button --- */
    const card = UI.html('<div class="card"></div>');

    card.appendChild(UI.html(
      '<div>' +
        '<span class="big-num">' + (latest ? fmtNum(latest.value) : '—') + '</span> ' +
        '<span class="muted">' + esc(u) + '</span>' +
      '</div>'
    ));
    if (latest) {
      card.appendChild(UI.html('<div class="card-sub">Last weigh-in: ' + esc(fmtLong(latest.date)) + '</div>'));
    } else {
      card.appendChild(UI.html('<div class="card-sub">No weigh-ins yet.</div>'));
    }

    const delta = weightDelta(weights, goal);
    if (delta) {
      card.appendChild(UI.html('<div class="small ' + delta.cls + ' mt-1" style="font-weight:700">' + delta.text + '</div>'));
    } else if (latest) {
      card.appendChild(UI.html('<div class="small muted mt-1">One more weigh-in and your 30-day trend shows up here.</div>'));
    }

    card.appendChild(UI.html('<hr class="divider">'));

    if (goal != null) {
      const row = UI.html(
        '<div class="row-between">' +
          '<div class="small">Goal: <b>' + fmtNum(goal) + ' ' + esc(u) + '</b>' +
            (latest
              ? ' <span class="muted">— ' + fmtNum(Math.abs(latest.value - goal)) + ' to go</span>'
              : ' <span class="muted">— log a weigh-in to track it</span>') +
          '</div>' +
        '</div>'
      );
      const edit = UI.html('<button class="btn btn-ghost btn-sm">Edit</button>');
      edit.addEventListener('click', openGoalModal);
      row.appendChild(edit);
      card.appendChild(row);

      let pct = 0;
      if (latest) {
        const first = weights[0].value;
        const span = first - goal;
        if (span === 0) pct = (latest.value === goal) ? 100 : 0;
        else pct = ((first - latest.value) / span) * 100;
        pct = Math.max(0, Math.min(100, Math.round(pct)));
      }
      card.appendChild(UI.html(
        '<div class="progress mt-1"><div class="progress-fill' + (pct >= 100 ? ' green' : '') + '" style="width:' + pct + '%"></div></div>'
      ));
      if (latest && pct >= 100) {
        card.appendChild(UI.html('<div class="small green mt-1">Goal hit. Enjoy it for a minute — then set the next target.</div>'));
      }
    } else {
      const row = UI.html('<div class="row-between"><span class="small muted">No goal set. A target keeps you honest.</span></div>');
      const setBtn = UI.html('<button class="btn btn-primary btn-sm">Set goal</button>');
      setBtn.addEventListener('click', openGoalModal);
      row.appendChild(setBtn);
      card.appendChild(row);
    }

    const logBtn = UI.html('<button class="btn btn-primary btn-block mt-2">Log weight</button>');
    logBtn.addEventListener('click', openLogWeight);
    card.appendChild(logBtn);
    content.appendChild(card);

    /* --- empty state --- */
    if (!weights.length) {
      content.appendChild(UI.html(
        '<div class="card"><div class="empty"><span class="empty-icon">⚖️</span>' +
        'Nothing on record yet.<br>Step on the scale and log the first number — you can\'t manage what you don\'t measure.' +
        '</div></div>'
      ));
      return;
    }

    /* --- chart card: last 90 days --- */
    const chartCard = UI.html('<div class="card"><div class="card-title">Last 90 days</div></div>');
    const cutoff = addDays(todayKey(), -90);
    const pts = weights.filter(w => w.date >= cutoff)
                       .map(w => ({ label: fmtShort(w.date), value: w.value }));
    if (pts.length >= 2) {
      const canvas = document.createElement('canvas');
      chartCard.appendChild(canvas);
      content.appendChild(chartCard);
      requestAnimationFrame(() => Charts.line(canvas, pts));
    } else {
      chartCard.appendChild(UI.html(
        '<p class="small muted">Log two or more weigh-ins inside 90 days and your trend line shows up here.</p>'
      ));
      content.appendChild(chartCard);
    }

    /* --- recent entries --- */
    const recent = UI.html('<div class="card"><div class="card-title">Recent weigh-ins</div></div>');
    weights.slice(-10).reverse().forEach(w => {
      const row = UI.html(
        '<div class="list-item">' +
          '<div style="flex:1">' +
            '<div class="list-item-title">' + fmtNum(w.value) + ' ' + esc(u) + '</div>' +
            '<div class="list-item-sub">' + esc(fmtLong(w.date)) + '</div>' +
          '</div>' +
        '</div>'
      );
      const del = UI.html('<button class="btn btn-ghost btn-sm" aria-label="Delete entry">✕</button>');
      del.addEventListener('click', () => deleteWeight(w.date));
      row.appendChild(del);
      recent.appendChild(row);
    });
    content.appendChild(recent);
  }

  function weightDelta(weights, goal) {
    if (weights.length < 2) return null;
    const latest = weights[weights.length - 1];
    const targetMs = keyToDate(addDays(todayKey(), -30)).getTime();
    let past = null, bestDiff = Infinity;
    for (let i = 0; i < weights.length - 1; i++) {
      const diff = Math.abs(keyToDate(weights[i].date).getTime() - targetMs);
      if (diff <= bestDiff) { bestDiff = diff; past = weights[i]; }
    }
    if (!past) return null;
    const change = Math.round((latest.value - past.value) * 10) / 10;
    let cls = 'muted';
    if (goal != null && change !== 0) {
      const before = Math.abs(goal - past.value);
      const after = Math.abs(goal - latest.value);
      cls = after < before ? 'green' : after > before ? 'red' : 'muted';
    }
    const days = Math.round((keyToDate(latest.date).getTime() - keyToDate(past.date).getTime()) / 86400000);
    const spanTxt = days + ' day' + (days === 1 ? '' : 's');
    const text = change === 0
      ? 'Holding steady over ' + spanTxt
      : (change < 0 ? '▼' : '▲') + ' ' + fmtNum(Math.abs(change)) + ' ' + esc(unit()) + ' in ' + spanTxt;
    return { text, cls };
  }

  function openLogWeight() {
    const weights = getWeights();
    const last = weights.length ? weights[weights.length - 1].value : null;
    const content = UI.html(
      '<div>' +
        '<div class="field">' +
          '<label class="label">Weight (' + esc(unit()) + ')</label>' +
          '<input class="input" type="number" step="0.1" min="0" inputmode="decimal">' +
        '</div>' +
        '<p class="small muted">Same scale, same time of day. Consistency beats precision.</p>' +
      '</div>'
    );
    const input = content.querySelector('input');
    if (last != null) input.value = last;
    UI.modal({
      title: 'Log weight',
      content,
      actions: [
        { label: 'Cancel', class: 'btn-ghost', onClick(close) { close(); } },
        { label: 'Save', class: 'btn-primary', onClick(close) {
            const v = parseFloat(input.value);
            if (!isFinite(v) || v <= 0) { UI.toast('Enter a valid weight'); return; }
            saveWeight(v);
            close();
          } }
      ]
    });
    focusSoon(input);
  }

  function saveWeight(v) {
    const weights = getWeights();
    const t = todayKey();
    const existing = weights.find(w => w.date === t);
    if (existing) existing.value = v;
    else weights.push({ date: t, value: v });
    weights.sort(byDate);
    Store.set('fitness.weight', weights);
    if (existing) UI.toast('Today\'s weigh-in updated', 'success');
    else Gamify.addXP(5, 'Weight logged'); // XP once per day — re-saves just update
    if (weights.length >= 10) Gamify.unlock('weight-10');
    refresh();
  }

  async function deleteWeight(date) {
    const ok = await UI.confirm('Delete the ' + fmtShort(date) + ' weigh-in?', { danger: true, okLabel: 'Delete' });
    if (!ok) return;
    Store.set('fitness.weight', getWeights().filter(w => w.date !== date));
    UI.toast('Entry deleted');
    refresh();
  }

  function openGoalModal() {
    const goal = getGoal();
    const content = UI.html(
      '<div>' +
        '<div class="field">' +
          '<label class="label">Goal weight (' + esc(unit()) + ')</label>' +
          '<input class="input" type="number" step="0.1" min="0" inputmode="decimal">' +
        '</div>' +
        '<p class="small muted">Leave it blank to clear the goal.</p>' +
      '</div>'
    );
    const input = content.querySelector('input');
    if (goal != null) input.value = goal;
    UI.modal({
      title: goal != null ? 'Edit goal' : 'Set goal',
      content,
      actions: [
        { label: 'Cancel', class: 'btn-ghost', onClick(close) { close(); } },
        { label: 'Save', class: 'btn-primary', onClick(close) {
            const raw = String(input.value || '').trim();
            if (raw === '') {
              Store.set('fitness.goalWeight', null);
              UI.toast('Goal cleared');
              close(); refresh(); return;
            }
            const v = parseFloat(raw);
            if (!isFinite(v) || v <= 0) { UI.toast('Enter a valid weight'); return; }
            Store.set('fitness.goalWeight', v);
            UI.toast('Goal locked in: ' + fmtNum(v) + ' ' + unit(), 'success');
            close(); refresh();
          } }
      ]
    });
    focusSoon(input);
  }

  /* ================================================================
     PRs
     ================================================================ */
  function renderPRs(content) {
    const prs = getPRs();

    const btn = UI.html('<button class="btn btn-primary btn-block mb-2">⊕ New PR</button>');
    btn.addEventListener('click', openNewPR);
    content.appendChild(btn);

    if (!prs.length) {
      content.appendChild(UI.html(
        '<div class="card"><div class="empty"><span class="empty-icon">🏆</span>' +
        'No PRs on the board.<br>Pick a lift, log a baseline, then spend the next year beating it.' +
        '</div></div>'
      ));
      return;
    }

    prs.forEach(p => {
      const hist = (Array.isArray(p.history) ? p.history : [])
        .filter(h => h && typeof h.date === 'string' && typeof h.value === 'number' && isFinite(h.value))
        .slice().sort(byDate);

      let best = null;
      hist.forEach(h => { if (!best || h.value > best.value) best = h; });

      const card = UI.html('<div class="card clickable"></div>');
      card.appendChild(UI.html('<div class="card-title">' + esc(p.lift) + '</div>'));
      card.appendChild(UI.html('<div><span class="big-num gold">' + (best ? fmtNum(best.value) : '—') + '</span></div>'));
      if (best) card.appendChild(UI.html('<div class="card-sub">since ' + esc(fmtShort(best.date)) + '</div>'));
      if (hist.length) {
        const last3 = hist.slice(-3).reverse()
          .map(h => esc(fmtShort(h.date)) + ' — ' + fmtNum(h.value))
          .join(' · ');
        card.appendChild(UI.html('<div class="small muted mt-1">' + last3 + '</div>'));
      } else {
        card.appendChild(UI.html('<div class="small muted mt-1">No entries yet — log one.</div>'));
      }
      card.addEventListener('click', () => openLiftDetail(p.id));
      content.appendChild(card);
    });
  }

  function openNewPR() {
    const prs = getPRs();
    const content = UI.html('<div></div>');

    const liftField = UI.html('<div class="field"><label class="label">Lift</label></div>');
    const sel = document.createElement('select');
    sel.className = 'select';
    prs.forEach(p => {
      const o = document.createElement('option');
      o.value = p.id;
      o.textContent = p.lift;
      sel.appendChild(o);
    });
    const newOpt = document.createElement('option');
    newOpt.value = '__new';
    newOpt.textContent = '＋ New lift…';
    sel.appendChild(newOpt);
    liftField.appendChild(sel);
    content.appendChild(liftField);

    const nameField = UI.html(
      '<div class="field"><label class="label">New lift name</label>' +
      '<input class="input" type="text" maxlength="40" placeholder="Bench / Squat / Deadlift / OHP / Pull-ups"></div>'
    );
    const nameInput = nameField.querySelector('input');
    content.appendChild(nameField);

    const valField = UI.html(
      '<div class="field"><label class="label">Value</label>' +
      '<input class="input" type="number" step="any" min="0" inputmode="decimal"></div>'
    );
    const valInput = valField.querySelector('input');
    content.appendChild(valField);

    content.appendChild(UI.html(
      '<p class="small muted">Log weight, reps, or points — whatever number you\'re beating.</p>'
    ));

    function syncNameField() {
      nameField.style.display = (sel.value === '__new') ? '' : 'none';
    }
    if (!prs.length) sel.value = '__new';
    syncNameField();
    sel.addEventListener('change', syncNameField);

    UI.modal({
      title: 'New PR',
      content,
      actions: [
        { label: 'Cancel', class: 'btn-ghost', onClick(close) { close(); } },
        { label: 'Save', class: 'btn-primary', onClick(close) {
            savePR(sel.value, nameInput.value, valInput.value, close);
          } }
      ]
    });
  }

  function savePR(selId, rawName, rawVal, close) {
    const prs = getPRs();
    let lift = null;

    if (selId === '__new') {
      const name = String(rawName || '').trim();
      if (!name) { UI.toast('Name the lift first'); return; }
      lift = prs.find(p => p.lift.toLowerCase() === name.toLowerCase());
      if (!lift) {
        lift = { id: uid(), lift: name, history: [] };
        prs.push(lift);
      }
    } else {
      lift = prs.find(p => p.id === selId);
      if (!lift) { UI.toast('Pick a lift'); return; }
    }

    const v = parseFloat(rawVal);
    if (!isFinite(v) || v <= 0) { UI.toast('Enter the number you hit'); return; }

    if (!Array.isArray(lift.history)) lift.history = [];
    const prevBest = lift.history.reduce(
      (m, h) => (h && typeof h.value === 'number' && isFinite(h.value) && h.value > m) ? h.value : m,
      -Infinity
    );
    lift.history.push({ date: todayKey(), value: v });
    Store.set('fitness.prs', prs);
    close();

    if (v > prevBest) {
      UI.toast('🎉 NEW PR', 'success');
      Gamify.addXP(50, 'New PR');
      Gamify.unlock('pr-first');
    } else {
      UI.toast('Logged (best still ' + fmtNum(prevBest) + ')');
    }

    // pr-10 'Record Breaker — Set 10 personal records': count record-setting
    // saves by replaying each lift's date-sorted history and counting entries
    // that beat that lift's running best (same semantics as pr-first).
    let records = 0;
    prs.forEach(p => {
      const h = (Array.isArray(p.history) ? p.history : [])
        .filter(x => x && typeof x.date === 'string' && typeof x.value === 'number' && isFinite(x.value))
        .slice().sort(byDate);
      let max = -Infinity;
      h.forEach(x => { if (x.value > max) { max = x.value; records++; } });
    });
    if (records >= 10) Gamify.unlock('pr-10');
    refresh();
  }

  function openLiftDetail(id) {
    const prs = getPRs();
    const p = prs.find(x => x.id === id);
    if (!p) return;
    const hist = (Array.isArray(p.history) ? p.history : [])
      .filter(h => h && typeof h.date === 'string' && typeof h.value === 'number' && isFinite(h.value))
      .slice().sort(byDate);
    let bestVal = -Infinity;
    hist.forEach(h => { if (h.value > bestVal) bestVal = h.value; });

    const content = UI.html('<div></div>');
    if (!hist.length) {
      content.appendChild(UI.html(
        '<div class="empty"><span class="empty-icon">📈</span>No entries for this lift yet.</div>'
      ));
    } else {
      content.appendChild(UI.html(
        '<div class="small muted mb-1">' + hist.length + ' ' + (hist.length === 1 ? 'entry' : 'entries') + ' logged</div>'
      ));
      hist.slice().reverse().forEach(h => {
        content.appendChild(UI.html(
          '<div class="list-item">' +
            '<div style="flex:1">' +
              '<div class="list-item-title">' + fmtNum(h.value) +
                (h.value === bestVal ? ' <span class="badge badge-gold">BEST</span>' : '') +
              '</div>' +
              '<div class="list-item-sub">' + esc(fmtLong(h.date)) + '</div>' +
            '</div>' +
          '</div>'
        ));
      });
    }

    UI.modal({
      title: p.lift,
      content,
      actions: [
        { label: 'Delete lift', class: 'btn-danger', onClick: async (close) => {
            const ok = await UI.confirm(
              'Delete "' + p.lift + '" and its full history? No undo.',
              { danger: true, okLabel: 'Delete' }
            );
            if (!ok) return;
            Store.set('fitness.prs', getPRs().filter(x => x.id !== id));
            close();
            UI.toast('Lift deleted');
            refresh();
          } },
        { label: 'Close', class: 'btn-ghost', onClick(close) { close(); } }
      ]
    });
  }

  /* ================================================================
     TAPE
     ================================================================ */
  function renderTape(content) {
    const list = getMeasures();
    const tu = tapeUnit();
    const today = list.find(e => e.date === todayKey());

    /* --- form card --- */
    const formCard = UI.html(
      '<div class="card">' +
        '<div class="card-title">Tape check</div>' +
        '<div class="card-sub mb-1">Relaxed, same spots every time. Fill in what you measured — skip the rest.</div>' +
      '</div>'
    );
    const grid = UI.html('<div class="grid2"></div>');
    const inputs = {};
    TAPE_FIELDS.forEach(f => {
      const field = UI.html(
        '<div class="field">' +
          '<label class="label">' + f.label + ' (' + esc(tu) + ')</label>' +
          '<input class="input" type="number" step="0.1" min="0" inputmode="decimal">' +
        '</div>'
      );
      const inp = field.querySelector('input');
      if (today && typeof today[f.key] === 'number' && isFinite(today[f.key])) inp.value = today[f.key];
      inputs[f.key] = inp;
      grid.appendChild(field);
    });
    formCard.appendChild(grid);
    const saveBtn = UI.html('<button class="btn btn-primary btn-block mt-1">Save measurements</button>');
    saveBtn.addEventListener('click', () => saveMeasurements(inputs));
    formCard.appendChild(saveBtn);
    content.appendChild(formCard);

    /* --- empty state --- */
    if (!list.length) {
      content.appendChild(UI.html(
        '<div class="card"><div class="empty"><span class="empty-icon">📏</span>' +
        'No tape numbers yet.<br>The scale lies sometimes — the tape doesn\'t. Log a baseline today.' +
        '</div></div>'
      ));
      return;
    }

    /* --- First → Latest deltas --- */
    if (list.length >= 2) {
      const deltaCard = UI.html('<div class="card"><div class="card-title">First → Latest</div></div>');
      let any = false;
      TAPE_FIELDS.forEach(f => {
        let first = null, last = null, count = 0;
        list.forEach(e => {
          const v = e[f.key];
          if (typeof v !== 'number' || !isFinite(v)) return;
          if (first === null) first = v;
          last = v;
          count++;
        });
        if (first === null || count < 2) return;
        any = true;
        const change = Math.round((last - first) * 10) / 10;
        let badge;
        if (change === 0) {
          badge = '<span class="muted" style="font-weight:700">± 0</span>';
        } else {
          const goodUp = f.key !== 'waist'; // waist trending down is the win
          const cls = ((change > 0) === goodUp) ? 'green' : 'red';
          const arrow = change > 0 ? '▲' : '▼';
          badge = '<span class="' + cls + '" style="font-weight:700">' + arrow + ' ' + fmtNum(Math.abs(change)) + '</span>';
        }
        deltaCard.appendChild(UI.html(
          '<div class="list-item">' +
            '<div style="flex:1">' +
              '<div class="list-item-title">' + f.label + '</div>' +
              '<div class="list-item-sub">' + fmtNum(first) + ' → ' + fmtNum(last) + ' ' + esc(tu) + '</div>' +
            '</div>' +
            badge +
          '</div>'
        ));
      });
      if (any) {
        content.appendChild(deltaCard);
      } else {
        content.appendChild(UI.html(
          '<div class="card"><p class="small muted">Measure the same spot on two different days and the First → Latest deltas land here.</p></div>'
        ));
      }
    } else {
      content.appendChild(UI.html(
        '<div class="card"><p class="small muted">One entry down. Re-measure in a couple of weeks and the First → Latest deltas land here.</p></div>'
      ));
    }

    /* --- history --- */
    const histCard = UI.html('<div class="card"><div class="card-title">History</div></div>');
    list.slice(-8).reverse().forEach(e => {
      const parts = TAPE_FIELDS
        .filter(f => typeof e[f.key] === 'number' && isFinite(e[f.key]))
        .map(f => f.abbr + ' ' + fmtNum(e[f.key]));
      const row = UI.html(
        '<div class="list-item">' +
          '<div style="flex:1">' +
            '<div class="list-item-title">' + esc(fmtShort(e.date)) + '</div>' +
            '<div class="list-item-sub">' + (parts.length ? parts.join(' · ') : '—') + '</div>' +
          '</div>' +
        '</div>'
      );
      const del = UI.html('<button class="btn btn-ghost btn-sm" aria-label="Delete entry">✕</button>');
      del.addEventListener('click', () => deleteMeasure(e.date));
      row.appendChild(del);
      histCard.appendChild(row);
    });
    content.appendChild(histCard);
  }

  function saveMeasurements(inputs) {
    const entry = { date: todayKey() };
    let has = false, bad = false;
    TAPE_FIELDS.forEach(f => {
      const raw = String(inputs[f.key].value || '').trim();
      if (raw === '') { entry[f.key] = null; return; }
      const v = parseFloat(raw);
      if (!isFinite(v) || v <= 0) { bad = true; entry[f.key] = null; return; }
      entry[f.key] = v;
      has = true;
    });
    if (bad) { UI.toast('Check the numbers — something\'s off'); return; }
    if (!has) { UI.toast('Enter at least one measurement'); return; }

    const list = getMeasures();
    const idx = list.findIndex(e => e.date === entry.date);
    const replaced = idx >= 0;
    if (replaced) list[idx] = entry;
    else list.push(entry);
    list.sort(byDate);
    Store.set('fitness.measure', list);
    UI.toast(replaced ? 'Today\'s measurements updated' : 'Measurements logged', 'success');
    refresh();
  }

  async function deleteMeasure(date) {
    const ok = await UI.confirm('Delete the ' + fmtShort(date) + ' measurements?', { danger: true, okLabel: 'Delete' });
    if (!ok) return;
    Store.set('fitness.measure', getMeasures().filter(e => e.date !== date));
    UI.toast('Entry deleted');
    refresh();
  }

  /* ================================================================
     render + registration
     ================================================================ */
  function render(container) {
    root = container;
    container.innerHTML = '';

    const tabs = UI.html(
      '<div class="subtabs">' +
        '<button class="subtab" data-tab="weight">Weight</button>' +
        '<button class="subtab" data-tab="prs">PRs</button>' +
        '<button class="subtab" data-tab="tape">Tape</button>' +
      '</div>'
    );
    tabs.querySelectorAll('.subtab').forEach(b => {
      b.classList.toggle('active', b.dataset.tab === activeTab);
      b.addEventListener('click', () => {
        activeTab = b.dataset.tab;
        render(container);
      });
    });
    container.appendChild(tabs);

    const content = document.createElement('div');
    container.appendChild(content);

    if (activeTab === 'prs') renderPRs(content);
    else if (activeTab === 'tape') renderTape(content);
    else renderWeight(content);
  }

  App.registerModule({
    id: 'fitness',
    title: 'Body',
    icon: '⚖️',
    order: 7,
    primary: false,
    render
  });
})();
