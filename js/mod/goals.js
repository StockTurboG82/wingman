/* WINGMAN — Goals module
   Long-range targets: title + why + category + deadline + milestone checklist.
   Store: 'goals.list' (see CONTRACT.md). XP: milestone 20, goal complete 150.
   Achievements: goal-first-complete, goal-5-complete, milestone-25. */
'use strict';

(function () {

  const KEY = 'goals.list';
  const CATEGORIES = ['Body', 'Mind', 'Career', 'Money', 'Social', 'Skill'];

  /* ---------------- data helpers ---------------- */

  function getGoals() {
    const raw = Store.get(KEY, []);
    if (!Array.isArray(raw)) return [];
    return raw.filter(g => g && typeof g === 'object').map(g => {
      if (!Array.isArray(g.milestones)) g.milestones = [];
      return g;
    });
  }

  function saveGoals(list) {
    Store.set(KEY, list);
  }

  function totalDoneMilestones(list) {
    return list.reduce((n, g) =>
      n + (Array.isArray(g.milestones) ? g.milestones.filter(m => m && m.done).length : 0), 0);
  }

  function daysUntil(deadlineKey) {
    return Math.round((keyToDate(deadlineKey) - keyToDate(todayKey())) / 86400000);
  }

  function countdownHTML(deadlineKey) {
    if (!deadlineKey) return '<span class="small muted">No deadline</span>';
    const diff = daysUntil(deadlineKey);
    if (diff === 0) return '<span class="small gold">Due today</span>';
    if (diff > 0) return '<span class="small muted">' + diff + (diff === 1 ? ' day left' : ' days left') + '</span>';
    const od = -diff;
    return '<span class="small red">' + od + (od === 1 ? ' day overdue' : ' days overdue') + '</span>';
  }

  function progressPct(goal) {
    const ms = goal.milestones || [];
    if (!ms.length) return 0;
    return Math.round(ms.filter(m => m && m.done).length / ms.length * 100);
  }

  /* ---------------- main render ---------------- */

  function render(container) {
    const list = getGoals();
    const active = list.filter(g => !g.completedAt);
    const completed = list.filter(g => g.completedAt);

    // soonest deadline first; no deadline sinks to the bottom
    active.sort((a, b) => {
      if (a.deadline && b.deadline) return a.deadline < b.deadline ? -1 : a.deadline > b.deadline ? 1 : 0;
      if (a.deadline) return -1;
      if (b.deadline) return 1;
      return (a.createdAt || '') < (b.createdAt || '') ? -1 : 1;
    });
    completed.sort((a, b) => (a.completedAt < b.completedAt ? 1 : a.completedAt > b.completedAt ? -1 : 0));

    if (active.length) {
      container.appendChild(UI.html('<div class="section-title">Active targets (' + active.length + ')</div>'));
      active.forEach(g => container.appendChild(goalCard(g)));
    } else {
      const emp = UI.html(
        '<div class="empty">' +
          '<span class="empty-icon">🏁</span>' +
          '<div>No targets locked</div>' +
          '<div class="small mt-1">Every mission starts with a target. Pick one worth chasing.</div>' +
        '</div>'
      );
      const btn = UI.html('<button class="btn btn-primary mt-2">' +
        (completed.length ? 'Set your next target' : 'Set your first target') + '</button>');
      btn.addEventListener('click', () => openForm(null));
      emp.appendChild(btn);
      container.appendChild(emp);
    }

    if (completed.length) {
      container.appendChild(UI.html('<div class="section-title">Completed (' + completed.length + ')</div>'));
      const card = UI.html('<div class="card"></div>');
      completed.forEach(g => {
        card.appendChild(UI.html(
          '<div class="list-item">' +
            '<div style="flex:1;min-width:0">' +
              '<div class="list-item-title">' + esc(g.title) + '</div>' +
              '<div class="list-item-sub">Completed ' + esc(fmtShort(g.completedAt)) + '</div>' +
            '</div>' +
            '<span class="green" style="font-size:18px;font-weight:800">✓</span>' +
          '</div>'
        ));
      });
      container.appendChild(card);
    }

    const fab = UI.html('<button class="fab" aria-label="New goal">⊕</button>');
    fab.addEventListener('click', () => openForm(null));
    container.appendChild(fab);
  }

  function goalCard(g) {
    const ms = g.milestones || [];
    const done = ms.filter(m => m && m.done).length;
    const pct = progressPct(g);
    const card = UI.html(
      '<div class="card clickable">' +
        '<div class="row-between">' +
          '<div class="card-title" style="margin-bottom:0">' + esc(g.title) + '</div>' +
          '<span class="pill">' + esc(g.category || 'Goal') + '</span>' +
        '</div>' +
        '<div class="mt-1">' + countdownHTML(g.deadline || null) + '</div>' +
        '<div class="progress mt-1"><div class="progress-fill' + (pct === 100 && ms.length ? ' green' : '') +
          '" style="width:' + pct + '%"></div></div>' +
        '<div class="small muted mt-1">' + done + '/' + ms.length + ' milestones</div>' +
      '</div>'
    );
    card.addEventListener('click', () => openDetail(g.id));
    return card;
  }

  /* ---------------- detail modal ---------------- */

  function openDetail(goalId) {
    const opening = getGoals().find(g => g.id === goalId);
    if (!opening) return;

    const body = document.createElement('div');
    const m = UI.modal({
      title: opening.title,
      content: body,
      actions: [
        { label: 'Edit', class: 'btn-ghost', onClick(close) { close(); openForm(goalId); } },
        { label: 'Delete', class: 'btn-danger', onClick(close) { deleteGoal(goalId, close); } }
      ]
    });

    function refresh() {
      const list = getGoals();
      const g = list.find(x => x.id === goalId);
      if (!g) { m.close(); return; }
      const ms = g.milestones || [];
      const done = ms.filter(x => x && x.done).length;
      const pct = progressPct(g);

      body.innerHTML = '';
      body.appendChild(UI.html(
        '<div class="row"><span class="pill">' + esc(g.category || 'Goal') + '</span>' +
        countdownHTML(g.deadline || null) + '</div>'
      ));

      if (g.why) {
        body.appendChild(UI.html('<div class="section-title">Your why</div>'));
        const why = UI.html('<p class="small" style="font-style:italic">&ldquo;' + esc(g.why) + '&rdquo;</p>');
        body.appendChild(why);
      }

      body.appendChild(UI.html('<div class="section-title">Milestones</div>'));
      body.appendChild(UI.html(
        '<div class="progress"><div class="progress-fill' + (pct === 100 && ms.length ? ' green' : '') +
        '" style="width:' + pct + '%"></div></div>'
      ));
      body.appendChild(UI.html('<div class="small muted mt-1">' + done + '/' + ms.length + ' milestones down</div>'));

      if (!ms.length) {
        body.appendChild(UI.html(
          '<p class="small muted mt-1">No milestones yet. Hit Edit and break this target into steps you can actually check off.</p>'
        ));
        return;
      }

      const listEl = document.createElement('div');
      listEl.className = 'mt-1';
      ms.forEach(mst => {
        if (!mst) return;
        const row = UI.html('<label class="checkbox-row"></label>');
        const cb = UI.html('<input type="checkbox">');
        cb.checked = !!mst.done;
        const txt = UI.html('<span' + (mst.done ? ' style="color:var(--muted);text-decoration:line-through"' : '') + '></span>');
        txt.textContent = mst.text;
        cb.addEventListener('change', () => {
          toggleMilestone(goalId, mst.id, cb.checked);
          refresh();
        });
        row.appendChild(cb);
        row.appendChild(txt);
        listEl.appendChild(row);
      });
      body.appendChild(listEl);

      if (!g.completedAt && (ms.length === 0 || done === ms.length)) {
        const btn = UI.html('<button class="btn btn-primary btn-block mt-2">Mark goal complete</button>');
        btn.addEventListener('click', () => completeGoal(goalId, m.close));
        body.appendChild(btn);
      }
    }

    refresh();
  }

  function toggleMilestone(goalId, msId, checked) {
    const list = getGoals();
    const g = list.find(x => x.id === goalId);
    if (!g) return;
    const mst = (g.milestones || []).find(x => x && x.id === msId);
    if (!mst) return;
    const was = !!mst.done;
    mst.done = !!checked;
    const firstTime = !was && mst.done && !mst.xpAwarded; // XP once per milestone, ever
    if (firstTime) mst.xpAwarded = true;
    saveGoals(list);
    if (firstTime) Gamify.addXP(20, 'Milestone down');
    if (totalDoneMilestones(list) >= 25) Gamify.unlock('milestone-25');
    App.rerender();
  }

  function completeGoal(goalId, closeModal) {
    const list = getGoals();
    const g = list.find(x => x.id === goalId);
    if (!g || g.completedAt) return;
    g.completedAt = todayKey();
    saveGoals(list);
    if (closeModal) closeModal();

    Gamify.addXP(150, 'GOAL COMPLETE');
    Gamify.unlock('goal-first-complete');
    if (list.filter(x => x.completedAt).length >= 5) Gamify.unlock('goal-5-complete');

    const days = Math.max(0, Math.round(
      (keyToDate(g.completedAt) - keyToDate(g.createdAt || g.completedAt)) / 86400000
    ));
    const daysCopy = days === 0
      ? 'Locked and destroyed the same day. Zero hesitation.'
      : 'Took ' + days + (days === 1 ? ' day' : ' days') + ' from lock-on to touchdown. Well flown.';

    UI.modal({
      title: '🏁 TARGET DESTROYED',
      content:
        '<div class="center stack">' +
          '<div style="font-size:56px">🏁</div>' +
          '<div class="gold" style="font-size:20px;font-weight:800">' + esc(g.title) + '</div>' +
          '<p class="muted">' + daysCopy + '</p>' +
        '</div>',
      actions: [{ label: 'On to the next', class: 'btn-primary', onClick(close) { close(); } }]
    });
    App.rerender();
  }

  async function deleteGoal(goalId, closeModal) {
    const list = getGoals();
    const g = list.find(x => x.id === goalId);
    if (!g) { if (closeModal) closeModal(); return; }
    const ok = await UI.confirm(
      'Scrub "' + g.title + '" from the board? Milestones and progress go with it. This can\'t be undone.',
      { danger: true, okLabel: 'Delete' }
    );
    if (!ok) return;
    saveGoals(list.filter(x => x.id !== goalId));
    if (closeModal) closeModal();
    UI.toast('Target scrubbed.');
    App.rerender();
  }

  /* ---------------- add / edit form ---------------- */

  function field(labelText, inputEl) {
    const f = UI.html('<div class="field"><label class="label"></label></div>');
    f.querySelector('.label').textContent = labelText;
    f.appendChild(inputEl);
    return f;
  }

  function openForm(goalId) {
    const existing = goalId ? getGoals().find(g => g.id === goalId) : null;
    const body = document.createElement('div');

    const titleInput = UI.html('<input class="input" maxlength="90" placeholder="e.g. Deadlift 315, launch the side business">');
    titleInput.value = existing ? (existing.title || '') : '';
    body.appendChild(field('Target', titleInput));

    const whyInput = UI.html('<textarea class="textarea" maxlength="500" placeholder="Why this matters — read it when you want to quit"></textarea>');
    whyInput.value = existing ? (existing.why || '') : '';
    body.appendChild(field('Your why', whyInput));

    const catSelect = UI.html('<select class="select">' +
      CATEGORIES.map(c => '<option value="' + c + '">' + c + '</option>').join('') +
    '</select>');
    if (existing && CATEGORIES.indexOf(existing.category) !== -1) catSelect.value = existing.category;
    body.appendChild(field('Category', catSelect));

    const dlInput = UI.html('<input type="date" class="input">');
    if (existing && existing.deadline) dlInput.value = existing.deadline;
    body.appendChild(field('Deadline (optional)', dlInput));

    body.appendChild(UI.html('<div class="label mb-1">Milestones</div>'));
    const msWrap = document.createElement('div');
    body.appendChild(msWrap);

    const rows = [];
    function addRow(mst) {
      const row = UI.html('<div class="row mb-1"></div>');
      const input = UI.html('<input class="input" maxlength="120" placeholder="Milestone">');
      if (mst) input.value = mst.text || '';
      const rec = { id: mst && mst.id ? mst.id : uid(), done: !!(mst && mst.done), input: input };
      const del = UI.html('<button type="button" class="btn btn-ghost btn-sm" aria-label="Remove milestone">✕</button>');
      del.addEventListener('click', () => {
        const i = rows.indexOf(rec);
        if (i !== -1) rows.splice(i, 1);
        row.remove();
      });
      row.appendChild(input);
      row.appendChild(del);
      msWrap.appendChild(row);
      rows.push(rec);
    }

    if (existing) {
      (existing.milestones || []).forEach(m => { if (m) addRow(m); });
      if (!rows.length) addRow();
    } else {
      addRow(); addRow(); addRow();
    }

    const addBtn = UI.html('<button type="button" class="btn btn-sm">+ Add milestone</button>');
    addBtn.addEventListener('click', () => addRow());
    body.appendChild(addBtn);
    body.appendChild(UI.html('<p class="small muted mt-1">Break it into checkpoints — every milestone you clear is +20 XP.</p>'));

    UI.modal({
      title: existing ? 'Edit Target' : 'New Target',
      content: body,
      actions: [
        { label: 'Cancel', class: 'btn-ghost', onClick(close) { close(); } },
        {
          label: existing ? 'Save changes' : 'Lock it in',
          class: 'btn-primary',
          onClick(close) {
            const title = titleInput.value.trim();
            if (!title) {
              UI.toast('Give your target a name first.');
              titleInput.focus();
              return; // keep the modal open
            }
            const milestones = rows
              .map(r => ({ id: r.id, text: r.input.value.trim(), done: r.done }))
              .filter(mst => mst.text);
            const list = getGoals();
            if (existing) {
              const g = list.find(x => x.id === goalId);
              if (g) {
                g.title = title;
                g.why = whyInput.value.trim();
                g.category = catSelect.value;
                g.deadline = dlInput.value || null;
                g.milestones = milestones;
              }
              saveGoals(list);
              UI.toast('Target updated.');
            } else {
              list.push({
                id: uid(),
                title: title,
                why: whyInput.value.trim(),
                category: catSelect.value,
                deadline: dlInput.value || null,
                milestones: milestones,
                createdAt: todayKey(),
                completedAt: null
              });
              saveGoals(list);
              UI.toast('Target locked. Go get it.', 'success');
            }
            close();
            App.rerender();
          }
        }
      ]
    });
  }

  /* ---------------- registration ---------------- */

  App.registerModule({
    id: 'goals',
    title: 'Goals',
    icon: '🏁',
    order: 5,
    primary: false,
    render: render
  });

})();
