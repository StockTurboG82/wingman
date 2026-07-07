/* WINGMAN — Mind module: meditation timer + reading log */
(function () {
  'use strict';

  /* ---------------- module state ---------------- */
  let tab = 'meditate';          // 'meditate' | 'read'
  let selectedMinutes = 10;      // preset chip selection
  let timerHandle = null;        // setInterval handle (module-level per contract)

  const PRESETS = [5, 10, 15, 20];
  const BREATH_LINES = [
    'Breathe in. Breathe out.',
    'Shoulders down. Jaw loose.',
    'Just this breath. Nothing else.',
    'In through the nose… slow out.',
    'Thoughts drift by. Let them.',
    'Steady. You have nowhere else to be.',
    'Calm is a skill. You are training it.'
  ];

  /* ---------------- helpers ---------------- */
  function getSessions() {
    const s = Store.get('mind.sessions', []);
    return Array.isArray(s) ? s : [];
  }
  function getBooks() {
    const b = Store.get('mind.books', []);
    return Array.isArray(b) ? b : [];
  }
  function updateBook(id, fn) {
    const books = getBooks();
    const b = books.find(x => x.id === id);
    if (!b) return;
    fn(b);
    Store.set('mind.books', books);
  }
  function fmtClock(totalSec) {
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }
  function stopTimer() {
    if (timerHandle) { clearInterval(timerHandle); timerHandle = null; }
  }

  /* Log a session + XP + achievements (no toast here — call sites decide) */
  function finishSession(minutes) {
    const sessions = getSessions();
    sessions.push({ date: todayKey(), minutes: minutes });
    Store.set('mind.sessions', sessions);
    Gamify.addXP(Math.min(minutes, 30), 'Meditation');
    Gamify.unlock('med-first');
    const total = sessions.reduce((sum, s) => sum + (Number(s.minutes) || 0), 0);
    if (total >= 300) Gamify.unlock('med-300');
    if (computeStreak(sessions.map(s => s.date)) >= 7) Gamify.unlock('med-streak-7');
  }

  /* ---------------- MEDITATE ---------------- */
  function renderMeditate(box, container) {
    const sessions = getSessions();
    const totalMin = sessions.reduce((sum, s) => sum + (Number(s.minutes) || 0), 0);
    const streak = computeStreak(sessions.map(s => s.date));

    box.appendChild(UI.html(
      '<div class="stats-row mb-2">' +
        '<div class="stat-card"><div class="stat-value">' + totalMin.toLocaleString() + '</div><div class="stat-label">Minutes</div></div>' +
        '<div class="stat-card"><div class="stat-value">' + sessions.length.toLocaleString() + '</div><div class="stat-label">Sessions</div></div>' +
        '<div class="stat-card"><div class="stat-value">🔥 ' + streak + '</div><div class="stat-label">Day streak</div></div>' +
      '</div>'
    ));

    const card = UI.html('<div class="card"></div>');
    renderPresetUI(card, container);
    box.appendChild(card);

    box.appendChild(UI.html('<div class="section-title">Recent sessions</div>'));
    const recent = UI.html('<div class="card"></div>');
    if (!sessions.length) {
      recent.appendChild(UI.html(
        '<div class="empty"><span class="empty-icon">🧘</span>' +
        'No sessions yet. Five quiet minutes beats an hour of scrolling. Hit Begin.</div>'
      ));
    } else {
      sessions.slice(-7).reverse().forEach(s => {
        recent.appendChild(UI.html(
          '<div class="list-item">' +
            '<span>🧘</span>' +
            '<div style="flex:1"><div class="list-item-title">' + (Number(s.minutes) || 0) + ' min</div></div>' +
            '<span class="muted small">' + (s.date ? esc(fmtShort(s.date)) : '') + '</span>' +
          '</div>'
        ));
      });
    }
    box.appendChild(recent);
  }

  function renderPresetUI(card, container) {
    card.innerHTML =
      '<div class="card-title">Meditation</div>' +
      '<div class="card-sub">Sit down. Set the clock. Train the mind like you train the body.</div>' +
      '<div class="row mt-2" data-t="chips"></div>' +
      '<button class="btn btn-primary btn-block mt-2" data-t="begin">Begin</button>';

    const chipsRow = card.querySelector('[data-t="chips"]');
    PRESETS.forEach(min => {
      const chip = UI.html('<button class="chip' + (min === selectedMinutes ? ' active' : '') + '">' + min + ' min</button>');
      chip.addEventListener('click', () => {
        selectedMinutes = min;
        chipsRow.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
      });
      chipsRow.appendChild(chip);
    });

    card.querySelector('[data-t="begin"]').addEventListener('click', () => {
      startSession(card, container, selectedMinutes);
    });
  }

  function startSession(card, container, minutes) {
    stopTimer(); // never two timers
    const startAt = Date.now();
    const endAt = startAt + minutes * 60000;

    card.innerHTML =
      '<div class="center" style="padding:16px 0 8px">' +
        '<div class="muted small" style="text-transform:uppercase;letter-spacing:2px">Session in progress</div>' +
        '<div class="big-num gold" data-t="clock" style="font-size:60px;margin:12px 0 6px;font-variant-numeric:tabular-nums">' + fmtClock(minutes * 60) + '</div>' +
        '<div class="muted" data-t="breath" style="min-height:22px;transition:opacity .4s ease">' + BREATH_LINES[0] + '</div>' +
        '<button class="btn btn-ghost mt-2" data-t="end">End early</button>' +
      '</div>';

    const clockEl = card.querySelector('[data-t="clock"]');
    const breathEl = card.querySelector('[data-t="breath"]');

    card.querySelector('[data-t="end"]').addEventListener('click', () => {
      stopTimer();
      const elapsedMin = Math.min(Math.floor((Date.now() - startAt) / 60000), minutes);
      if (elapsedMin >= 1) {
        finishSession(elapsedMin);
        UI.toast('🧘 ' + elapsedMin + ' min in the log. Ended early — still counts.', 'success');
      } else {
        UI.toast('Session scrapped. No harm, no foul.');
      }
      App.rerender();
    });

    let tickCount = 0;
    let lineIdx = 0;
    timerHandle = setInterval(() => {
      // user navigated away — kill the timer quietly, no ghost intervals
      if (!container.isConnected || !clockEl.isConnected) { stopTimer(); return; }

      tickCount++;
      const remaining = Math.max(0, Math.round((endAt - Date.now()) / 1000));
      clockEl.textContent = fmtClock(remaining);

      if (tickCount % 8 === 0) {
        lineIdx = (lineIdx + 1) % BREATH_LINES.length;
        breathEl.style.opacity = '0';
        setTimeout(() => {
          breathEl.textContent = BREATH_LINES[lineIdx];
          breathEl.style.opacity = '1';
        }, 380);
      }

      if (remaining <= 0) {
        stopTimer();
        UI.toast('🧘 Session complete', 'success');
        finishSession(minutes);
        App.rerender();
      }
    }, 1000);
  }

  /* ---------------- READ ---------------- */
  function renderRead(box) {
    const books = getBooks();
    const year = String(new Date().getFullYear());
    const finished = books.filter(b => b.status === 'finished');
    const reading = books.filter(b => b.status === 'reading');
    const want = books.filter(b => b.status === 'want');
    const finishedThisYear = finished.filter(b =>
      b.finishedAt && String(b.finishedAt).slice(0, 4) === year
    ).length;

    const head = UI.html(
      '<div class="card"><div class="row-between">' +
        '<div><div class="big-num gold">' + finishedThisYear + '</div>' +
        '<div class="card-sub">book' + (finishedThisYear === 1 ? '' : 's') + ' finished this year</div></div>' +
        '<button class="btn" data-t="add">⊕ Add book</button>' +
      '</div></div>'
    );
    head.querySelector('[data-t="add"]').addEventListener('click', openAddModal);
    box.appendChild(head);

    if (!books.length) {
      const empty = UI.html(
        '<div class="empty"><span class="empty-icon">📚</span>' +
        'Leaders read. Pick your next weapon.' +
        '<div class="mt-2"><button class="btn btn-primary">⊕ Add your first book</button></div></div>'
      );
      empty.querySelector('button').addEventListener('click', openAddModal);
      box.appendChild(empty);
      return;
    }

    box.appendChild(UI.html('<div class="section-title">Reading now</div>'));
    if (!reading.length) {
      box.appendChild(UI.html('<p class="muted small mb-2">Nothing open. Promote one from the queue below.</p>'));
    } else {
      reading.forEach(b => box.appendChild(readingCard(b)));
    }

    box.appendChild(UI.html('<div class="section-title">Up next</div>'));
    if (!want.length) {
      box.appendChild(UI.html('<p class="muted small mb-2">Queue’s empty. Sharp men keep a hit list.</p>'));
    } else {
      want.forEach(b => box.appendChild(wantCard(b)));
    }

    box.appendChild(UI.html('<div class="section-title">Finished (' + finished.length + ')</div>'));
    if (!finished.length) {
      box.appendChild(UI.html('<p class="muted small mb-2">Zero on the shelf. First one’s the hardest — go get it.</p>'));
    } else {
      const card = UI.html('<div class="card"></div>');
      finished.slice()
        .sort((a, b) => String(b.finishedAt || '').localeCompare(String(a.finishedAt || '')))
        .forEach(b => card.appendChild(finishedRow(b)));
      box.appendChild(card);
    }
  }

  function readingCard(b) {
    const el = UI.html(
      '<div class="card clickable">' +
        '<div class="row-between">' +
          '<div class="card-title" style="margin:0">' + esc(b.title) + '</div>' +
          (b.startedAt ? '<span class="pill">since ' + esc(fmtShort(b.startedAt)) + '</span>' : '') +
        '</div>' +
        (b.author ? '<div class="card-sub">' + esc(b.author) + '</div>' : '') +
        '<div class="row mt-1">' +
          '<button class="btn btn-sm" data-t="log">📖 Log session</button>' +
          '<button class="btn btn-sm btn-primary" data-t="fin">Finished it</button>' +
        '</div>' +
      '</div>'
    );
    el.addEventListener('click', () => openEditModal(b.id));
    el.querySelector('[data-t="log"]').addEventListener('click', e => {
      e.stopPropagation();
      Gamify.addXP(10, 'Reading session');
      UI.toast('📖 Pages down. Mind sharpened.', 'success');
    });
    el.querySelector('[data-t="fin"]').addEventListener('click', e => {
      e.stopPropagation();
      openFinishModal(b.id);
    });
    return el;
  }

  function wantCard(b) {
    const el = UI.html(
      '<div class="card clickable"><div class="row-between">' +
        '<div style="min-width:0">' +
          '<div class="card-title" style="margin:0">' + esc(b.title) + '</div>' +
          (b.author ? '<div class="card-sub">' + esc(b.author) + '</div>' : '') +
        '</div>' +
        '<button class="btn btn-sm" data-t="start">Start reading</button>' +
      '</div></div>'
    );
    el.addEventListener('click', () => openEditModal(b.id));
    el.querySelector('[data-t="start"]').addEventListener('click', e => {
      e.stopPropagation();
      updateBook(b.id, bk => { bk.status = 'reading'; bk.startedAt = todayKey(); });
      UI.toast('📖 Wheels up. Enjoy the climb.', 'success');
      App.rerender();
    });
    return el;
  }

  function finishedRow(b) {
    const rating = Number(b.rating) || 0;
    const stars = rating ? '★'.repeat(Math.max(1, Math.min(5, rating))) : '';
    const el = UI.html(
      '<div class="list-item clickable">' +
        '<div style="flex:1;min-width:0">' +
          '<div class="list-item-title">' + esc(b.title) + '</div>' +
          (b.author ? '<div class="list-item-sub">' + esc(b.author) + '</div>' : '') +
        '</div>' +
        (stars ? '<span class="gold small">' + stars + '</span>' : '') +
        '<span class="muted small">' + (b.finishedAt ? esc(fmtShort(b.finishedAt)) : '') + '</span>' +
      '</div>'
    );
    el.addEventListener('click', () => openEditModal(b.id));
    return el;
  }

  /* ---------------- book modals ---------------- */
  function openAddModal() {
    const content = UI.html(
      '<div>' +
        '<div class="field"><label class="label">Title</label><input class="input" data-f="title" placeholder="e.g. Meditations"></div>' +
        '<div class="field"><label class="label">Author</label><input class="input" data-f="author" placeholder="e.g. Marcus Aurelius"></div>' +
        '<div class="field"><label class="label">Status</label><select class="select" data-f="status">' +
          '<option value="reading">Reading now</option>' +
          '<option value="want">Up next</option>' +
        '</select></div>' +
      '</div>'
    );
    UI.modal({
      title: 'Add book',
      content: content,
      actions: [
        { label: 'Cancel', class: 'btn-ghost' },
        { label: 'Add it', class: 'btn-primary', onClick(close) {
            const title = content.querySelector('[data-f="title"]').value.trim();
            const author = content.querySelector('[data-f="author"]').value.trim();
            const status = content.querySelector('[data-f="status"]').value === 'want' ? 'want' : 'reading';
            if (!title) { UI.toast('Give it a title first, ace.'); return; }
            const books = getBooks();
            books.push({
              id: uid(), title: title, author: author, status: status,
              startedAt: status === 'reading' ? todayKey() : null,
              finishedAt: null, rating: null
            });
            Store.set('mind.books', books);
            close();
            UI.toast(status === 'reading' ? '📖 On the flight deck. Read tonight.' : '📚 Queued up. Good pick.', 'success');
            App.rerender();
          } }
      ]
    });
    setTimeout(() => {
      const input = content.querySelector('[data-f="title"]');
      if (input) input.focus();
    }, 80);
  }

  function openFinishModal(id) {
    const b = getBooks().find(x => x.id === id);
    if (!b) return;
    let rating = 0;
    const content = UI.html(
      '<div class="center">' +
        '<p class="muted small">How was <b>' + esc(b.title) + '</b>?</p>' +
        '<div class="row mt-2" style="justify-content:center" data-t="stars"></div>' +
      '</div>'
    );
    const starsRow = content.querySelector('[data-t="stars"]');
    for (let n = 1; n <= 5; n++) {
      const chip = UI.html('<button class="chip">' + n + '★</button>');
      chip.addEventListener('click', () => {
        rating = n;
        starsRow.querySelectorAll('.chip').forEach((c, i) => c.classList.toggle('active', i < n));
      });
      starsRow.appendChild(chip);
    }
    UI.modal({
      title: 'Finished it 🏁',
      content: content,
      actions: [
        { label: 'Cancel', class: 'btn-ghost' },
        { label: 'Log it', class: 'btn-primary', onClick(close) {
            if (!rating) { UI.toast('Rate it 1–5 first.'); return; }
            updateBook(id, bk => {
              bk.status = 'finished';
              bk.finishedAt = todayKey();
              bk.rating = rating;
            });
            close();
            Gamify.addXP(100, 'Book finished');
            Gamify.unlock('book-first');
            const finCount = getBooks().filter(x => x.status === 'finished').length;
            if (finCount >= 10) Gamify.unlock('book-10');
            App.rerender();
          } }
      ]
    });
  }

  function openEditModal(id) {
    const b = getBooks().find(x => x.id === id);
    if (!b) return;
    const content = UI.html(
      '<div>' +
        '<div class="field"><label class="label">Title</label><input class="input" data-f="title"></div>' +
        '<div class="field"><label class="label">Author</label><input class="input" data-f="author"></div>' +
      '</div>'
    );
    content.querySelector('[data-f="title"]').value = b.title || '';
    content.querySelector('[data-f="author"]').value = b.author || '';
    UI.modal({
      title: 'Edit book',
      content: content,
      actions: [
        { label: 'Delete', class: 'btn-danger', async onClick(close) {
            const ok = await UI.confirm(
              'Remove "' + (b.title || 'this book') + '" from your library? This can’t be undone.',
              { danger: true, okLabel: 'Delete' }
            );
            if (!ok) return;
            Store.set('mind.books', getBooks().filter(x => x.id !== id));
            close();
            UI.toast('Book removed.');
            App.rerender();
          } },
        { label: 'Save', class: 'btn-primary', onClick(close) {
            const title = content.querySelector('[data-f="title"]').value.trim();
            const author = content.querySelector('[data-f="author"]').value.trim();
            if (!title) { UI.toast('A book needs a title.'); return; }
            updateBook(id, bk => { bk.title = title; bk.author = author; });
            close();
            App.rerender();
          } }
      ]
    });
  }

  /* ---------------- render + registration ---------------- */
  function render(container) {
    stopTimer(); // fresh view — never leave a stale interval behind
    container.innerHTML = '';

    const tabs = UI.html(
      '<div class="subtabs">' +
        '<button class="subtab' + (tab === 'meditate' ? ' active' : '') + '" data-tab="meditate">Meditate</button>' +
        '<button class="subtab' + (tab === 'read' ? ' active' : '') + '" data-tab="read">Read</button>' +
      '</div>'
    );
    tabs.querySelectorAll('.subtab').forEach(btn => {
      btn.addEventListener('click', () => {
        tab = btn.dataset.tab;
        render(container);
      });
    });
    container.appendChild(tabs);

    const box = UI.html('<div></div>');
    container.appendChild(box);
    if (tab === 'read') renderRead(box);
    else renderMeditate(box, container);
  }

  App.registerModule({
    id: 'mind',
    title: 'Mind',
    icon: '🧠',
    order: 8,
    primary: false,
    render: render
  });
})();
