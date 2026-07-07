/* WINGMAN — Missions module: daily challenges, multi-day programs, mission log */
(function () {
  'use strict';

  var STORE_KEY = 'missions.state';
  var CATS = ['social', 'discipline', 'body', 'mind', 'style', 'finance'];

  /* ---------------- module-level view state ---------------- */
  var activeTab = 'Daily';        // persisted across renders within the session
  var openProgramId = null;       // program detail view, null = list
  var rootEl = null;              // container from last render

  /* ---------------- data access ---------------- */
  function challenges() { return (window.DATA && DATA.DAILY_CHALLENGES) || []; }
  function programList() { return (window.DATA && DATA.PROGRAMS) || []; }
  function missionById(id) {
    var pool = challenges();
    for (var i = 0; i < pool.length; i++) if (pool[i].id === id) return pool[i];
    return null;
  }
  function programById(id) {
    var list = programList();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  /* ---------------- state ---------------- */
  function defaultState() {
    return { date: null, missionId: null, done: false, rerolled: false, history: {}, programs: {}, catPref: null };
  }
  function getState() {
    var s = Store.get(STORE_KEY, null);
    var d = defaultState();
    if (!s || typeof s !== 'object') return d;
    var merged = Object.assign(d, s);
    if (!merged.history || typeof merged.history !== 'object') merged.history = {};
    if (!merged.programs || typeof merged.programs !== 'object') merged.programs = {};
    return merged;
  }
  function saveState(s) { Store.set(STORE_KEY, s); }

  /* Load state and roll the day over if needed. */
  function loadState() {
    var s = getState();
    if (ensureToday(s)) saveState(s);
    return s;
  }

  /* ---------------- daily mission picking ---------------- */
  function daysSinceEpoch(key) {
    var d = keyToDate(key);
    return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  }

  function poolFor(s) {
    var all = challenges();
    if (s.catPref) {
      var filtered = all.filter(function (c) { return c.category === s.catPref; });
      if (filtered.length) return filtered;
    }
    return all;
  }

  /* ids that appeared in the last 14 days of history before `key` */
  function recentIds(s, key) {
    var ids = {};
    var hist = s.history || {};
    for (var i = 1; i <= 14; i++) {
      var k = addDays(key, -i);
      if (hist[k] && hist[k].id) ids[hist[k].id] = true;
    }
    return ids;
  }

  function pickMission(s, today) {
    var pool = poolFor(s);
    s.date = today;
    s.done = false;
    s.rerolled = false;
    if (!pool.length) { s.missionId = null; return; }
    var idx = daysSinceEpoch(today) % pool.length;
    var recent = recentIds(s, today);
    for (var tries = 0; tries < pool.length; tries++) {
      if (!recent[pool[idx].id]) break;
      idx = (idx + 1) % pool.length;
    }
    s.missionId = pool[idx].id;
  }

  /* returns true if state was mutated */
  function ensureToday(s) {
    var today = todayKey();
    if (s.date !== today) {
      if (s.date && s.missionId) {
        s.history = s.history || {};
        s.history[s.date] = { id: s.missionId, done: !!s.done };
      }
      pickMission(s, today);
      return true;
    }
    // data may have changed under us — repick a valid mission if today's is gone
    if (!s.done && challenges().length && (!s.missionId || !missionById(s.missionId))) {
      var wasRerolled = s.rerolled;
      pickMission(s, today);
      s.rerolled = wasRerolled;
      return true;
    }
    return false;
  }

  function totalCompleted(s) {
    var n = s.done ? 1 : 0;
    var hist = s.history || {};
    Object.keys(hist).forEach(function (k) { if (hist[k] && hist[k].done) n++; });
    return n;
  }

  /* deterministic peek at tomorrow's category, for the done-state teaser */
  function tomorrowCategory(s) {
    var pool = poolFor(s);
    if (!pool.length) return null;
    var tmr = addDays(todayKey(), 1);
    var recent = recentIds(s, tmr);
    if (s.missionId) recent[s.missionId] = true; // today isn't archived yet
    var idx = daysSinceEpoch(tmr) % pool.length;
    for (var tries = 0; tries < pool.length; tries++) {
      if (!recent[pool[idx].id]) break;
      idx = (idx + 1) % pool.length;
    }
    return pool[idx].category || null;
  }

  /* ---------------- render plumbing ---------------- */
  function rerender() {
    if (rootEl && rootEl.isConnected) render(rootEl);
    else App.rerender();
  }

  function render(container) {
    rootEl = container;
    container.innerHTML = '';
    var s = loadState();

    var tabs = ['Daily', 'Programs', 'Log'];
    var subtabs = UI.html('<div class="subtabs"></div>');
    tabs.forEach(function (t) {
      var b = UI.html('<button class="subtab' + (t === activeTab ? ' active' : '') + '"></button>');
      b.textContent = t;
      b.addEventListener('click', function () {
        activeTab = t;
        openProgramId = null; // subtab tap always returns to the top of that tab
        render(container);
      });
      subtabs.appendChild(b);
    });
    container.appendChild(subtabs);

    var body = UI.html('<div class="stack"></div>');
    container.appendChild(body);

    if (activeTab === 'Daily') renderDaily(s, body);
    else if (activeTab === 'Programs') renderPrograms(s, body);
    else renderLog(s, body);
  }

  /* ================= DAILY ================= */
  function renderDaily(s, body) {
    body.appendChild(UI.html('<div class="section-title">Today\'s mission — ' + esc(fmtLong(todayKey())) + '</div>'));

    if (!challenges().length) {
      body.appendChild(UI.html(
        '<div class="empty"><span class="empty-icon">🎯</span>' +
        'No mission data on board yet.<br>Check back once the challenge bank is loaded.</div>'
      ));
      return;
    }

    var m = missionById(s.missionId);
    var card = UI.html('<div class="card"></div>');

    if (!m && !s.done) {
      card.appendChild(UI.html(
        '<div class="empty"><span class="empty-icon">🎯</span>Couldn\'t load today\'s mission.<br>Try switching tabs to refresh.</div>'
      ));
      body.appendChild(card);
      return;
    }

    if (!s.done) {
      card.appendChild(UI.html('<div><span class="pill">' + esc(m.category || 'mission') + '</span></div>'));
      var txt = UI.html('<div style="font-size:19px;font-weight:700;line-height:1.35;margin:10px 0;"></div>');
      txt.textContent = m.text;
      card.appendChild(txt);
      card.appendChild(UI.html('<div class="mb-2"><span class="badge badge-gold">+' + (m.xp || 25) + ' XP</span></div>'));

      var doneBtn = UI.html('<button class="btn btn-primary btn-block">Mission complete</button>');
      doneBtn.addEventListener('click', onMissionComplete);
      card.appendChild(doneBtn);

      if (!s.rerolled) {
        var rerollBtn = UI.html('<button class="btn btn-ghost btn-block mt-1">🎲 Reroll</button>');
        rerollBtn.addEventListener('click', onReroll);
        card.appendChild(rerollBtn);
        card.appendChild(UI.html('<p class="muted small center mt-1">One reroll per day. Choose your battles.</p>'));
      }
    } else {
      var doneBox = UI.html(
        '<div class="center" style="padding:8px 0 4px;">' +
          '<div class="green" style="font-size:40px;line-height:1;">✓</div>' +
          '<div class="card-title mt-1">Mission accomplished</div>' +
          '<p class="muted small mt-1"></p>' +
        '</div>'
      );
      doneBox.querySelector('p').textContent = m ? m.text : 'Mission logged and closed out.';
      card.appendChild(doneBox);
      card.appendChild(UI.html('<hr class="divider">'));
      var teaseCat = tomorrowCategory(s);
      var tease = teaseCat
        ? 'Tomorrow\'s op is in the <b class="gold">' + esc(teaseCat) + '</b> arena. New orders at first light.'
        : 'New orders arrive at first light. Rest up.';
      card.appendChild(UI.html('<p class="muted small center">' + tease + '</p>'));
    }
    body.appendChild(card);

    /* category preference chips */
    body.appendChild(UI.html('<div class="section-title">Mission focus</div>'));
    var chips = UI.html('<div class="h-scroll"></div>');
    var options = [null].concat(CATS);
    options.forEach(function (cat) {
      var active = (s.catPref || null) === cat;
      var chip = UI.html('<button class="chip' + (active ? ' active' : '') + '"></button>');
      chip.textContent = cat ? cat.charAt(0).toUpperCase() + cat.slice(1) : 'All';
      chip.addEventListener('click', function () { onSetCatPref(cat); });
      chips.appendChild(chip);
    });
    body.appendChild(chips);
    body.appendChild(UI.html('<p class="muted small">Pick a lane and daily missions follow it. "All" keeps you well-rounded.</p>'));

    var total = totalCompleted(s);
    if (total > 0) {
      body.appendChild(UI.html(
        '<p class="muted small center mt-1">🎖️ ' + total + ' daily mission' + (total === 1 ? '' : 's') + ' completed to date</p>'
      ));
    }
  }

  function onMissionComplete() {
    var s = loadState();
    if (s.done || !s.missionId) return;
    s.done = true;
    saveState(s);
    var m = missionById(s.missionId);
    Gamify.addXP((m && m.xp) || 25, 'Daily mission');
    Gamify.unlock('mission-first');
    var total = totalCompleted(s);
    if (total >= 25) Gamify.unlock('mission-25');
    if (total >= 100) Gamify.unlock('mission-100');
    rerender();
  }

  function onReroll() {
    var s = loadState();
    if (s.done || s.rerolled) return;
    var recent = recentIds(s, todayKey());
    var pool = poolFor(s).filter(function (c) { return c.id !== s.missionId && !recent[c.id]; });
    if (!pool.length) pool = poolFor(s).filter(function (c) { return c.id !== s.missionId; });
    if (!pool.length) { UI.toast('No other missions available in this lane.'); return; }
    var pick = pool[Math.floor(Math.random() * pool.length)];
    s.missionId = pick.id;
    s.rerolled = true;
    saveState(s);
    UI.toast('New orders received.');
    rerender();
  }

  function onSetCatPref(cat) {
    var s = loadState();
    if ((s.catPref || null) === cat) return;
    s.catPref = cat;
    if (!s.done) {
      var wasRerolled = s.rerolled;
      pickMission(s, todayKey());
      s.rerolled = wasRerolled; // no free reroll by toggling categories
    } else {
      UI.toast('Focus set. Takes effect with tomorrow\'s orders.');
    }
    saveState(s);
    rerender();
  }

  /* ================= PROGRAMS ================= */
  function renderPrograms(s, body) {
    if (openProgramId) {
      var p = programById(openProgramId);
      if (p) { renderProgramDetail(s, body, p); return; }
      openProgramId = null;
    }

    body.appendChild(UI.html('<div class="section-title">Training programs</div>'));
    var list = programList();
    if (!list.length) {
      body.appendChild(UI.html(
        '<div class="empty"><span class="empty-icon">🗺️</span>' +
        'No programs loaded yet.<br>Multi-day protocols will show up here.</div>'
      ));
      return;
    }

    list.forEach(function (p) {
      var total = (p.days || []).length;
      var ps = s.programs[p.id];
      var card = UI.html('<div class="card clickable"></div>');
      var head = UI.html(
        '<div class="row">' +
          '<div style="font-size:30px;line-height:1;">' + esc(p.badge || '🎖️') + '</div>' +
          '<div style="flex:1;min-width:0;">' +
            '<div class="card-title" style="margin-bottom:1px;"></div>' +
            '<div class="card-sub"></div>' +
          '</div>' +
          '<div class="right"></div>' +
        '</div>'
      );
      head.querySelector('.card-title').textContent = p.name;
      head.querySelector('.card-sub').textContent = p.tagline || '';
      var slot = head.querySelector('.right');
      if (ps && ps.completedAt) slot.appendChild(UI.html('<span class="badge badge-green">COMPLETE</span>'));
      else slot.appendChild(UI.html('<span class="badge">' + total + ' days</span>'));
      card.appendChild(head);

      if (ps && !ps.completedAt) {
        var doneDays = completedDayCount(ps);
        var pct = total ? Math.round((doneDays / total) * 100) : 0;
        card.appendChild(UI.html(
          '<div class="mt-2"><div class="progress"><div class="progress-fill" style="width:' + pct + '%"></div></div>' +
          '<div class="muted small mt-1">' + doneDays + ' of ' + total + ' days complete</div></div>'
        ));
      }

      card.addEventListener('click', function () { openProgramId = p.id; rerender(); });
      body.appendChild(card);
    });
  }

  function completedDayCount(ps) {
    var days = (ps && ps.days) || {};
    return Object.keys(days).filter(function (k) { return days[k] && days[k].__done; }).length;
  }

  function checkedCount(dayState, taskCount) {
    var n = 0;
    for (var i = 0; i < taskCount; i++) if (dayState && dayState[i]) n++;
    return n;
  }

  function renderProgramDetail(s, body, p) {
    var back = UI.html('<button class="btn btn-ghost btn-sm">← Programs</button>');
    back.addEventListener('click', function () { openProgramId = null; rerender(); });
    body.appendChild(UI.html('<div></div>')).appendChild(back);

    var total = (p.days || []).length;
    var ps = s.programs[p.id];

    var header = UI.html(
      '<div class="card center">' +
        '<div style="font-size:44px;line-height:1.1;">' + esc(p.badge || '🎖️') + '</div>' +
        '<div class="card-title mt-1" style="font-size:18px;"></div>' +
        '<div class="card-sub"></div>' +
        '<div class="mt-1"><span class="pill">' + total + ' days · ' + (p.xpPerDay || 30) + ' XP/day</span></div>' +
      '</div>'
    );
    header.querySelector('.card-title').textContent = p.name;
    header.querySelector('.card-sub').textContent = p.tagline || '';
    body.appendChild(header);

    if (!total) {
      body.appendChild(UI.html('<div class="empty"><span class="empty-icon">🗺️</span>This program has no days defined yet.</div>'));
      return;
    }

    if (!ps) return renderProgramOverview(body, p, total);
    if (ps.completedAt) return renderProgramComplete(body, p, ps, total);
    renderProgramActive(s, body, p, ps, total);
  }

  function renderProgramOverview(body, p, total) {
    var card = UI.html('<div class="card"><div class="card-title">Flight plan</div></div>');
    var preview = p.days.slice(0, 3);
    preview.forEach(function (d, i) {
      var row = UI.html(
        '<div class="list-item"><span class="pill">Day ' + (i + 1) + '</span>' +
        '<div class="list-item-title" style="font-weight:600;"></div></div>'
      );
      row.querySelector('.list-item-title').textContent = d.title || 'Day ' + (i + 1);
      card.appendChild(row);
    });
    if (total > 3) card.appendChild(UI.html('<div class="muted small center" style="padding:8px 0 2px;">… and ' + (total - 3) + ' more days</div>'));
    body.appendChild(card);

    var start = UI.html('<button class="btn btn-primary btn-block">Start program</button>');
    start.addEventListener('click', function () {
      var s2 = loadState();
      if (s2.programs[p.id]) { rerender(); return; }
      s2.programs[p.id] = { startedAt: todayKey(), days: {}, completedAt: null };
      saveState(s2);
      UI.toast('Wheels up. Day 1 starts now.', 'success');
      rerender();
    });
    body.appendChild(start);
    body.appendChild(UI.html('<p class="muted small center">One day at a time. Show up daily and this takes care of itself.</p>'));
  }

  function renderProgramComplete(body, p, ps, total) {
    var card = UI.html(
      '<div class="card center">' +
        '<div><span class="badge badge-green">COMPLETE</span></div>' +
        '<p class="muted small mt-1">Finished ' + esc(fmtShort(ps.completedAt)) + ' — all ' + total + ' days flown.</p>' +
        '<div class="progress mt-2"><div class="progress-fill green" style="width:100%"></div></div>' +
        '<p class="muted small mt-2">You did the thing most men only talk about. Wear it well.</p>' +
      '</div>'
    );
    body.appendChild(card);
  }

  function renderProgramActive(s, body, p, ps, total) {
    var today = todayKey();
    var daysSinceStart = Math.max(0, Math.round((keyToDate(today) - keyToDate(ps.startedAt || today)) / 86400000));
    var dayNum = Math.min(daysSinceStart + 1, total); // Day X of N
    var dayIdx = dayNum - 1;
    var dayDef = p.days[dayIdx] || { title: 'Day ' + dayNum, tasks: [] };
    var tasks = dayDef.tasks || [];
    ps.days = ps.days || {};
    var dayState = ps.days[dayIdx] || {};

    /* overall progress */
    var doneDays = completedDayCount(ps);
    var pct = Math.round((doneDays / total) * 100);
    body.appendChild(UI.html(
      '<div class="card">' +
        '<div class="row-between mb-1"><span class="card-sub">Progress</span><span class="small muted">' + doneDays + ' of ' + total + ' days</span></div>' +
        '<div class="progress"><div class="progress-fill" style="width:' + pct + '%"></div></div>' +
      '</div>'
    ));

    /* today's checklist */
    var card = UI.html('<div class="card"></div>');
    var head = UI.html('<div class="row-between mb-1"><div class="card-title" style="margin:0;">Day ' + dayNum + ' of ' + total + '</div><span></span></div>');
    head.querySelector('span').outerHTML = dayState.__done
      ? '<span class="badge badge-green">✓ DONE</span>'
      : '<span class="badge badge-gold">+' + (p.xpPerDay || 30) + ' XP</span>';
    card.appendChild(head);
    var sub = UI.html('<div class="card-sub mb-1"></div>');
    sub.textContent = dayDef.title || '';
    card.appendChild(sub);

    if (!tasks.length) {
      card.appendChild(UI.html('<p class="muted small">No tasks listed for today. Free flight — stay sharp.</p>'));
    } else {
      tasks.forEach(function (task, i) {
        var row = UI.html('<label class="checkbox-row"><input type="checkbox"><span style="flex:1;"></span></label>');
        var cb = row.querySelector('input');
        var span = row.querySelector('span');
        span.textContent = task;
        cb.checked = !!dayState[i];
        if (cb.checked) { span.style.textDecoration = 'line-through'; span.style.color = 'var(--muted)'; }
        cb.addEventListener('change', function () { onTaskToggle(p, dayIdx, i, cb.checked); });
        card.appendChild(row);
      });
      if (dayState.__done) {
        card.appendChild(UI.html('<p class="green small center mt-1">Day ' + dayNum + ' complete. Next briefing tomorrow.</p>'));
      }
    }
    body.appendChild(card);

    /* past days, compact */
    if (dayIdx > 0) {
      var log = UI.html('<div class="card"><div class="card-title mb-1">Flight log</div></div>');
      for (var i = dayIdx - 1; i >= 0; i--) {
        var def = p.days[i] || {};
        var st = ps.days[i];
        var count = (def.tasks || []).length;
        var done = !!(st && st.__done);
        var status = done
          ? '<span class="green">✓</span>'
          : '<span class="muted small">' + checkedCount(st, count) + '/' + count + '</span>';
        var row = UI.html(
          '<div class="row-between small" style="padding:4px 0;">' +
            '<span class="muted" style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">Day ' + (i + 1) + ' — <span class="pd-title"></span></span>' +
            status +
          '</div>'
        );
        row.querySelector('.pd-title').textContent = def.title || '';
        log.appendChild(row);
      }
      body.appendChild(log);
    }

    /* abandon */
    var abandon = UI.html('<button class="btn btn-danger btn-block mt-2">Abandon program</button>');
    abandon.addEventListener('click', function () {
      UI.confirm('Abandon "' + p.name + '"? All progress on this program will be wiped.', { danger: true, okLabel: 'Abandon' })
        .then(function (ok) {
          if (!ok) return;
          var s2 = loadState();
          delete s2.programs[p.id];
          saveState(s2);
          openProgramId = null;
          UI.toast('Program scrubbed. Regroup and re-engage when ready.');
          rerender();
        });
    });
    body.appendChild(abandon);
  }

  function onTaskToggle(p, dayIdx, taskIdx, checked) {
    var s = loadState();
    var ps = s.programs[p.id];
    if (!ps || ps.completedAt) { rerender(); return; }
    ps.days = ps.days || {};
    var day = ps.days[dayIdx] = ps.days[dayIdx] || {};
    day[taskIdx] = checked;

    var tasks = (p.days[dayIdx] && p.days[dayIdx].tasks) || [];
    var allDone = tasks.length > 0;
    for (var i = 0; i < tasks.length; i++) if (!day[i]) { allDone = false; break; }

    if (allDone && !day.__done) {
      day.__done = true; // sticky — guards double XP even if unchecked later
      var isFinal = dayIdx === p.days.length - 1;
      if (isFinal && !ps.completedAt) ps.completedAt = todayKey();
      saveState(s);
      Gamify.addXP(p.xpPerDay || 30, 'Program day');
      if (isFinal) {
        celebrate(p);
        Gamify.unlock('program-first');
        var finished = Object.keys(s.programs).filter(function (id) {
          return s.programs[id] && s.programs[id].completedAt;
        }).length;
        if (finished >= 3) Gamify.unlock('program-3');
      }
    } else {
      saveState(s);
    }
    rerender();
  }

  function celebrate(p) {
    UI.modal({
      title: 'PROGRAM COMPLETE',
      content:
        '<div class="center stack">' +
          '<div style="font-size:64px;line-height:1;">' + esc(p.badge || '🏅') + '</div>' +
          '<div class="big-num gold">' + esc(p.name) + '</div>' +
          '<p class="muted">Every single day, you showed up. That\'s the whole secret — and now it\'s yours.</p>' +
        '</div>',
      actions: [{ label: 'Roger that', class: 'btn-primary', onClick: function (close) { close(); } }]
    });
  }

  /* ================= LOG ================= */
  function renderLog(s, body) {
    body.appendChild(UI.html('<div class="section-title">Mission log</div>'));

    var hist = s.history || {};
    var keys = Object.keys(hist).sort().reverse();

    var logged = keys.length + (s.done ? 1 : 0);
    var completed = totalCompleted(s);
    if (logged > 0) {
      var rate = Math.round((completed / logged) * 100);
      body.appendChild(UI.html(
        '<div class="stats-row">' +
          '<div class="stat-card"><div class="stat-value">' + completed + '</div><div class="stat-label">Completed</div></div>' +
          '<div class="stat-card"><div class="stat-value">' + logged + '</div><div class="stat-label">Logged</div></div>' +
          '<div class="stat-card"><div class="stat-value">' + rate + '%</div><div class="stat-label">Hit rate</div></div>' +
        '</div>'
      ));
    }

    if (!keys.length) {
      body.appendChild(UI.html(
        '<div class="empty"><span class="empty-icon">📜</span>' +
        'No mission history yet.<br>Complete today\'s mission and your log starts here.</div>'
      ));
      return;
    }

    var card = UI.html('<div class="card"></div>');
    keys.slice(0, 30).forEach(function (k) {
      var h = hist[k] || {};
      var m = missionById(h.id);
      var row = UI.html(
        '<div class="list-item">' +
          '<div class="muted small" style="min-width:48px;">' + esc(fmtShort(k)) + '</div>' +
          '<div style="flex:1;min-width:0;font-size:13.5px;"></div>' +
          (h.done ? '<div class="green" style="font-weight:800;">✓</div>' : '<div class="muted">✗</div>') +
        '</div>'
      );
      row.children[1].textContent = m ? m.text : String(h.id || 'Unknown mission');
      card.appendChild(row);
    });
    body.appendChild(card);

    if (keys.length > 30) {
      body.appendChild(UI.html('<p class="muted small center">Showing the last 30 sorties.</p>'));
    }
  }

  /* ---------------- register ---------------- */
  App.registerModule({
    id: 'missions',
    title: 'Missions',
    icon: '🎯',
    order: 3,
    primary: true,
    render: render
  });
})();
