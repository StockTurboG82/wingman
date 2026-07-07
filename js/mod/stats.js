/* WINGMAN — Stats module
   Read-only flight recorder: rank, XP momentum, lifetime numbers, medals.
   Aggregates every other module's store defensively — never assumes anything ran. */
(function () {
  'use strict';

  var DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  var KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

  function num(v) { return (typeof v === 'number' && isFinite(v)) ? v : 0; }

  function safeState() {
    var s = null;
    try { s = Gamify.state(); } catch (e) { /* noop */ }
    if (!s || typeof s !== 'object') s = {};
    return { xp: num(s.xp), ach: (s.ach && typeof s.ach === 'object') ? s.ach : {}, log: Array.isArray(s.log) ? s.log : [] };
  }

  /* ---------- 1) rank card ---------- */
  function buildRankCard() {
    var r;
    try { r = Gamify.rank(); } catch (e) { r = null; }
    if (!r) r = { name: 'Recruit', icon: '🪖', min: 0, next: null, progress: 0 };
    var xp = safeState().xp;
    var pct = Math.max(0, Math.min(100, Math.round(num(r.progress) * 100)));

    var nextLine;
    if (r.next && typeof r.next.min === 'number') {
      var toGo = Math.max(0, r.next.min - xp);
      nextLine = '<div class="small muted mt-1">' + toGo.toLocaleString() + ' XP to ' + esc(r.next.name) + '</div>';
    } else {
      nextLine = '<div class="small gold mt-1">Top of the food chain.</div>';
    }

    var climbLine = '';
    var profile = Store.get('profile', null);
    if (profile && typeof profile.createdAt === 'string' && KEY_RE.test(profile.createdAt)) {
      var diff = keyToDate(todayKey()) - keyToDate(profile.createdAt);
      var dayN = Math.round(diff / 86400000) + 1;
      if (isFinite(dayN) && dayN >= 1) {
        climbLine = '<div class="small muted mt-2">Day ' + dayN.toLocaleString() + ' of the climb</div>';
      }
    }

    return UI.html(
      '<div class="card center">' +
        '<div style="font-size:44px;line-height:1.15">' + r.icon + '</div>' +
        '<div class="big-num mt-1">' + esc(r.name) + '</div>' +
        '<div class="muted mt-1">' + xp.toLocaleString() + ' XP</div>' +
        '<div class="progress mt-2"><div class="progress-fill" style="width:' + pct + '%"></div></div>' +
        nextLine +
        climbLine +
      '</div>'
    );
  }

  /* ---------- 2) XP — last 14 days ---------- */
  function buildXpCard() {
    var today = todayKey();
    var points = [];
    var total14 = 0;
    var thisWeek = 0;
    var wk;
    try { wk = weekKey(); } catch (e) { wk = null; }

    for (var i = 13; i >= 0; i--) {
      var day = addDays(today, -i);
      var val = 0;
      try { val = num(Gamify.xpOnDay(day)); } catch (e) { val = 0; }
      total14 += val;
      if (wk && weekKey(keyToDate(day)) === wk) thisWeek += val;
      points.push({ label: DAY_LETTERS[keyToDate(day).getDay()], value: val });
    }

    var card = UI.html(
      '<div class="card">' +
        '<div class="card-title">XP — Last 14 days</div>' +
        '<div class="chart-slot"></div>' +
        '<div class="small muted mt-1">This week: <span class="gold">' + thisWeek.toLocaleString() + ' XP</span></div>' +
      '</div>'
    );
    var slot = card.querySelector('.chart-slot');

    if (total14 === 0) {
      slot.appendChild(UI.html(
        '<div class="empty" style="padding:22px 12px">' +
          '<span class="empty-icon">📈</span>' +
          'Nothing on the board yet. Check a habit or fly a mission — the bars will follow.' +
        '</div>'
      ));
    } else {
      var canvas = document.createElement('canvas');
      slot.appendChild(canvas);
      requestAnimationFrame(function () {
        try { Charts.bars(canvas, points, { height: 150 }); } catch (e) { /* noop */ }
      });
    }
    return card;
  }

  /* ---------- 3) lifetime numbers ---------- */
  function collectLifetime() {
    // Habits done — sum of habits.log day-array lengths
    var habitsLog = Store.get('habits.log', {}) || {};
    var habitsDone = 0;
    Object.keys(habitsLog).forEach(function (k) {
      if (Array.isArray(habitsLog[k])) habitsDone += habitsLog[k].length;
    });

    // Missions — done history entries, plus today's current mission if done
    var ms = Store.get('missions.state', {}) || {};
    var hist = (ms && ms.history && typeof ms.history === 'object') ? ms.history : {};
    var missionsDone = 0;
    Object.keys(hist).forEach(function (k) {
      var e = hist[k];
      if (e && e.done && k !== ms.date) missionsDone++;
    });
    if (ms && ms.done) missionsDone++;

    // Journal entries
    var journal = Store.get('journal.entries', {}) || {};
    var journalCount = Object.keys(journal).length;

    // Meditation minutes
    var sessions = Store.get('mind.sessions', []) || [];
    var medMin = 0;
    if (Array.isArray(sessions)) {
      sessions.forEach(function (s) { medMin += num(s && s.minutes); });
    }
    medMin = Math.round(medMin);

    // Books finished
    var books = Store.get('mind.books', []) || [];
    var booksDone = Array.isArray(books)
      ? books.filter(function (b) { return b && b.status === 'finished'; }).length : 0;

    // Social reps
    var socialLog = Store.get('social.log', []) || [];
    var socialReps = Array.isArray(socialLog) ? socialLog.length : 0;

    // No-spend days
    var noSpend = Store.get('finance.noSpend', {}) || {};
    var noSpendDays = (noSpend && typeof noSpend === 'object') ? Object.keys(noSpend).length : 0;

    // Debriefs
    var weeks = Store.get('debrief.weeks', {}) || {};
    var debriefs = (weeks && typeof weeks === 'object') ? Object.keys(weeks).length : 0;

    // Goals hit
    var goals = Store.get('goals.list', []) || [];
    var goalsHit = Array.isArray(goals)
      ? goals.filter(function (g) { return g && g.completedAt; }).length : 0;

    // PRs — total logged entries across all lifts
    var prs = Store.get('fitness.prs', []) || [];
    var prCount = 0;
    if (Array.isArray(prs)) {
      prs.forEach(function (p) {
        if (p && Array.isArray(p.history)) prCount += p.history.length;
      });
    }

    return [
      { v: habitsDone,  l: 'Habits done' },
      { v: missionsDone, l: 'Missions' },
      { v: journalCount, l: 'Journal entries' },
      { v: medMin,      l: 'Meditation min' },
      { v: booksDone,   l: 'Books finished' },
      { v: socialReps,  l: 'Social reps' },
      { v: noSpendDays, l: 'No-spend days' },
      { v: debriefs,    l: 'Debriefs' },
      { v: goalsHit,    l: 'Goals hit' },
      { v: prCount,     l: 'PRs' }
    ];
  }

  function buildLifetime() {
    var stats = collectLifetime();
    var html = '<div class="stats-row">';
    stats.forEach(function (s) {
      html += '<div class="stat-card"><div class="stat-value">' + num(s.v).toLocaleString() +
        '</div><div class="stat-label">' + s.l + '</div></div>';
    });
    html += '</div>';
    return UI.html(html);
  }

  /* ---------- 4) achievements ---------- */
  function medalCard(def, earnedDate) {
    var name = esc(def.name || def.id || 'Medal');
    if (earnedDate) {
      var dateLine = (typeof earnedDate === 'string' && KEY_RE.test(earnedDate))
        ? '<div class="small muted" style="margin-top:2px">' + esc(fmtShort(earnedDate)) + '</div>' : '';
      return '<div class="card center" style="margin-bottom:0;padding:12px 6px">' +
          '<div style="font-size:26px;line-height:1.2">' + esc(def.icon || '🏅') + '</div>' +
          '<div class="small" style="font-weight:700;margin-top:5px">' + name + '</div>' +
          dateLine +
        '</div>';
    }
    return '<div class="card center" style="margin-bottom:0;padding:12px 6px;opacity:.35">' +
        '<div style="font-size:26px;line-height:1.2">🔒</div>' +
        '<div class="small" style="font-weight:700;margin-top:5px">' + name + '</div>' +
      '</div>';
  }

  function appendMedals(container) {
    var defs = (window.DATA && Array.isArray(DATA.ACHIEVEMENTS)) ? DATA.ACHIEVEMENTS : [];
    defs = defs.filter(function (d) { return d && d.id; });
    if (!defs.length) return; // data file missing — skip gracefully

    var ach = safeState().ach;
    var earned = [];
    var locked = [];
    defs.forEach(function (d) {
      var has = false;
      try { has = Gamify.has(d.id); } catch (e) { has = false; }
      if (has) earned.push(d); else locked.push(d);
    });

    container.appendChild(UI.html(
      '<div class="section-title">Medals — ' + earned.length + ' of ' + defs.length + '</div>'
    ));

    var grid = '<div class="grid3">';
    earned.forEach(function (d) { grid += medalCard(d, ach[d.id]); });
    locked.forEach(function (d) { grid += medalCard(d, null); });
    grid += '</div>';
    container.appendChild(UI.html(grid));

    if (!earned.length) {
      container.appendChild(UI.html(
        '<p class="small muted center mt-1">No medals yet. Every one of these has your name on it — go take the first.</p>'
      ));
    }
  }

  /* ---------- render ---------- */
  function render(container) {
    container.appendChild(UI.html('<div class="section-title">Flight record</div>'));
    container.appendChild(buildRankCard());
    container.appendChild(buildXpCard());
    container.appendChild(UI.html('<div class="section-title">Lifetime numbers</div>'));
    container.appendChild(buildLifetime());
    appendMedals(container);
  }

  App.registerModule({
    id: 'stats',
    title: 'Stats',
    icon: '📈',
    order: 12,
    primary: false,
    render: render
  });
})();
