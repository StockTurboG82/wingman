/* WINGMAN — Habits module
   Daily habit checklist: schedule-aware streaks, perfect days, detail intel,
   add/edit/archive/delete. Stores: 'habits.list', 'habits.log', 'habits.bonus'. */
(function () {
  'use strict';

  var LIST_KEY = 'habits.list';
  var LOG_KEY = 'habits.log';
  var BONUS_KEY = 'habits.bonus';
  var XP_KEY = 'habits.xp';

  var CATEGORIES = ['Body', 'Mind', 'Discipline', 'Social', 'Career'];
  var EMOJIS = ['💪', '📖', '🧘', '🚿', '🥩', '⏰', '💧', '🧴', '🏃', '🛏️', '✍️', '🎯', '🥶', '📵', '🙏', '💼', '🎸', '🦷'];
  var DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  var DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  var STARTERS = [
    { name: 'Gym', icon: '💪', category: 'Body' },
    { name: 'Read 20 min', icon: '📖', category: 'Mind' },
    { name: 'Meditate', icon: '🧘', category: 'Mind' },
    { name: 'Cold shower', icon: '🚿', category: 'Discipline' },
    { name: 'No junk food', icon: '🥩', category: 'Body' },
    { name: 'Up by 6am', icon: '⏰', category: 'Discipline' },
    { name: '3L water', icon: '💧', category: 'Body' },
    { name: 'Skincare', icon: '🧴', category: 'Discipline' }
  ];

  var rootEl = null;      // current container while tab is visible
  var offOpen = false;    // off-schedule section expanded
  var archOpen = false;   // archived section expanded

  /* ---------------- data helpers ---------------- */
  function getList() {
    var l = Store.get(LIST_KEY, []);
    return Array.isArray(l) ? l : [];
  }
  function getLog() {
    var l = Store.get(LOG_KEY, {});
    return (l && typeof l === 'object' && !Array.isArray(l)) ? l : {};
  }
  function saveList(list) { Store.set(LIST_KEY, list); }
  function saveLog(log) { Store.set(LOG_KEY, log); }

  function isScheduledOn(habit, key) {
    if (!habit || habit.days == null || !habit.days.length) return true; // null (or malformed empty) = every day
    return habit.days.indexOf(keyToDate(key).getDay()) !== -1;
  }
  function doneOn(log, key, id) {
    return Array.isArray(log[key]) && log[key].indexOf(id) !== -1;
  }
  function scheduleLabel(habit) {
    if (habit.days == null || !habit.days.length || habit.days.length === 7) return 'Every day';
    return habit.days.slice().sort(function (a, b) { return a - b; })
      .map(function (d) { return DAY_NAMES[d] || '?'; }).join(' · ');
  }

  /* Walk back from today. Unscheduled days neither count nor break.
     Today not done yet does not break. Count consecutive scheduled done-days. */
  function streakForHabit(habit, log) {
    var today = todayKey();
    var day = today;
    var streak = 0;
    for (var i = 0; i < 4000; i++) {
      if (habit.createdAt && day < habit.createdAt) break;
      if (isScheduledOn(habit, day)) {
        if (doneOn(log, day, habit.id)) streak++;
        else if (day !== today) break; // a missed scheduled past day ends it
      }
      day = addDays(day, -1);
    }
    return streak;
  }

  /* Best streak ever: scan from the earliest logged completion to today. */
  function bestStreakForHabit(habit, log) {
    var doneDays = Object.keys(log).filter(function (k) { return doneOn(log, k, habit.id); }).sort();
    if (!doneDays.length) return 0;
    var day = doneDays[0];
    var end = todayKey();
    var best = 0, run = 0, guard = 0;
    while (day <= end && guard++ < 4000) {
      if (isScheduledOn(habit, day)) {
        if (doneOn(log, day, habit.id)) { run++; if (run > best) best = run; }
        else run = 0;
      }
      day = addDays(day, 1);
    }
    return best;
  }

  function totalForHabit(habit, log) {
    var n = 0;
    Object.keys(log).forEach(function (k) { if (doneOn(log, k, habit.id)) n++; });
    return n;
  }
  function totalAllCompletions(log) {
    var n = 0;
    Object.keys(log).forEach(function (k) { if (Array.isArray(log[k])) n += log[k].length; });
    return n;
  }

  /* ---------------- toggle ---------------- */
  function toggleHabit(habit) {
    var today = todayKey();
    var log = getLog();
    var arr = Array.isArray(log[today]) ? log[today].slice() : [];
    var idx = arr.indexOf(habit.id);

    if (idx !== -1) {
      // toggle OFF — no XP clawback
      arr.splice(idx, 1);
      log[today] = arr;
      saveLog(log);
      refresh();
      return;
    }

    // toggle ON
    arr.push(habit.id);
    log[today] = arr;
    saveLog(log);
    var xpMap = Store.get(XP_KEY, {});
    if (!xpMap || typeof xpMap !== 'object') xpMap = {};
    var awarded = Array.isArray(xpMap[today]) ? xpMap[today] : [];
    if (awarded.indexOf(habit.id) === -1) { // XP once per habit per day — re-checks don't re-pay
      awarded.push(habit.id);
      xpMap[today] = awarded;
      Store.set(XP_KEY, xpMap);
      Gamify.addXP(10, 'Habit: ' + habit.name);
    }
    Gamify.unlock('habit-first');

    // perfect day — all scheduled done, bonus at most once per day
    var scheduled = getList().filter(function (h) { return !h.archived && isScheduledOn(h, today); });
    var allDone = scheduled.length > 0 && scheduled.every(function (h) { return doneOn(log, today, h.id); });
    if (allDone) {
      var bonus = Store.get(BONUS_KEY, {});
      if (!bonus || typeof bonus !== 'object') bonus = {};
      if (!bonus[today]) {
        bonus[today] = true;
        Store.set(BONUS_KEY, bonus);
        Gamify.addXP(25, 'Perfect day');
        Gamify.unlock('habit-perfect-day');
      }
    }

    // streak milestones for this habit
    var streak = streakForHabit(habit, log);
    if (streak >= 7) Gamify.unlock('habit-streak-7');
    if (streak >= 30) Gamify.unlock('habit-streak-30');
    if (streak >= 100) Gamify.unlock('habit-streak-100');

    // all-time completions across every habit
    if (totalAllCompletions(log) >= 500) Gamify.unlock('habit-500');

    refresh();
  }

  /* ---------------- detail modal ---------------- */
  function openDetail(id) {
    var habit = getList().find(function (h) { return h.id === id; });
    if (!habit) return;
    var log = getLog();
    var today = todayKey();
    var cur = streakForHabit(habit, log);
    var best = Math.max(bestStreakForHabit(habit, log), cur);
    var total = totalForHabit(habit, log);

    var wrap = document.createElement('div');

    wrap.appendChild(UI.html(
      '<div class="row mb-2">' +
        '<span style="font-size:30px">' + esc(habit.icon || '💪') + '</span>' +
        '<div>' +
          '<div class="list-item-title">' + esc(habit.name) + '</div>' +
          '<div class="list-item-sub"><span class="pill">' + esc(habit.category || 'Discipline') + '</span> ' +
            esc(scheduleLabel(habit)) +
            (habit.createdAt ? ' · since ' + esc(fmtShort(habit.createdAt)) : '') +
          '</div>' +
        '</div>' +
      '</div>'
    ));

    // last 7 days
    wrap.appendChild(UI.html('<div class="section-title">Last 7 days</div>'));
    var grid = UI.html('<div class="week-grid"></div>');
    for (var i = 6; i >= 0; i--) {
      var key = addDays(today, -i);
      var d = keyToDate(key);
      var done = doneOn(log, key, habit.id);
      var sched = isScheduledOn(habit, key);
      var existed = !habit.createdAt || key >= habit.createdAt;
      var cls = 'day-cell';
      if (done) cls += ' done';
      else if (sched && existed && key !== today) cls += ' miss'; // miss only for scheduled past days
      if (key === today) cls += ' today';
      grid.appendChild(UI.html('<div class="' + cls + '">' + DAY_LETTERS[d.getDay()] + '</div>'));
    }
    wrap.appendChild(grid);

    // stats
    var stats = UI.html('<div class="stats-row mt-2"></div>');
    stats.appendChild(UI.html('<div class="stat-card"><div class="stat-value">🔥' + cur + '</div><div class="stat-label">Streak</div></div>'));
    stats.appendChild(UI.html('<div class="stat-card"><div class="stat-value">' + best + '</div><div class="stat-label">Best</div></div>'));
    stats.appendChild(UI.html('<div class="stat-card"><div class="stat-value">' + total + '</div><div class="stat-label">Total</div></div>'));
    wrap.appendChild(stats);

    var line = cur > 0
      ? 'You\'re ' + cur + ' in a row. Don\'t hand that back.'
      : 'Streak\'s at zero. Today is the reset — take it.';
    wrap.appendChild(UI.html('<p class="muted small mt-1">' + line + '</p>'));

    // 10-week heat strip
    wrap.appendChild(UI.html('<div class="section-title">Last 10 weeks</div>'));
    var heat = UI.html('<div class="heat-row"></div>');
    for (var j = 69; j >= 0; j--) {
      var hk = addDays(today, -j);
      heat.appendChild(UI.html('<div class="heat-cell ' + (doneOn(log, hk, habit.id) ? 'l4' : 'l0') + '"></div>'));
    }
    wrap.appendChild(heat);

    UI.modal({
      title: 'Habit intel',
      content: wrap,
      actions: [
        { label: 'Edit', class: 'btn-ghost', onClick: function (close) { close(); openForm(habit.id); } },
        { label: 'Archive', class: 'btn-ghost', onClick: function (close) { archiveHabit(habit.id, close); } },
        { label: 'Delete', class: 'btn-danger', onClick: function (close) { deleteHabit(habit.id, close); } }
      ]
    });
  }

  function archiveHabit(id, close) {
    var list = getList();
    var h = list.find(function (x) { return x.id === id; });
    if (!h) return;
    h.archived = true;
    saveList(list);
    if (close) close();
    UI.toast('Moved to the hangar. Restore it anytime.');
    refresh();
  }

  function restoreHabit(id) {
    var list = getList();
    var h = list.find(function (x) { return x.id === id; });
    if (!h) return;
    h.archived = false;
    saveList(list);
    UI.toast('Back on the roster.', 'success');
    refresh();
  }

  async function deleteHabit(id, close) {
    var list = getList();
    var h = list.find(function (x) { return x.id === id; });
    if (!h) return;
    var ok = await UI.confirm(
      'Delete "' + h.name + '" and its entire history? No coming back from this one.',
      { danger: true, okLabel: 'Delete' }
    );
    if (!ok) return;
    if (close) close();
    saveList(list.filter(function (x) { return x.id !== id; }));
    var log = getLog();
    Object.keys(log).forEach(function (k) {
      if (!Array.isArray(log[k])) return;
      var arr = log[k].filter(function (x) { return x !== id; });
      if (arr.length) log[k] = arr; else delete log[k];
    });
    saveLog(log);
    UI.toast('Deleted. Clean slate.');
    refresh();
  }

  /* ---------------- add / edit modal ---------------- */
  function openForm(editId) {
    var editing = editId ? getList().find(function (h) { return h.id === editId; }) : null;
    var selIcon = editing ? (editing.icon || EMOJIS[0]) : EMOJIS[0];
    var everyday = editing ? editing.days == null || !editing.days.length : true;
    var daysSel = {};
    if (editing && Array.isArray(editing.days)) {
      editing.days.forEach(function (d) { if (d >= 0 && d <= 6) daysSel[d] = true; });
    }

    var wrap = document.createElement('div');

    // name
    var nameField = UI.html(
      '<div class="field"><label class="label">Name</label>' +
      '<input class="input" maxlength="40" placeholder="e.g. Morning run"></div>'
    );
    var nameInput = nameField.querySelector('input');
    if (editing) nameInput.value = editing.name;
    wrap.appendChild(nameField);

    // emoji picker
    wrap.appendChild(UI.html('<div class="label mb-1">Icon</div>'));
    var emRow = UI.html('<div class="h-scroll mb-2"></div>');
    EMOJIS.forEach(function (em) {
      var c = UI.html('<button type="button" class="chip' + (em === selIcon ? ' active' : '') + '" style="font-size:17px;padding:6px 10px">' + em + '</button>');
      c.addEventListener('click', function () {
        selIcon = em;
        emRow.querySelectorAll('.chip').forEach(function (x) { x.classList.remove('active'); });
        c.classList.add('active');
      });
      emRow.appendChild(c);
    });
    wrap.appendChild(emRow);

    // category
    var catField = UI.html(
      '<div class="field"><label class="label">Category</label><select class="select">' +
      CATEGORIES.map(function (c) { return '<option>' + c + '</option>'; }).join('') +
      '</select></div>'
    );
    var catSel = catField.querySelector('select');
    if (editing && CATEGORIES.indexOf(editing.category) !== -1) catSel.value = editing.category;
    wrap.appendChild(catField);

    // schedule
    wrap.appendChild(UI.html('<div class="label mb-1">Schedule</div>'));
    var schedRow = UI.html('<div class="row" style="flex-wrap:wrap"></div>');
    var everyChip = UI.html('<button type="button" class="chip">Every day</button>');
    var dayChips = [];
    function paintSched() {
      everyChip.classList.toggle('active', everyday);
      dayChips.forEach(function (c, i) {
        c.classList.toggle('active', !everyday && !!daysSel[i]);
      });
    }
    everyChip.addEventListener('click', function () {
      everyday = true;
      daysSel = {};
      paintSched();
    });
    schedRow.appendChild(everyChip);
    for (var i = 0; i < 7; i++) {
      (function (dayIdx) {
        var c = UI.html('<button type="button" class="chip" style="min-width:36px;text-align:center">' + DAY_LETTERS[dayIdx] + '</button>');
        c.addEventListener('click', function () {
          if (everyday) { everyday = false; daysSel = {}; }
          if (daysSel[dayIdx]) delete daysSel[dayIdx]; else daysSel[dayIdx] = true;
          if (!Object.keys(daysSel).length) everyday = true; // nothing picked = every day
          paintSched();
        });
        dayChips.push(c);
        schedRow.appendChild(c);
      })(i);
    }
    paintSched();
    wrap.appendChild(schedRow);
    wrap.appendChild(UI.html('<p class="muted small mt-1">Off-schedule days don\'t count against your streak.</p>'));

    UI.modal({
      title: editing ? 'Edit habit' : 'New habit',
      content: wrap,
      actions: [
        { label: 'Cancel', class: 'btn-ghost', onClick: function (close) { close(); } },
        {
          label: editing ? 'Save' : 'Add habit',
          class: 'btn-primary',
          onClick: function (close) {
            var name = nameInput.value.trim();
            if (!name) { UI.toast('Give it a name, pilot.'); nameInput.focus(); return; }
            var days = everyday ? null : Object.keys(daysSel).map(Number).sort(function (a, b) { return a - b; });
            if (days && !days.length) days = null;
            var list = getList();
            if (editing) {
              var h = list.find(function (x) { return x.id === editing.id; });
              if (h) {
                h.name = name;
                h.icon = selIcon;
                h.category = catSel.value;
                h.days = days;
              }
              saveList(list);
              UI.toast('Updated.', 'success');
            } else {
              list.push({
                id: uid(),
                name: name,
                icon: selIcon,
                category: catSel.value,
                days: days,
                createdAt: todayKey(),
                archived: false
              });
              saveList(list);
              UI.toast('On the roster. Now fly it.', 'success');
            }
            close();
            refresh();
          }
        }
      ]
    });
    if (!editing) setTimeout(function () { nameInput.focus(); }, 80);
  }

  /* ---------------- starter pack ---------------- */
  function loadStarters() {
    var list = getList();
    var t = todayKey();
    STARTERS.forEach(function (s) {
      list.push({ id: uid(), name: s.name, icon: s.icon, category: s.category, days: null, createdAt: t, archived: false });
    });
    saveList(list);
    UI.toast('8 habits loaded. Wheels up.', 'success');
    refresh();
  }

  /* ---------------- rows & sections ---------------- */
  function habitRow(habit, log, today) {
    var done = doneOn(log, today, habit.id);
    var streak = streakForHabit(habit, log);
    var row = UI.html(
      '<div class="list-item clickable">' +
        '<span style="font-size:22px;min-width:26px;text-align:center">' + esc(habit.icon || '💪') + '</span>' +
        '<div style="flex:1;min-width:0">' +
          '<div class="list-item-title">' + esc(habit.name) + '</div>' +
          '<div class="list-item-sub"><span class="pill">' + esc(habit.category || 'Discipline') + '</span>' +
            (streak > 0 ? ' <span class="gold" style="font-weight:700">🔥' + streak + '</span>' : '') +
          '</div>' +
        '</div>' +
        '<button class="check' + (done ? ' done' : '') + '" aria-label="Mark ' + esc(habit.name) + ' done"></button>' +
      '</div>'
    );
    row.querySelector('.check').addEventListener('click', function (e) {
      e.stopPropagation();
      toggleHabit(habit);
    });
    row.addEventListener('click', function () { openDetail(habit.id); });
    return row;
  }

  function collapsibleSection(titleText, count, open, onToggle, buildBody) {
    var card = UI.html('<div class="card"></div>');
    var head = UI.html(
      '<div class="row-between clickable">' +
        '<span class="muted small" style="font-weight:600">' + esc(titleText) + ' (' + count + ')</span>' +
        '<span class="muted small">' + (open ? '▾' : '▸') + '</span>' +
      '</div>'
    );
    head.addEventListener('click', onToggle);
    card.appendChild(head);
    if (open) {
      var body = document.createElement('div');
      body.className = 'mt-1';
      buildBody(body);
      card.appendChild(body);
    }
    return card;
  }

  /* ---------------- render ---------------- */
  function draw() {
    var container = rootEl;
    var today = todayKey();
    var list = getList();
    var log = getLog();

    var active = list.filter(function (h) { return !h.archived; });
    var scheduled = active.filter(function (h) { return isScheduledOn(h, today); });
    var offToday = active.filter(function (h) { return !isScheduledOn(h, today); });
    var archived = list.filter(function (h) { return h.archived; });
    var doneCount = scheduled.filter(function (h) { return doneOn(log, today, h.id); }).length;
    var perfect = scheduled.length > 0 && doneCount === scheduled.length;

    // header
    container.appendChild(UI.html(
      '<div class="row-between">' +
        '<div>' +
          '<div style="font-size:17px;font-weight:800">' + esc(fmtLong(today)) + '</div>' +
          '<div class="muted small">' + doneCount + ' of ' + scheduled.length + ' done</div>' +
        '</div>' +
        (perfect ? '<span class="badge badge-gold">✨ Perfect day</span>' : '') +
      '</div>'
    ));
    var pct = scheduled.length ? Math.round((doneCount / scheduled.length) * 100) : 0;
    container.appendChild(UI.html(
      '<div class="progress mt-1 mb-2"><div class="progress-fill' + (perfect ? ' green' : '') + '" style="width:' + pct + '%"></div></div>'
    ));

    if (!list.length) {
      // nothing at all — first flight
      var empty = UI.html(
        '<div class="card"><div class="empty">' +
          '<span class="empty-icon">🛫</span>' +
          '<p><b>No habits on the roster.</b></p>' +
          '<p class="small mt-1">Great pilots run checklists. Load the fundamentals or hit ⊕ to build your own.</p>' +
          '<button class="btn btn-primary mt-2">Load starter habits</button>' +
        '</div></div>'
      );
      empty.querySelector('button').addEventListener('click', loadStarters);
      container.appendChild(empty);
    } else {
      // today's list
      var card = UI.html('<div class="card"></div>');
      card.appendChild(UI.html('<div class="section-title">Today\'s checklist</div>'));
      if (!scheduled.length) {
        card.appendChild(UI.html(
          '<div class="empty">' +
            '<span class="empty-icon">🧭</span>' +
            '<p>Nothing scheduled today.</p>' +
            '<p class="small mt-1">Rest is part of the program. See you at the next sortie.</p>' +
          '</div>'
        ));
      } else {
        scheduled.forEach(function (h) { card.appendChild(habitRow(h, log, today)); });
      }
      container.appendChild(card);

      // off-schedule today (collapsed, muted)
      if (offToday.length) {
        container.appendChild(collapsibleSection(
          'Off-schedule today', offToday.length, offOpen,
          function () { offOpen = !offOpen; refresh(); },
          function (body) {
            offToday.forEach(function (h) {
              var r = UI.html(
                '<div class="list-item clickable" style="opacity:0.65">' +
                  '<span style="font-size:20px;min-width:26px;text-align:center">' + esc(h.icon || '💪') + '</span>' +
                  '<div style="flex:1;min-width:0">' +
                    '<div class="list-item-title">' + esc(h.name) + '</div>' +
                    '<div class="list-item-sub">' + esc(scheduleLabel(h)) + '</div>' +
                  '</div>' +
                '</div>'
              );
              r.addEventListener('click', function () { openDetail(h.id); });
              body.appendChild(r);
            });
          }
        ));
      }

      // archived (collapsed) — so Archive isn't a one-way door
      if (archived.length) {
        container.appendChild(collapsibleSection(
          'In the hangar', archived.length, archOpen,
          function () { archOpen = !archOpen; refresh(); },
          function (body) {
            archived.forEach(function (h) {
              var r = UI.html(
                '<div class="list-item" style="opacity:0.65">' +
                  '<span style="font-size:20px;min-width:26px;text-align:center">' + esc(h.icon || '💪') + '</span>' +
                  '<div style="flex:1;min-width:0">' +
                    '<div class="list-item-title">' + esc(h.name) + '</div>' +
                    '<div class="list-item-sub">' + esc(scheduleLabel(h)) + '</div>' +
                  '</div>' +
                  '<button class="btn btn-ghost btn-sm">Restore</button>' +
                '</div>'
              );
              r.querySelector('button').addEventListener('click', function () { restoreHabit(h.id); });
              body.appendChild(r);
            });
          }
        ));
      }
    }

    // FAB — removed automatically with the container on navigation
    var fab = UI.html('<button class="fab" aria-label="Add habit">⊕</button>');
    fab.addEventListener('click', function () { openForm(null); });
    container.appendChild(fab);
  }

  function refresh() {
    if (!rootEl || !rootEl.isConnected) return;
    rootEl.innerHTML = '';
    draw();
  }

  App.registerModule({
    id: 'habits',
    title: 'Habits',
    icon: '💪',
    order: 2,
    primary: true,
    render: function (container) {
      rootEl = container;
      draw();
    }
  });
})();
