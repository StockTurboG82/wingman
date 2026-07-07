/* WINGMAN — dashboard module ("Briefing"): onboarding + command center */
(function () {
  'use strict';

  /* ---------------- module data ---------------- */

  const CALLSIGNS = [
    'Maverick', 'Viper', 'Goose', 'Iceman', 'Duke', 'Blaze', 'Ranger',
    'Falcon', 'Ghost', 'Ajax', 'Hawk', 'Nomad', 'Torque', 'Rook',
    'Titan', 'Comet', 'Havoc', 'Orion', 'Jester', 'Slate'
  ];

  const TAGLINES = [
    'Small wins, stacked daily. That\'s the whole game.',
    'Nobody\'s coming to save you. Good — you don\'t need saving.',
    'Fly the plane you\'re in, not the one you wish you had.',
    'Discipline is just remembering what you want.',
    'Today\'s reps are tomorrow\'s reputation.',
    'Check the list. Clear the list. Sleep proud.',
    'You don\'t rise to the occasion. You fall to your training.',
    'One percent better beats zero percent perfect.',
    'The runway\'s clear. What are you waiting for?',
    'Show up like someone\'s watching. Someone is: future you.',
    'Comfort is a fine copilot and a terrible captain.',
    'Earn the callsign today.'
  ];

  /* ---------------- helpers ---------------- */

  function dayIndex() {
    // days since epoch, computed from local midnight — deterministic per calendar day
    try { return Math.floor(keyToDate(todayKey()).getTime() / 86400000); }
    catch (e) { return 0; }
  }

  function activeHabits() {
    const list = Store.get('habits.list', []);
    if (!Array.isArray(list)) return [];
    return list.filter(h => h && h.id && !h.archived);
  }

  function habitsLog() {
    const log = Store.get('habits.log', {});
    return (log && typeof log === 'object' && !Array.isArray(log)) ? log : {};
  }

  function isScheduledOn(habit, key) {
    if (habit.days == null) return true; // null = every day
    if (!Array.isArray(habit.days) || habit.days.length === 0) return false;
    return habit.days.indexOf(keyToDate(key).getDay()) !== -1;
  }

  function doneOn(habit, key, log) {
    const arr = log[key];
    return Array.isArray(arr) && arr.indexOf(habit.id) !== -1;
  }

  // Consecutive completed scheduled days walking back from yesterday
  // (skipping non-scheduled days); today counts too if already done.
  function habitStreak(habit, log) {
    if (Array.isArray(habit.days) && habit.days.length === 0) return 0;
    let streak = 0;
    let key = todayKey();
    if (isScheduledOn(habit, key) && doneOn(habit, key, log)) streak++;
    key = addDays(key, -1);
    for (let i = 0; i < 400; i++) {
      if (!isScheduledOn(habit, key)) { key = addDays(key, -1); continue; }
      if (!doneOn(habit, key, log)) break;
      streak++;
      key = addDays(key, -1);
    }
    return streak;
  }

  function truncate(s, n) {
    s = String(s == null ? '' : s);
    return s.length > n ? s.slice(0, n - 1).trim() + '…' : s;
  }

  function navTo(id) {
    try { App.navigate(id); } catch (e) { console.error(e); }
  }

  /* ---------------- onboarding ---------------- */

  function renderOnboarding(container) {
    const wrap = UI.html(
      '<div class="stack">' +
        '<div class="card center" style="padding:26px 18px;">' +
          '<div style="font-size:34px;line-height:1;">▲</div>' +
          '<div style="font-weight:800;letter-spacing:4px;font-size:22px;margin-top:8px;">WINGMAN</div>' +
          '<div class="gold small" style="font-weight:700;letter-spacing:1px;margin-top:2px;">YOUR SELF-IMPROVEMENT COPILOT</div>' +
          '<p class="muted small mt-2">Habits, missions, journal, fitness, charisma, money — one cockpit for the man you\'re building.</p>' +
          '<p class="muted small mt-1">Track the reps, earn XP, climb the ranks. No fluff, no lectures — just a wingman keeping you honest.</p>' +
        '</div>' +
        '<div class="card">' +
          '<div class="card-title">Pre-flight check</div>' +
          '<div class="card-sub mb-2">Two quick answers and you\'re airborne.</div>' +
          '<div class="field">' +
            '<label class="label">YOUR NAME</label>' +
            '<input class="input" id="ob-name" type="text" maxlength="30" placeholder="What do people call you?" autocomplete="off">' +
          '</div>' +
          '<div class="field">' +
            '<label class="label">CALLSIGN</label>' +
            '<div class="row">' +
              '<input class="input" id="ob-callsign" type="text" maxlength="20" placeholder="Pick one or roll the dice" autocomplete="off" style="flex:1;">' +
              '<button class="btn" id="ob-dice" type="button" title="Roll a callsign" style="font-size:18px;padding:9px 13px;">🎲</button>' +
            '</div>' +
          '</div>' +
          '<button class="btn btn-primary btn-block" id="ob-start">Start your ascent</button>' +
        '</div>' +
      '</div>'
    );

    const nameInput = wrap.querySelector('#ob-name');
    const csInput = wrap.querySelector('#ob-callsign');
    const dice = wrap.querySelector('#ob-dice');
    const start = wrap.querySelector('#ob-start');

    let diceIdx = Math.floor(Math.random() * CALLSIGNS.length);
    dice.addEventListener('click', () => {
      csInput.value = CALLSIGNS[diceIdx % CALLSIGNS.length];
      diceIdx++;
    });

    function begin() {
      const name = nameInput.value.trim();
      const callsign = csInput.value.trim();
      if (!name) { UI.toast('Enter your name, pilot.'); nameInput.focus(); return; }
      if (!callsign) { UI.toast('Every pilot needs a callsign. Tap the dice if you\'re stuck.'); csInput.focus(); return; }
      Store.set('profile', { name: name, callsign: callsign, createdAt: todayKey() });
      UI.toast('Welcome aboard, ' + callsign + '. Wheels up. 🛫', 'success');
      App.rerender();
    }
    start.addEventListener('click', begin);
    nameInput.addEventListener('keydown', e => { if (e.key === 'Enter') csInput.focus(); });
    csInput.addEventListener('keydown', e => { if (e.key === 'Enter') begin(); });

    container.appendChild(wrap);
  }

  /* ---------------- dashboard sections ---------------- */

  function buildGreeting(profile) {
    const hour = new Date().getHours();
    const part = hour < 12 ? 'Morning' : (hour < 18 ? 'Afternoon' : 'Evening');
    const callsign = (profile && profile.callsign) ? profile.callsign : 'Pilot';
    const tagline = TAGLINES[dayIndex() % TAGLINES.length];
    return UI.html(
      '<div class="card">' +
        '<div class="card-sub">' + esc(fmtLong(todayKey())) + '</div>' +
        '<div style="font-size:22px;font-weight:800;margin:3px 0 4px;">' + part + ', ' + esc(callsign) + '.</div>' +
        '<div class="card-sub">' + esc(tagline) + '</div>' +
      '</div>'
    );
  }

  function buildQuote() {
    const quotes = (window.DATA && DATA.QUOTES) || [];
    if (!Array.isArray(quotes) || quotes.length === 0) return null;
    const q = quotes[dayIndex() % quotes.length];
    if (!q || !q.text) return null;
    return UI.html(
      '<div class="card"><div class="quote">' +
        '<div class="quote-text">' + esc(q.text) + '</div>' +
        '<div class="quote-author">— ' + esc(q.author || 'Unknown') + '</div>' +
      '</div></div>'
    );
  }

  function buildOps(opsData) {
    const card = UI.html(
      '<div class="card">' +
        '<div class="card-title">Today\'s Ops</div>' +
        '<div class="card-sub mb-1">Three checkpoints. Clear them all.</div>' +
      '</div>'
    );

    // (a) Habits
    const h = opsData.habits;
    const habitsSub = h.scheduled > 0
      ? h.done + ' of ' + h.scheduled + ' done'
      : 'No habits on today\'s roster — build one';
    const habitsBadge = h.scheduled > 0
      ? (h.done >= h.scheduled
          ? '<span class="badge badge-green">✓ All clear</span>'
          : '<span class="badge">' + h.done + '/' + h.scheduled + '</span>')
      : '<span class="badge">—</span>';
    const pct = h.scheduled > 0 ? Math.round((h.done / h.scheduled) * 100) : 0;
    const habitsRow = UI.html(
      '<div class="list-item clickable" style="cursor:pointer;">' +
        '<div style="flex:1;min-width:0;">' +
          '<div class="list-item-title">💪 Habits</div>' +
          '<div class="list-item-sub">' + esc(habitsSub) + '</div>' +
          (h.scheduled > 0
            ? '<div class="progress mt-1"><div class="progress-fill' + (h.done >= h.scheduled ? ' green' : '') + '" style="width:' + pct + '%"></div></div>'
            : '') +
        '</div>' + habitsBadge +
      '</div>'
    );
    habitsRow.addEventListener('click', () => navTo('habits'));
    card.appendChild(habitsRow);

    // (b) Daily mission
    const m = opsData.mission;
    const missionRow = UI.html(
      '<div class="list-item clickable" style="cursor:pointer;">' +
        '<div style="flex:1;min-width:0;">' +
          '<div class="list-item-title">🎯 Daily mission</div>' +
          '<div class="list-item-sub">' + esc(m.sub) + '</div>' +
        '</div>' +
        (m.done ? '<span class="badge badge-green">✓ Complete</span>' : '<span class="badge">Pending</span>') +
      '</div>'
    );
    missionRow.addEventListener('click', () => navTo('missions'));
    card.appendChild(missionRow);

    // (c) Journal
    const j = opsData.journal;
    const journalRow = UI.html(
      '<div class="list-item clickable" style="cursor:pointer;">' +
        '<div style="flex:1;min-width:0;">' +
          '<div class="list-item-title">📓 Journal</div>' +
          '<div class="list-item-sub">' + esc(j.logged ? 'Debrief filed. Good habit.' : 'A few honest lines before lights out') + '</div>' +
        '</div>' +
        (j.logged ? '<span class="badge badge-green">✓ Logged</span>' : '<span class="badge">Not yet</span>') +
      '</div>'
    );
    journalRow.addEventListener('click', () => navTo('journal'));
    card.appendChild(journalRow);

    return card;
  }

  function buildStreakWatch(streaks) {
    const atRisk = streaks.filter(s => s.streak >= 3 && s.scheduledToday && !s.doneToday);
    const actives = streaks.filter(s => s.streak > 0)
      .sort((a, b) => b.streak - a.streak)
      .slice(0, 3);
    if (atRisk.length === 0 && actives.length === 0) return null;

    const card = UI.html('<div class="card"><div class="card-title">Streak watch</div></div>');

    if (atRisk.length > 0) {
      atRisk.forEach(s => {
        const row = UI.html(
          '<div class="clickable" style="cursor:pointer;background:var(--red-soft);border:1px solid rgba(255,93,93,0.35);' +
            'border-radius:10px;padding:10px 12px;margin-top:8px;">' +
            '<div class="small" style="font-weight:700;color:var(--red);">🔥 ' + s.streak + '-day streak on the line — ' + esc(s.name) + '</div>' +
            '<div class="small muted" style="margin-top:2px;">Don\'t let today be the day it dies.</div>' +
          '</div>'
        );
        row.addEventListener('click', () => navTo('habits'));
        card.appendChild(row);
      });
    } else {
      card.appendChild(UI.html('<div class="card-sub">Nothing on the line today. All streaks secure.</div>'));
    }

    if (actives.length > 0) {
      const badgeRow = UI.html('<div class="row mt-2" style="flex-wrap:wrap;"></div>');
      actives.forEach(s => {
        badgeRow.appendChild(UI.html('<span class="badge badge-gold">🔥 ' + s.streak + ' ' + esc(truncate(s.name, 18)) + '</span>'));
      });
      card.appendChild(badgeRow);
    }
    return card;
  }

  function buildStats(opsData, streaks) {
    let xpToday = 0;
    try { xpToday = Gamify.xpOnDay(todayKey()) || 0; } catch (e) { /* keep 0 */ }
    const best = streaks.reduce((mx, s) => Math.max(mx, s.streak), 0);
    return UI.html(
      '<div class="stats-row">' +
        '<div class="stat-card"><div class="stat-value">' + xpToday.toLocaleString() + '</div><div class="stat-label">XP today</div></div>' +
        '<div class="stat-card"><div class="stat-value">' + opsData.habits.done + '</div><div class="stat-label">Habits done</div></div>' +
        '<div class="stat-card"><div class="stat-value">' + best + '</div><div class="stat-label">Best streak</div></div>' +
      '</div>'
    );
  }

  function openPepTalk() {
    const talks = (window.DATA && DATA.PEP_TALKS) || [];
    if (!Array.isArray(talks) || talks.length === 0) {
      UI.toast('Comms are down — but you\'ve got this anyway.');
      return;
    }
    let idx = Math.floor(Math.random() * talks.length);
    const body = document.createElement('div');
    const p = document.createElement('p');
    p.style.fontSize = '15px';
    p.style.lineHeight = '1.65';
    p.textContent = talks[idx];
    body.appendChild(p);
    UI.modal({
      title: '📻 Incoming transmission',
      content: body,
      actions: [
        { label: 'Another', class: 'btn-ghost', onClick: function () {
            if (talks.length > 1) {
              let next = idx;
              while (next === idx) next = Math.floor(Math.random() * talks.length);
              idx = next;
            }
            p.textContent = talks[idx];
          } },
        { label: 'Wheels up', class: 'btn-primary', onClick: function (close) { close(); } }
      ]
    });
  }

  /* ---------------- data assembly ---------------- */

  function gatherOpsData() {
    const today = todayKey();
    const habits = activeHabits();
    const log = habitsLog();
    const dow = new Date().getDay();

    const scheduledToday = habits.filter(h =>
      h.days == null || (Array.isArray(h.days) && h.days.indexOf(dow) !== -1));
    const todayLog = Array.isArray(log[today]) ? log[today] : [];
    const doneToday = scheduledToday.filter(h => todayLog.indexOf(h.id) !== -1);

    // mission
    const ms = Store.get('missions.state', null);
    const missionToday = !!(ms && ms.date === today);
    const missionDone = !!(missionToday && ms.done);
    let missionSub = missionDone ? 'Mission accomplished. Outstanding.' : 'Your daily challenge is waiting';
    if (missionToday && ms.missionId && window.DATA && Array.isArray(DATA.DAILY_CHALLENGES)) {
      const ch = DATA.DAILY_CHALLENGES.find(c => c && c.id === ms.missionId);
      if (ch && ch.text) missionSub = truncate(ch.text, 46);
    }

    // journal
    const entries = Store.get('journal.entries', {});
    const logged = !!(entries && typeof entries === 'object' && entries[today]);

    return {
      habits: { scheduled: scheduledToday.length, done: doneToday.length },
      mission: { done: missionDone, sub: missionSub },
      journal: { logged: logged }
    };
  }

  function gatherStreaks() {
    const today = todayKey();
    const habits = activeHabits();
    const log = habitsLog();
    return habits.map(h => ({
      name: h.name || 'Habit',
      streak: habitStreak(h, log),
      scheduledToday: isScheduledOn(h, today),
      doneToday: doneOn(h, today, log)
    }));
  }

  /* ---------------- render ---------------- */

  function render(container) {
    const profile = Store.get('profile', null);
    if (!profile) {
      renderOnboarding(container);
      return;
    }

    const stack = UI.html('<div class="stack" style="gap:0;"></div>');
    const add = builder => {
      try {
        const el = builder();
        if (el) stack.appendChild(el);
      } catch (e) { console.error('dashboard section failed:', e); }
    };

    let opsData = { habits: { scheduled: 0, done: 0 }, mission: { done: false, sub: 'Your daily challenge is waiting' }, journal: { logged: false } };
    let streaks = [];
    try { opsData = gatherOpsData(); } catch (e) { console.error(e); }
    try { streaks = gatherStreaks(); } catch (e) { console.error(e); }

    add(() => buildGreeting(profile));
    add(() => buildQuote());
    add(() => buildOps(opsData));
    add(() => buildStreakWatch(streaks));
    add(() => buildStats(opsData, streaks));
    add(() => {
      const btn = UI.html('<button class="btn btn-block mt-2" style="margin-bottom:12px;">📻 Need a push?</button>');
      btn.addEventListener('click', openPepTalk);
      return btn;
    });

    container.appendChild(stack);
  }

  App.registerModule({
    id: 'dashboard',
    title: 'Briefing',
    icon: '🧭',
    order: 1,
    primary: true,
    render: render
  });
})();
