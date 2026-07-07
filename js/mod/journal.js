/* WINGMAN — Journal module. Daily debrief: mood, wins, gratitude, course corrections. */
(function () {
  'use strict';

  const KEY = 'journal.entries';

  const MOODS = { 1: '😖', 2: '😕', 3: '😐', 4: '🙂', 5: '🔥' };
  const MOOD_WORDS = { 1: 'Rough one', 2: 'Off day', 3: 'Steady', 4: 'Good day', 5: 'On fire' };

  const FIELD_LABELS = {
    wins: 'WINS — even small ones count',
    gratitude: 'GRATEFUL FOR',
    improve: 'DO BETTER TOMORROW',
    tomorrow: "TOMORROW'S #1 PRIORITY",
    free: 'OPEN CHANNEL — anything on your mind'
  };

  /* ---- module state (survives tab switches within the session) ---- */
  let tab = 'today';     // 'today' | 'history'
  let editDate = null;   // dateKey when editing a past entry; null = today
  let query = '';        // history search text
  let root = null;       // current container element

  /* ---------------- helpers ---------------- */
  function entriesMap() {
    const e = Store.get(KEY, {});
    return (e && typeof e === 'object' && !Array.isArray(e)) ? e : {};
  }

  function promptOfDay() {
    const list = (window.DATA && DATA.JOURNAL_PROMPTS) || [];
    if (!list.length) return null;
    const dayIdx = Math.floor(keyToDate(todayKey()).getTime() / 86400000);
    return list[((dayIdx % list.length) + list.length) % list.length];
  }

  function fieldHTML(kind, id, label, placeholder) {
    const ctrl = kind === 'textarea'
      ? '<textarea class="textarea" id="' + id + '" placeholder="' + esc(placeholder) + '"></textarea>'
      : '<input class="input" id="' + id + '" type="text" placeholder="' + esc(placeholder) + '">';
    return '<div class="field"><label class="label" for="' + id + '">' + esc(label) + '</label>' + ctrl + '</div>';
  }

  /* ---------------- render ---------------- */
  function render(container) {
    root = container;
    container.innerHTML = '';

    const tabs = UI.html(
      '<div class="subtabs">' +
        '<button class="subtab' + (tab === 'today' ? ' active' : '') + '" data-t="today">Today</button>' +
        '<button class="subtab' + (tab === 'history' ? ' active' : '') + '" data-t="history">History</button>' +
      '</div>'
    );
    tabs.querySelectorAll('.subtab').forEach(b => b.addEventListener('click', () => {
      tab = b.dataset.t;
      editDate = null;
      render(root);
    }));
    container.appendChild(tabs);

    if (tab === 'today') renderEditor(container, editDate || todayKey());
    else renderHistory(container);
  }

  /* ---------------- TODAY / editor ---------------- */
  function renderEditor(container, dk) {
    const entries = entriesMap();
    const existing = entries[dk] || null;
    const isToday = dk === todayKey();
    let draftMood = (existing && MOODS[existing.mood]) ? existing.mood : 0;

    // header
    container.appendChild(UI.html(
      '<div class="mb-2">' +
        '<div class="row-between">' +
          '<div style="font-size:19px;font-weight:800">' + esc(fmtLong(dk)) + '</div>' +
          (isToday ? '' : '<span class="badge badge-gold">Past entry</span>') +
        '</div>' +
        '<div class="card-sub">' + (isToday
          ? 'Log the day. Two minutes, total honesty.'
          : 'Cleaning up the record. Edits to past days save without XP.') + '</div>' +
      '</div>'
    ));

    if (!isToday) {
      const back = UI.html('<div class="mb-2"><button class="btn btn-ghost btn-sm">← Back to today</button></div>');
      back.querySelector('button').addEventListener('click', () => { editDate = null; render(root); });
      container.appendChild(back);
    }

    if (isToday) {
      const streak = computeStreak(Object.keys(entries));
      const total = Object.keys(entries).length;
      container.appendChild(UI.html(
        '<div class="stats-row mb-2">' +
          '<div class="stat-card"><div class="stat-value">🔥 ' + streak + '</div><div class="stat-label">Day streak</div></div>' +
          '<div class="stat-card"><div class="stat-value">' + total + '</div><div class="stat-label">' + (total === 1 ? 'Entry logged' : 'Entries logged') + '</div></div>' +
        '</div>'
      ));
    }

    // mood picker
    const moodCard = UI.html(
      '<div class="card">' +
        '<div class="card-title">Gut check</div>' +
        '<div class="card-sub mb-1">' + (isToday ? 'How did today fly?' : 'How did that day fly?') + '</div>' +
        '<div class="mood-row"></div>' +
      '</div>'
    );
    const moodRow = moodCard.querySelector('.mood-row');
    [1, 2, 3, 4, 5].forEach(v => {
      const b = UI.html('<button class="mood' + (draftMood === v ? ' active' : '') + '" type="button" aria-label="' + esc(MOOD_WORDS[v]) + ' (' + v + ' of 5)">' + MOODS[v] + '</button>');
      b.addEventListener('click', () => {
        draftMood = v;
        moodRow.querySelectorAll('.mood').forEach((m, i) => m.classList.toggle('active', i === v - 1));
      });
      moodRow.appendChild(b);
    });
    container.appendChild(moodCard);

    // prompt of the day (today only)
    const prompt = promptOfDay();
    if (isToday && prompt) {
      const pc = UI.html(
        '<div class="card">' +
          '<div class="row-between mb-1">' +
            '<div class="section-title" style="margin:0">Prompt of the day</div>' +
            '<button class="btn btn-sm btn-ghost" type="button">Use it</button>' +
          '</div>' +
          '<div class="quote"><div class="quote-text">' + esc(prompt) + '</div></div>' +
        '</div>'
      );
      pc.querySelector('button').addEventListener('click', () => {
        const ta = container.querySelector('#jr-free');
        if (!ta) return;
        const base = ta.value.replace(/\s+$/, '');
        ta.value = (base ? base + '\n\n' : '') + '> ' + prompt + '\n';
        ta.focus();
        ta.setSelectionRange(ta.value.length, ta.value.length);
        ta.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
      container.appendChild(pc);
    }

    // form
    const form = UI.html(
      '<div class="card">' +
        fieldHTML('textarea', 'jr-wins', FIELD_LABELS.wins, 'Hit the gym. Spoke up in the meeting. Called Dad.') +
        fieldHTML('input', 'jr-grat', FIELD_LABELS.gratitude, "One thing you'd miss if it was gone") +
        fieldHTML('input', 'jr-improve', FIELD_LABELS.improve, 'One honest adjustment') +
        fieldHTML('input', 'jr-tomorrow', FIELD_LABELS.tomorrow, 'The one thing that makes tomorrow a win') +
        fieldHTML('textarea', 'jr-free', FIELD_LABELS.free, 'No filter. This channel is secure.') +
        '<button class="btn btn-primary btn-block" id="jr-save" type="button">' + (isToday ? 'Log it' : 'Save changes') + '</button>' +
        (isToday && !(existing && existing.xpAwarded)
          ? '<div class="muted small center mt-1">First log of the day: +15 XP</div>'
          : '') +
      '</div>'
    );
    // prefill via .value (never interpolated into HTML)
    form.querySelector('#jr-wins').value = existing ? (existing.wins || '') : '';
    form.querySelector('#jr-grat').value = existing ? (existing.gratitude || '') : '';
    form.querySelector('#jr-improve').value = existing ? (existing.improve || '') : '';
    form.querySelector('#jr-tomorrow').value = existing ? (existing.tomorrow || '') : '';
    form.querySelector('#jr-free').value = existing ? (existing.free || '') : '';

    form.querySelector('#jr-save').addEventListener('click', () => {
      if (!draftMood) {
        UI.toast('Quick gut check first — tap a mood up top.');
        moodCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      const val = id => form.querySelector('#' + id).value.trim();
      const now = entriesMap();
      const prev = now[dk] || null;
      const prevAwarded = !!(prev && prev.xpAwarded);
      const awardNow = isToday && !prevAwarded;

      now[dk] = {
        mood: draftMood,
        wins: val('jr-wins'),
        gratitude: val('jr-grat'),
        improve: val('jr-improve'),
        tomorrow: val('jr-tomorrow'),
        free: val('jr-free'),
        xpAwarded: prevAwarded || awardNow
      };
      Store.set(KEY, now);

      if (awardNow) {
        Gamify.addXP(15, 'Journal entry');
        Gamify.unlock('journal-first');
        const streak = computeStreak(Object.keys(now));
        if (streak >= 7) Gamify.unlock('journal-streak-7');
        if (streak >= 30) Gamify.unlock('journal-streak-30');
        if (Object.keys(now).length >= 50) Gamify.unlock('journal-50');
      } else {
        UI.toast('Updated.', 'success');
      }

      if (!isToday) { editDate = null; tab = 'history'; }
      render(root);
    });

    container.appendChild(form);
  }

  /* ---------------- HISTORY ---------------- */
  function renderHistory(container) {
    const entries = entriesMap();
    const keys = Object.keys(entries).sort().reverse();

    if (!keys.length) {
      const empty = UI.html(
        '<div class="empty"><span class="empty-icon">📓</span>' +
        'Nothing in the logbook yet.<br>Your first debrief takes two minutes — future you will thank you.' +
        '<div class="mt-2"><button class="btn btn-primary" type="button">Write today&#39;s entry</button></div></div>'
      );
      empty.querySelector('button').addEventListener('click', () => { tab = 'today'; editDate = null; render(root); });
      container.appendChild(empty);
      return;
    }

    // mood strip — last 30 days
    const stripCard = UI.html(
      '<div class="card">' +
        '<div class="section-title" style="margin-top:0">Mood — last 30 days</div>' +
        '<div class="heat-row"></div>' +
      '</div>'
    );
    const strip = stripCard.querySelector('.heat-row');
    const today = todayKey();
    for (let i = 29; i >= 0; i--) {
      const k = addDays(today, -i);
      const e = entries[k];
      if (e && MOODS[e.mood]) {
        const cell = UI.html('<span title="' + esc(fmtShort(k)) + '" style="width:16px;height:16px;font-size:11px;line-height:16px;text-align:center;cursor:pointer">' + MOODS[e.mood] + '</span>');
        cell.addEventListener('click', () => openEntry(k));
        strip.appendChild(cell);
      } else {
        strip.appendChild(UI.html(
          '<span class="heat-cell l0" title="' + esc(fmtShort(k)) + '" style="width:16px;height:16px;' +
          (k === today ? 'outline:1px solid var(--gold);outline-offset:1px;' : '') + '"></span>'
        ));
      }
    }
    container.appendChild(stripCard);

    // search
    const search = UI.html('<input class="input" type="search" placeholder="Search the logbook…" aria-label="Search entries">');
    search.value = query;
    search.addEventListener('input', () => { query = search.value; renderList(); });
    container.appendChild(search);

    const listWrap = UI.html('<div class="mt-2"></div>');
    container.appendChild(listWrap);

    function renderList() {
      listWrap.innerHTML = '';
      const q = query.trim().toLowerCase();
      const filtered = keys.filter(k => {
        if (!q) return true;
        const e = entries[k] || {};
        if (fmtLong(k).toLowerCase().includes(q)) return true;
        return ['wins', 'gratitude', 'improve', 'tomorrow', 'free'].some(
          f => String(e[f] || '').toLowerCase().includes(q)
        );
      });

      if (!filtered.length) {
        listWrap.appendChild(UI.html(
          '<div class="empty"><span class="empty-icon">🔍</span>No entries match &quot;' + esc(query.trim()) + '&quot;.<br>Try another word.</div>'
        ));
        return;
      }

      listWrap.appendChild(UI.html(
        '<div class="muted small mb-1">' + filtered.length + (filtered.length === 1 ? ' entry' : ' entries') + '</div>'
      ));

      filtered.forEach(k => {
        const e = entries[k] || {};
        const src = String(e.wins || '').trim() || String(e.free || '').trim();
        let snippet = src.replace(/\s+/g, ' ').trim();
        if (snippet.length > 80) snippet = snippet.slice(0, 80).replace(/\s+\S*$/, '') + '…';
        const card = UI.html(
          '<div class="card clickable">' +
            '<div class="row-between">' +
              '<div class="card-title" style="margin:0">' + esc(fmtLong(k)) + '</div>' +
              '<span style="font-size:20px">' + (MOODS[e.mood] || '') + '</span>' +
            '</div>' +
            '<div class="card-sub mt-1">' + (snippet ? esc(snippet) : 'Mood only — no notes.') + '</div>' +
          '</div>'
        );
        card.addEventListener('click', () => openEntry(k));
        listWrap.appendChild(card);
      });
    }
    renderList();
  }

  /* ---------------- read-only entry modal ---------------- */
  function openEntry(k) {
    const entries = entriesMap();
    const e = entries[k];
    if (!e) return;

    let html = '';
    if (MOODS[e.mood]) {
      html += '<div class="row mb-2"><span style="font-size:26px">' + MOODS[e.mood] + '</span>' +
              '<span class="muted small">' + esc(MOOD_WORDS[e.mood]) + '</span></div>';
    }
    [['wins', FIELD_LABELS.wins], ['gratitude', FIELD_LABELS.gratitude], ['improve', FIELD_LABELS.improve],
     ['tomorrow', FIELD_LABELS.tomorrow], ['free', FIELD_LABELS.free]].forEach(pair => {
      const v = String(e[pair[0]] || '').trim();
      if (v) {
        html += '<div class="mb-2"><div class="label mb-1">' + esc(pair[1]) + '</div>' +
                '<div style="white-space:pre-wrap">' + esc(v) + '</div></div>';
      }
    });
    if (!html) html = '<p class="muted">Empty entry — nothing logged that day.</p>';

    UI.modal({
      title: fmtLong(k),
      content: html,
      actions: [
        { label: 'Close', class: 'btn-ghost', onClick(close) { close(); } },
        { label: 'Edit', class: 'btn-primary', onClick(close) {
            close();
            editDate = (k === todayKey()) ? null : k;
            tab = 'today';
            render(root);
          } }
      ]
    });
  }

  /* ---------------- register ---------------- */
  App.registerModule({
    id: 'journal',
    title: 'Journal',
    icon: '📓',
    order: 4,
    primary: true,
    render: render
  });
})();
