/* WINGMAN — Debrief: the weekly after-action review.
   Land the week, log what happened, fly better next week. */
(function () {
  'use strict';

  var STORE_KEY = 'debrief.weeks';
  var GRADES = ['A', 'B', 'C', 'D', 'F'];

  /* ---------------- store helpers ---------------- */

  function getWeeks() {
    var w = Store.get(STORE_KEY, {});
    return (w && typeof w === 'object' && !Array.isArray(w)) ? w : {};
  }

  // Monday of the week containing dayKey (weeks start Monday, per weekKey)
  function mondayOf(dayKey) {
    var dow = (keyToDate(dayKey).getDay() + 6) % 7; // Mon=0 ... Sun=6
    return addDays(dayKey, -dow);
  }

  // Friendly display for a week id, e.g. '2026-W28' -> 'Week 28 · 2026'
  function fmtWeek(id) {
    var m = /^(\d{4})-W(\d{2})$/.exec(id || '');
    if (!m) return String(id || '');
    return 'Week ' + Number(m[2]) + ' · ' + m[1];
  }

  // Consecutive filed weeks ending with the current week.
  // Walk back Monday by Monday, building each week's id via weekKey().
  function weekStreak(weeks) {
    var mKey = mondayOf(todayKey());
    var streak = 0;
    while (weeks[weekKey(keyToDate(mKey))]) {
      streak++;
      mKey = addDays(mKey, -7);
    }
    return streak;
  }

  function gradeBadgeClass(g) {
    if (g === 'A') return 'badge badge-gold';
    if (g === 'D' || g === 'F') return 'badge badge-red';
    return 'badge';
  }

  /* ---------------- this week's numbers (Mon..today, all reads defensive) ---------------- */

  function weekNumbers() {
    var today = todayKey();
    var monday = mondayOf(today);
    function inRange(k) {
      return typeof k === 'string' && k >= monday && k <= today;
    }

    // Habit completions: sum lengths of habits.log arrays in range
    var habitLog = Store.get('habits.log', {}) || {};
    var habits = 0;
    var k = monday;
    while (k <= today) {
      var arr = habitLog[k];
      if (Array.isArray(arr)) habits += arr.length;
      k = addDays(k, 1);
    }

    // Missions: done history entries in range, +1 if today's mission is done (never double-count today)
    var ms = Store.get('missions.state', {}) || {};
    var hist = (ms.history && typeof ms.history === 'object') ? ms.history : {};
    var missions = 0;
    Object.keys(hist).forEach(function (hk) {
      if (hk === today) return; // today handled below
      if (inRange(hk) && hist[hk] && hist[hk].done) missions++;
    });
    if ((ms.date === today && ms.done) || (hist[today] && hist[today].done)) missions++;

    // Journal entries in range
    var entries = Store.get('journal.entries', {}) || {};
    var journal = 0;
    Object.keys(entries).forEach(function (jk) {
      if (inRange(jk) && entries[jk]) journal++;
    });

    // XP earned this week (from the gamify log)
    var glog = (Gamify.state() && Gamify.state().log) || [];
    var xp = (Array.isArray(glog) ? glog : []).reduce(function (sum, l) {
      return sum + ((l && inRange(l.d)) ? (l.a || 0) : 0);
    }, 0);

    // No-spend days in range
    var noSpend = Store.get('finance.noSpend', {}) || {};
    var noSpendDays = 0;
    Object.keys(noSpend).forEach(function (nk) {
      if (inRange(nk) && noSpend[nk]) noSpendDays++;
    });

    return { habits: habits, missions: missions, journal: journal, xp: xp, noSpendDays: noSpendDays };
  }

  /* ---------------- shared render bits ---------------- */

  function answerRowsHTML(e) {
    var rows = [
      ['WIN', e.win],
      ['LESSON', e.lesson],
      ['DROP', e.drop],
      ['DOUBLE DOWN', e.double],
      ["NEXT WEEK'S #1", e.priority]
    ];
    return rows.map(function (r) {
      var raw = r[1] ? String(r[1]).trim() : '';
      var val = raw ? esc(raw) : '<span class="muted">—</span>';
      return '<div class="mt-1"><div class="label">' + esc(r[0]) + '</div><div>' + val + '</div></div>';
    }).join('');
  }

  function openDetail(id, e) {
    e = e || {};
    UI.modal({
      title: fmtWeek(id),
      content:
        '<div class="row-between mb-1">' +
          '<span class="muted small">Filed ' + esc(e.savedAt ? fmtLong(e.savedAt) : '—') + '</span>' +
          '<span class="big-num gold">' + esc(e.grade || '—') + '</span>' +
        '</div>' +
        answerRowsHTML(e),
      actions: [{ label: 'Close', class: 'btn-ghost', onClick: function (close) { close(); } }]
    });
  }

  /* ---------------- views ---------------- */

  function draw(container, forceForm) {
    container.innerHTML = '';
    var weeks = getWeeks();
    var wk = weekKey();
    var entry = weeks[wk];

    container.appendChild(UI.html(
      '<div class="mb-2">' +
        '<div class="row-between">' +
          '<div class="card-title" style="font-size:18px;margin-bottom:0">🛬 Debrief</div>' +
          '<span class="pill">' + esc(wk) + '</span>' +
        '</div>' +
        '<div class="small muted">Best filed Sunday evening. Honesty is the whole point.</div>' +
      '</div>'
    ));

    if (entry && !forceForm) renderSummary(container, weeks, wk, entry);
    else renderForm(container, wk, entry || null);

    renderHistory(container, weeks);
  }

  function renderSummary(container, weeks, wk, entry) {
    var streak = weekStreak(weeks);
    var card = UI.html(
      '<div class="card">' +
        '<div class="row-between">' +
          '<div>' +
            '<div class="card-title">Debrief filed. Clean landing.</div>' +
            '<div class="card-sub">Filed ' + esc(entry.savedAt ? fmtLong(entry.savedAt) : '—') +
              (streak >= 2 ? ' · 🔥 ' + streak + '-week streak' : '') + '</div>' +
          '</div>' +
          '<div class="big-num gold">' + esc(entry.grade || '—') + '</div>' +
        '</div>' +
        '<div class="divider"></div>' +
        answerRowsHTML(entry) +
        '<button class="btn btn-ghost btn-block mt-2" data-act="amend">Amend debrief</button>' +
      '</div>'
    );
    card.querySelector('[data-act="amend"]').addEventListener('click', function () {
      draw(container, true);
    });
    container.appendChild(card);
  }

  function renderForm(container, wk, existing) {
    // ---- This week's numbers ----
    var n = weekNumbers();
    container.appendChild(UI.html('<div class="section-title">This week\'s numbers</div>'));
    container.appendChild(UI.html(
      '<div class="stats-row mb-2">' +
        '<div class="stat-card"><div class="stat-value">' + n.habits + '</div><div class="stat-label">Habit checks</div></div>' +
        '<div class="stat-card"><div class="stat-value">' + n.missions + '</div><div class="stat-label">Missions done</div></div>' +
        '<div class="stat-card"><div class="stat-value">' + n.journal + '</div><div class="stat-label">Journal entries</div></div>' +
        '<div class="stat-card"><div class="stat-value">' + n.xp.toLocaleString() + '</div><div class="stat-label">XP this week</div></div>' +
        '<div class="stat-card"><div class="stat-value">' + n.noSpendDays + '</div><div class="stat-label">No-spend days</div></div>' +
      '</div>'
    ));

    // ---- The form ----
    var card = UI.html(
      '<div class="card">' +
        '<div class="card-title">' + (existing ? 'Amend this week\'s debrief' : 'File this week\'s debrief') + '</div>' +
        '<div class="card-sub mb-1">Five questions. Straight answers. That\'s the whole drill.</div>' +
        '<div class="field"><label class="label">BIGGEST WIN</label>' +
          '<textarea class="textarea" data-f="win" placeholder="What did you pull off this week? Own it before you critique anything."></textarea></div>' +
        '<div class="field"><label class="label">HARDEST LESSON</label>' +
          '<textarea class="textarea" data-f="lesson" placeholder="What stung — and what did it teach you?"></textarea></div>' +
        '<div class="field"><label class="label">WHAT TO DROP</label>' +
          '<input class="input" type="text" data-f="drop" placeholder="One thing that\'s dead weight"></div>' +
        '<div class="field"><label class="label">WHAT TO DOUBLE DOWN ON</label>' +
          '<input class="input" type="text" data-f="double" placeholder="One thing that\'s clearly working"></div>' +
        '<div class="field"><label class="label">NEXT WEEK\'S #1</label>' +
          '<input class="input" type="text" data-f="priority" placeholder="If only one thing gets done, it\'s this"></div>' +
        '<div class="field"><div class="label">Grade your week — honestly</div>' +
          '<div class="row" data-f="grades"></div></div>' +
        '<button class="btn btn-primary btn-block" data-f="save">' +
          (existing ? 'Save amendment' : 'File debrief') + '</button>' +
        (existing ? '<button class="btn btn-ghost btn-block mt-1" data-f="cancel">Cancel — keep it as filed</button>' : '') +
      '</div>'
    );

    var winEl = card.querySelector('[data-f="win"]');
    var lessonEl = card.querySelector('[data-f="lesson"]');
    var dropEl = card.querySelector('[data-f="drop"]');
    var doubleEl = card.querySelector('[data-f="double"]');
    var priorityEl = card.querySelector('[data-f="priority"]');

    // Prefill via .value — never interpolate user text into HTML strings
    if (existing) {
      winEl.value = existing.win || '';
      lessonEl.value = existing.lesson || '';
      dropEl.value = existing.drop || '';
      doubleEl.value = existing.double || '';
      priorityEl.value = existing.priority || '';
    }

    var selectedGrade = (existing && GRADES.indexOf(existing.grade) !== -1) ? existing.grade : null;
    var chipRow = card.querySelector('[data-f="grades"]');
    GRADES.forEach(function (g) {
      var chip = UI.html('<button type="button" class="chip' + (g === selectedGrade ? ' active' : '') +
        '" style="flex:1;text-align:center">' + g + '</button>');
      chip.addEventListener('click', function () {
        selectedGrade = g;
        chipRow.querySelectorAll('.chip').forEach(function (c) { c.classList.remove('active'); });
        chip.classList.add('active');
      });
      chipRow.appendChild(chip);
    });

    card.querySelector('[data-f="save"]').addEventListener('click', function () {
      var win = winEl.value.trim();
      if (!selectedGrade) { UI.toast('Pick a grade. No grade, no debrief.'); return; }
      if (!win) { UI.toast('Biggest win can\'t be blank. Something went right — find it.'); return; }

      var weeksNow = getWeeks();
      var firstFile = !weeksNow[wk]; // guard: amending never re-awards XP
      weeksNow[wk] = {
        win: win,
        lesson: lessonEl.value.trim(),
        drop: dropEl.value.trim(),
        double: doubleEl.value.trim(),
        priority: priorityEl.value.trim(),
        grade: selectedGrade,
        savedAt: todayKey()
      };
      Store.set(STORE_KEY, weeksNow);

      if (firstFile) {
        Gamify.addXP(75, 'Weekly debrief');
        Gamify.unlock('debrief-first');
        if (weekStreak(weeksNow) >= 4) Gamify.unlock('debrief-streak-4');
        if (Object.keys(weeksNow).length >= 12) Gamify.unlock('debrief-12');
      } else {
        UI.toast('Debrief amended. Logbook straightened out.', 'success');
      }

      draw(container, false);
    });

    if (existing) {
      card.querySelector('[data-f="cancel"]').addEventListener('click', function () {
        draw(container, false);
      });
    }

    container.appendChild(card);
  }

  function renderHistory(container, weeks) {
    container.appendChild(UI.html('<div class="section-title">Past debriefs</div>'));

    var ids = Object.keys(weeks).filter(function (id) {
      return weeks[id] && typeof weeks[id] === 'object' && id !== weekKey(); // current week has its own card above
    }).sort().reverse(); // string sort works for YYYY-Www

    if (!ids.length) {
      container.appendChild(UI.html(
        '<div class="empty"><span class="empty-icon">🛬</span>' +
        'No debriefs on record.<br>Ten honest minutes a week is how you actually change course. File your first one above.</div>'
      ));
      return;
    }

    var card = UI.html('<div class="card"></div>');
    ids.forEach(function (id) {
      var e = weeks[id] || {};
      var win = String(e.win || '');
      var snippet = win.length > 60 ? win.slice(0, 60) + '…' : win;
      var item = UI.html(
        '<div class="list-item clickable">' +
          '<div style="flex:1;min-width:0">' +
            '<div class="list-item-title">' + esc(id) + '</div>' +
            '<div class="list-item-sub">' + (snippet ? esc(snippet) : '<span class="muted">No win recorded</span>') + '</div>' +
          '</div>' +
          '<span class="' + gradeBadgeClass(e.grade) + '">' + esc(e.grade || '—') + '</span>' +
        '</div>'
      );
      item.addEventListener('click', function () { openDetail(id, e); });
      card.appendChild(item);
    });
    container.appendChild(card);
  }

  /* ---------------- register ---------------- */

  App.registerModule({
    id: 'debrief',
    title: 'Debrief',
    icon: '🛬',
    order: 11,
    primary: false,
    render: function (container) { draw(container, false); }
  });
})();
